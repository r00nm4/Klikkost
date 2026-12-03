"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  Building2,
  MapPin,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  Users,
  X,
} from "lucide-react";
import Header from "@/components/layout/header";
import MapCanvas from "@/components/map/MapCanvas";
import RoutePlannerPanel from "@/components/map/RoutePlannerPanel";
import { POI_CATEGORY_CONFIG } from "@/components/map/poiCategories";
import { UNNES_MAP_CENTER } from "@/constants/map";
import {
  NEARBY_POI_RADIUS_METERS,
  useNearbyPois,
} from "@/hooks/useNearbyPois";
import { useRoutePlanner } from "@/hooks/useRoutePlanner";
import { trackLeadEvent } from "@/lib/analytics";
import type { KostGenderType, KostListing } from "@/types";
import type { CampusLandmarkOption, PoiCategory } from "@/types/map";
import { formatKostAddress } from "@/utils/formatKostAddress";
import { formatRupiah } from "@/utils/formatRupiah";
import { sortKostListings } from "@/utils/kostHelpers";

type GenderFilter = "Semua" | KostGenderType;
type SortOption =
  | "Prioritas Verified"
  | "Harga Termurah"
  | "Harga Tertinggi"
  | "Jarak Terdekat";

const MAX_RENT_OPTIONS: { label: string; value: number | null }[] = [
  { label: "Semua harga", value: null },
  { label: "≤ Rp 750rb", value: 750_000 },
  { label: "≤ Rp 1 jt", value: 1_000_000 },
  { label: "≤ Rp 1,5 jt", value: 1_500_000 },
];

const MAX_DISTANCE_OPTIONS: { label: string; value: number | null }[] = [
  { label: "Semua jarak", value: null },
  { label: "≤ 500 m", value: 500 },
  { label: "≤ 1 km", value: 1_000 },
  { label: "≤ 1,5 km", value: 1_500 },
];

function parseNumericValue(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) && value >= 0 ? value : null;
  }
  if (typeof value === "string") {
    const cleaned = value.replace(/[^0-9.,-]/g, "").replace(/,/g, ".");
    if (!cleaned) return null;
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed) && parsed >= 0) return parsed;
    const digitsOnly = Number(value.replace(/\D/g, ""));
    return Number.isFinite(digitsOnly) && digitsOnly >= 0 ? digitsOnly : null;
  }
  return null;
}

function getMonthlyRentValue(kost: KostListing): number {
  const rawKost = kost as unknown as Record<string, unknown>;
  const pricing = (rawKost.pricing ?? {}) as Record<string, unknown>;

  const candidates = [
    pricing.monthlyRent,
    pricing.monthly_rent,
    pricing.rent,
    pricing.price,
    pricing.amount,
    rawKost.monthlyRent,
    rawKost.monthly_rent,
    rawKost.price,
  ];

  for (const candidate of candidates) {
    const parsed = parseNumericValue(candidate);
    if (parsed !== null && parsed > 0) {
      return parsed < 5000 ? parsed * 1000 : parsed;
    }
  }

  return 0;
}

function getDistanceToUnnesMeters(kost: KostListing): number {
  const rawKost = kost as unknown as Record<string, unknown>;
  const candidates = [
    rawKost.distanceMeters,
    rawKost.distance_meters,
    rawKost.distanceToUnnes,
    rawKost.distance_to_unnes,
    rawKost.distance,
  ];

  for (const candidate of candidates) {
    const parsed = parseNumericValue(candidate);
    if (parsed !== null && parsed > 0) {
      return parsed < 50 ? Math.round(parsed * 1000) : Math.round(parsed);
    }
  }

  const lat = parseNumericValue(kost.coordinates?.lat);
  const lng = parseNumericValue(kost.coordinates?.lng);
  if (lat !== null && lng !== null && (lat !== 0 || lng !== 0)) {
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const earthRadiusMeters = 6371_000;
    const dLat = toRad(UNNES_MAP_CENTER.lat - lat);
    const dLng = toRad(UNNES_MAP_CENTER.lng - lng);
    const haversineA =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat)) *
        Math.cos(toRad(UNNES_MAP_CENTER.lat)) *
        Math.sin(dLng / 2) ** 2;
    return Math.round(
      2 *
        earthRadiusMeters *
        Math.atan2(Math.sqrt(haversineA), Math.sqrt(1 - haversineA))
    );
  }

  return 0;
}

export default function PetaClient({
  kostData,
  landmarks,
  initialSelectedId,
}: {
  kostData: KostListing[];
  landmarks: CampusLandmarkOption[];
  initialSelectedId?: string;
}) {
  const safeKostData = useMemo(
    () => (Array.isArray(kostData) ? kostData : []),
    [kostData]
  );
  const safeLandmarks = useMemo(
    () => (Array.isArray(landmarks) ? landmarks : []),
    [landmarks]
  );

  const [search, setSearch] = useState("");
  const [onlyVerified, setOnlyVerified] = useState(false);
  const [genderFilter, setGenderFilter] = useState<GenderFilter>("Semua");
  const [maxRent, setMaxRent] = useState<number | null>(null);
  const [maxDistance, setMaxDistance] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>("Prioritas Verified");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [selectedId, setSelectedId] = useState<string | undefined>(
    initialSelectedId
  );
  const [hoveredId, setHoveredId] = useState<string>();
  const [sheetExpanded, setSheetExpanded] = useState(
    Boolean(initialSelectedId)
  );
  const [visiblePoiCategories, setVisiblePoiCategories] = useState<PoiCategory[]>(
    () => POI_CATEGORY_CONFIG.map(({ category }) => category)
  );

  const filteredKost = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    const list = safeKostData.filter((kost) => {
      const faculties = Array.isArray(kost.nearestFaculties)
        ? kost.nearestFaculties
        : [];
      const matchesSearch =
        !keyword ||
        (kost.name ?? "").toLowerCase().includes(keyword) ||
        (kost.address ?? "").toLowerCase().includes(keyword) ||
        (kost.area ?? "").toLowerCase().includes(keyword) ||
        faculties.some((faculty) =>
          (faculty ?? "").toLowerCase().includes(keyword)
        );
      const matchesTier =
        !onlyVerified || kost.verificationTier === "VERIFIED";
      const matchesGender =
        genderFilter === "Semua" || kost.genderType === genderFilter;

      const rent = getMonthlyRentValue(kost);
      const matchesRent = maxRent === null || (rent > 0 && rent <= maxRent);

      const distanceMeters = getDistanceToUnnesMeters(kost);
      const matchesDistance =
        maxDistance === null || distanceMeters <= maxDistance;

      return (
        matchesSearch &&
        matchesTier &&
        matchesGender &&
        matchesRent &&
        matchesDistance
      );
    });

    if (sortBy === "Harga Termurah") {
      return [...list].sort(
        (a, b) => getMonthlyRentValue(a) - getMonthlyRentValue(b)
      );
    }
    if (sortBy === "Harga Tertinggi") {
      return [...list].sort(
        (a, b) => getMonthlyRentValue(b) - getMonthlyRentValue(a)
      );
    }
    if (sortBy === "Jarak Terdekat") {
      return [...list].sort(
        (a, b) => getDistanceToUnnesMeters(a) - getDistanceToUnnesMeters(b)
      );
    }

    return sortKostListings(list, "Prioritas Verified");
  }, [
    genderFilter,
    maxDistance,
    maxRent,
    onlyVerified,
    safeKostData,
    search,
    sortBy,
  ]);

  const selectedKost =
    safeKostData.find((kost) => kost.id === selectedId) ?? null;

  const isSelectedFilteredOut = Boolean(
    selectedKost && !filteredKost.some((kost) => kost.id === selectedKost.id)
  );

  const mapKosts = useMemo(() => {
    if (!selectedKost || !isSelectedFilteredOut) {
      return filteredKost;
    }
    return [selectedKost, ...filteredKost];
  }, [filteredKost, isSelectedFilteredOut, selectedKost]);

  const planner = useRoutePlanner(
    selectedKost ? selectedKost.coordinates : null,
    safeLandmarks
  );

  const { nearbyPois, poiLoading, poiError, retryPois } = useNearbyPois(
    selectedKost ? selectedKost.coordinates : null,
    NEARBY_POI_RADIUS_METERS,
    selectedKost?.slug
  );
  const hasApproximatePois = nearbyPois.some((poi) => poi.isApproximate);

  const activeFilterCount =
    (onlyVerified ? 1 : 0) +
    (genderFilter !== "Semua" ? 1 : 0) +
    (maxRent !== null ? 1 : 0) +
    (maxDistance !== null ? 1 : 0);

  function resetFilters() {
    setSearch("");
    setOnlyVerified(false);
    setGenderFilter("Semua");
    setMaxRent(null);
    setMaxDistance(null);
  }

  function togglePoiCategory(category: PoiCategory) {
    setVisiblePoiCategories((current) =>
      current.includes(category)
        ? current.filter((value) => value !== category)
        : [...current, category]
    );
  }

  function handleSelectKost(id: string) {
    setSelectedId(id);
  }

  function handleClearSelection() {
    setSelectedId(undefined);
  }

  const filterPanelContent = (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setOnlyVerified(false)}
            aria-pressed={!onlyVerified}
            className={`min-h-8 rounded-full border px-3.5 text-xs font-semibold transition-all duration-200 ease-out active:scale-[0.97] ${
              !onlyVerified
                ? "border-slate-900 bg-slate-900 text-white shadow-xs hover:bg-slate-800 hover:text-white focus-visible:text-white active:text-white"
                : "glass-pill text-slate-700"
            }`}
          >
            Semua ({safeKostData.length})
          </button>
          <button
            type="button"
            onClick={() => setOnlyVerified(true)}
            aria-pressed={onlyVerified}
            className={`inline-flex min-h-8 items-center gap-1 rounded-full border px-3.5 text-xs font-semibold transition-all duration-200 ease-out active:scale-[0.97] ${
              onlyVerified
                ? "border-emerald-600 bg-emerald-600 text-white shadow-sm shadow-emerald-600/20 hover:bg-emerald-700 hover:text-white focus-visible:text-white active:text-white"
                : "glass-pill text-slate-700"
            }`}
          >
            <ShieldCheck size={13} />
            Verified Saja
          </button>
        </div>
        {(activeFilterCount > 0 || search) && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex min-h-8 items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
          >
            <RotateCcw size={12} /> Reset
          </button>
        )}
      </div>

      <div>
        <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
          Tipe Kost
        </p>
        <div className="flex flex-wrap gap-1.5">
          {(["Semua", "Putra", "Putri", "Campur"] as GenderFilter[]).map(
            (gender) => (
              <button
                key={gender}
                type="button"
                onClick={() => setGenderFilter(gender)}
                aria-pressed={genderFilter === gender}
                className={`min-h-8 rounded-full border px-3 text-xs font-semibold transition-all duration-200 ease-out active:scale-[0.97] ${
                  genderFilter === gender
                    ? "border-emerald-600 bg-emerald-600 text-white shadow-sm shadow-emerald-600/20 hover:bg-emerald-700 hover:text-white focus-visible:text-white active:text-white"
                    : "glass-pill text-slate-700"
                }`}
              >
                {gender}
              </button>
            )
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <label className="block">
          <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-600">
            Harga maksimal
          </span>
          <select
            value={maxRent === null ? "" : String(maxRent)}
            onChange={(event) => {
              const rawValue = event.target.value;
              setMaxRent(rawValue === "" ? null : Number(rawValue));
            }}
            className="glass-input h-9 w-full rounded-full px-3 text-xs font-medium text-slate-900 outline-none"
          >
            {MAX_RENT_OPTIONS.map((option) => (
              <option
                key={option.label}
                value={option.value === null ? "" : String(option.value)}
              >
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-600">
            Jarak ke UNNES
          </span>
          <select
            value={maxDistance === null ? "" : String(maxDistance)}
            onChange={(event) => {
              const rawValue = event.target.value;
              setMaxDistance(rawValue === "" ? null : Number(rawValue));
            }}
            className="glass-input h-9 w-full rounded-full px-3 text-xs font-medium text-slate-900 outline-none"
          >
            {MAX_DISTANCE_OPTIONS.map((option) => (
              <option
                key={option.label}
                value={option.value === null ? "" : String(option.value)}
              >
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
            Tempat Sekitar (radius {NEARBY_POI_RADIUS_METERS} m)
          </p>
          {!selectedKost && (
            <span className="text-[11px] text-slate-600">
              Pilih kost untuk melihat
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {POI_CATEGORY_CONFIG.map(({ category, label, color, icon: Icon }) => {
            const enabled = visiblePoiCategories.includes(category);
            return (
              <button
                key={category}
                type="button"
                onClick={() => togglePoiCategory(category)}
                aria-pressed={enabled}
                className={`inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-semibold transition-all ${
                  enabled
                    ? "glass-pill text-slate-900"
                    : "border-slate-200/60 bg-white/40 text-slate-400"
                }`}
              >
                <Icon size={13} color={enabled ? color : "currentColor"} />
                {label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  const routeViewportKey = selectedKost
    ? `${selectedKost.id}:${planner.destinationId}:${planner.originMode}:${planner.mode}`
    : undefined;

  return (
    <main className="bg-transparent">
      <Header />
      <div className="relative h-[calc(100dvh-64px-64px)] min-h-[500px] overflow-hidden md:h-[calc(100dvh-64px)] lg:grid lg:grid-cols-[minmax(520px,1.15fr)_1fr]">
        <div className="absolute inset-0 z-0 lg:static lg:col-start-2 lg:row-start-1">
          <MapCanvas
            kosts={selectedKost ? [selectedKost] : mapKosts}
            selectedId={selectedId}
            highlightedId={hoveredId}
            onSelect={handleSelectKost}
            routePositions={planner.route?.positions}
            isFallbackRoute={planner.route?.isFallback}
            routeMode={planner.mode}
            routeViewportKey={routeViewportKey}
            destination={planner.selectedLandmark}
            pois={nearbyPois}
            visiblePoiCategories={visiblePoiCategories}
            poiRadiusMeters={NEARBY_POI_RADIUS_METERS}
            userLocation={planner.userLocation}
            legendPlacement="below-filters"
          />
        </div>

        {/* COMPACT MOBILE SEARCH & FILTER TRIGGER */}
        <div className="absolute inset-x-3 top-3 z-20 lg:hidden">
          <div className="flex items-center gap-2">
            <label className="glass-elevated flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-full px-3.5 transition-all focus-within:ring-2 focus-within:ring-emerald-600/25">
              <Search size={16} className="shrink-0 text-slate-600" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari nama kost, area, atau fak..."
                aria-label="Cari kost"
                className="w-full min-w-0 appearance-none !border-0 bg-transparent text-sm text-slate-900 !outline-none !ring-0 placeholder:text-slate-500"
              />
            </label>
            <button
              type="button"
              onClick={() => setFiltersOpen((open) => !open)}
              aria-expanded={filtersOpen}
              aria-label={`Filter kost${activeFilterCount > 0 ? `, ${activeFilterCount} filter aktif` : ""}`}
              className={`relative inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold shadow-md backdrop-blur-xl transition-all duration-200 ease-out active:scale-[0.97] ${
                filtersOpen || activeFilterCount > 0
                  ? "border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700 hover:text-white focus-visible:text-white active:text-white"
                  : "glass-elevated text-slate-900"
              }`}
            >
              <SlidersHorizontal size={15} />
              <span>Filter</span>
              {activeFilterCount > 0 && (
                <span
                  className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                    filtersOpen || activeFilterCount > 0
                      ? "bg-white/25 text-white"
                      : "bg-emerald-600 text-white"
                  }`}
                >
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>

          {filtersOpen && (
            <div className="glass-elevated mt-2 max-h-[60dvh] overflow-y-auto rounded-3xl p-4">
              {filterPanelContent}
              <div className="mt-4 flex justify-end border-t border-slate-200/70 pt-3">
                <button
                  type="button"
                  onClick={() => setFiltersOpen(false)}
                  className="inline-flex min-h-10 items-center rounded-full bg-emerald-600 px-4 text-xs font-medium text-white shadow-md shadow-emerald-600/20 transition-all duration-200 ease-out hover:bg-emerald-700 hover:text-white focus-visible:text-white active:scale-[0.97] active:text-white"
                >
                  Tampilkan {filteredKost.length} kost
                </button>
              </div>
            </div>
          )}
        </div>

        {/* SIDEBAR / CATALOG GRID (DESKTOP) / BOTTOM SHEET (MOBILE) */}
        <aside
          className={`absolute inset-x-0 bottom-0 z-20 flex flex-col overflow-hidden rounded-t-[28px] border border-white/75 bg-white/65 shadow-[0_12px_40px_rgba(15,23,42,0.1)] backdrop-blur-2xl lg:static lg:col-start-1 lg:row-start-1 lg:max-h-none lg:rounded-none lg:border-0 lg:border-r lg:border-white/70 lg:bg-white/50 lg:shadow-none ${
            sheetExpanded ? "max-h-[72%]" : "max-h-[40%]"
          }`}
        >
          {/* DESKTOP HEADER */}
          <div className="hidden border-b border-white/70 bg-white/55 px-5 py-4 backdrop-blur-xl lg:block">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                  Peta Direktori UNNES
                </p>
                <h1 className="mt-0.5 font-heading text-xl font-bold text-slate-900">
                  Jelajahi Kost di Peta
                </h1>
                <p className="mt-0.5 text-xs tabular-nums text-slate-600">
                  {filteredKost.length} kost ditampilkan · Verified diprioritaskan
                </p>
              </div>

              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                <span>Urutkan:</span>
                <select
                  value={sortBy}
                  onChange={(event) =>
                    setSortBy(event.target.value as SortOption)
                  }
                  className="glass-pill rounded-full px-3.5 py-1.5 font-semibold text-slate-900 outline-none focus:border-emerald-600"
                >
                  <option value="Prioritas Verified">Verified</option>
                  <option value="Harga Termurah">Termurah</option>
                  <option value="Harga Tertinggi">Termahal</option>
                  <option value="Jarak Terdekat">Terdekat</option>
                </select>
              </label>
            </div>

            <div className="mt-3 flex items-center gap-2">
              <label className="glass-input flex min-h-10 min-w-0 flex-1 items-center gap-2 rounded-full px-3.5">
                <Search size={15} className="shrink-0 text-slate-500" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Cari nama kost, area, atau fak..."
                  aria-label="Cari kost"
                  className="w-full min-w-0 appearance-none !border-0 bg-transparent text-xs text-slate-900 !outline-none !ring-0 placeholder:text-slate-500"
                />
              </label>
              <button
                type="button"
                onClick={() => setFiltersOpen((open) => !open)}
                aria-expanded={filtersOpen}
                aria-label={`Filter kost${activeFilterCount > 0 ? `, ${activeFilterCount} filter aktif` : ""}`}
                className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-all duration-200 ease-out active:scale-[0.97] ${
                  filtersOpen || activeFilterCount > 0
                    ? "border-emerald-600 bg-emerald-600 text-white shadow-sm shadow-emerald-600/20 hover:bg-emerald-700 hover:text-white focus-visible:text-white active:text-white"
                    : "glass-pill text-slate-900"
                }`}
              >
                <SlidersHorizontal size={14} />
                Filter
                {activeFilterCount > 0 && (
                  <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-white/25 px-1 text-[10px] font-bold text-white">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>
            {filtersOpen && (
              <div className="glass-card mt-3 rounded-2xl p-3.5">
                {filterPanelContent}
              </div>
            )}
          </div>

          {/* MOBILE SHEET HANDLE */}
          <div className="relative flex shrink-0 items-center justify-between border-b border-white/70 bg-white/60 px-4 pb-2.5 pt-8 backdrop-blur-xl lg:hidden">
            <button
              type="button"
              onClick={() => setSheetExpanded((expanded) => !expanded)}
              aria-expanded={sheetExpanded}
              aria-label={
                sheetExpanded ? "Perkecil daftar kost" : "Perbesar daftar kost"
              }
              className="absolute left-1/2 top-0 flex h-9 w-16 -translate-x-1/2 items-start justify-center pt-2"
            >
              <span className="h-1 w-10 rounded-full bg-slate-400/80" />
            </button>
            <p className="text-sm font-bold tabular-nums text-slate-900">
              {selectedKost
                ? selectedKost.name
                : `${filteredKost.length} kost di peta`}
            </p>
            <div className="flex items-center gap-2">
              {selectedKost ? (
                <button
                  type="button"
                  onClick={handleClearSelection}
                  aria-label="Batalkan pilihan kost"
                  className="glass-pill inline-flex min-h-9 items-center gap-1 rounded-full px-3 text-xs font-semibold text-slate-700"
                >
                  <X size={13} /> Tutup
                </button>
              ) : (
                <MapPin size={16} className="text-emerald-700" />
              )}
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            {selectedKost && (
              <div className="glass-card mb-4 space-y-3 rounded-2xl p-3.5">
                <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-emerald-50/90 px-3.5 py-2 backdrop-blur-md">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-emerald-800">
                      Kost dipilih: {selectedKost.name}
                    </p>
                    <p className="text-[11px] text-emerald-700">
                      {poiLoading
                        ? "Mencari tempat sekitar..."
                        : poiError
                          ? hasApproximatePois
                            ? "Data asli gagal dimuat; lokasi contoh ditampilkan."
                            : "Tempat sekitar gagal dimuat."
                          : `${nearbyPois.length} tempat sekitar dalam radius ${NEARBY_POI_RADIUS_METERS} m${hasApproximatePois ? " · termasuk lokasi contoh" : ""}`}
                      {isSelectedFilteredOut && " · Di luar filter aktif"}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {poiError && (
                      <button
                        type="button"
                        onClick={retryPois}
                        aria-label="Muat ulang tempat sekitar"
                        className="glass-pill inline-flex min-h-8 items-center gap-1 rounded-full px-3 text-[11px] font-semibold text-amber-800"
                      >
                        <RefreshCw size={11} /> Muat ulang
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleClearSelection}
                      aria-label="Batalkan pilihan kost"
                      className="glass-pill hidden min-h-8 items-center gap-1 rounded-full px-3 text-xs font-semibold text-slate-700 hover:text-slate-900 lg:inline-flex"
                    >
                      <X size={13} /> Tutup
                    </button>
                  </div>
                </div>

                <RoutePlannerPanel
                  kostName={selectedKost.name}
                  landmarks={safeLandmarks}
                  planner={planner}
                />
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {filteredKost.map((kost) => {
                const isVerified = kost.verificationTier === "VERIFIED";
                const isActive = selectedId === kost.id || hoveredId === kost.id;
                const photos = Array.isArray(kost.photos) ? kost.photos : [];
                const facilities = Array.isArray(kost.roomFacilities)
                  ? kost.roomFacilities
                  : [];
                const faculties = Array.isArray(kost.nearestFaculties)
                  ? kost.nearestFaculties
                  : [];
                const photoCount = photos.length || 1;
                const topFacility = facilities[0] ?? "Fasilitas lengkap";
                const topFaculty = faculties[0] ?? kost.area ?? "UNNES";
                const kostTitle = kost.name ?? "Kost";
                const distanceMeters = getDistanceToUnnesMeters(kost);
                const monthlyRent = getMonthlyRentValue(kost);

                return (
                  <article
                    key={kost.id}
                    onMouseEnter={() => setHoveredId(kost.id)}
                    onMouseLeave={() => setHoveredId(undefined)}
                    onClick={() => {
                      handleSelectKost(kost.id);
                      if (isVerified) {
                        trackLeadEvent({
                          kostId: kost.id,
                          eventType: "VERIFIED_SPOTLIGHT_CLICK",
                          sourcePage: "PETA",
                        });
                      }
                    }}
                    className={`glass-card group flex cursor-pointer flex-col overflow-hidden rounded-2xl transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-xl ${
                      isActive
                        ? "border-emerald-600 bg-white/90 ring-2 ring-emerald-500/30 shadow-[0_12px_32px_rgba(16,185,129,0.2)]"
                        : isVerified
                          ? "glass-verified hover:bg-white/85"
                          : "hover:border-slate-300/90 hover:bg-white/85"
                    }`}
                  >
                    {/* CLEAN PHOTO AREA — NO BOTTOM OVERLAY */}
                    <div className="relative h-40 w-full overflow-hidden bg-slate-200/70">
                      {photos[0]?.url ? (
                        <Image
                          src={photos[0].url}
                          alt={kostTitle}
                          width={360}
                          height={200}
                          unoptimized
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs text-slate-600">
                          Foto belum tersedia
                        </div>
                      )}

                      {/* Top Left: Frosted Rating Badge */}
                      <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5">
                        {kost.rating !== undefined ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-900/60 px-2.5 py-1 text-[11px] font-semibold tabular-nums text-white backdrop-blur-md">
                            <Star
                              size={11}
                              className="fill-amber-400 text-amber-400"
                            />
                            {kost.rating.toFixed(1)}
                          </span>
                        ) : (
                          <span className="rounded-full bg-slate-900/60 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
                            {kost.genderType ?? "Kost"}
                          </span>
                        )}
                      </div>

                      {/* Top Right: Frosted Photo Count Badge */}
                      <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-slate-900/60 px-2.5 py-1 text-[11px] font-semibold tabular-nums text-white backdrop-blur-md">
                        <Building2 size={11} />
                        {photoCount} foto
                      </span>
                    </div>

                    {/* CLEAN GLASS CONTENT AREA BELOW PHOTO */}
                    <div className="flex flex-1 flex-col justify-between p-3.5">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                              isVerified
                                ? "kk-verified-shimmer border-emerald-500/35 bg-emerald-50/90 text-emerald-700"
                                : "border-slate-200/80 bg-white/75 text-slate-700"
                            }`}
                          >
                            {isVerified && (
                              <ShieldCheck size={12} className="text-emerald-700" />
                            )}
                            {isVerified
                              ? `Verified · ${kost.genderType ?? "Kost"}`
                              : `Reguler · ${kost.genderType ?? "Kost"}`}
                          </span>

                          <Link
                            href={`/kost/${kost.slug}`}
                            onClick={(event) => {
                              event.stopPropagation();
                              if (isVerified) {
                                trackLeadEvent({
                                  kostId: kost.id,
                                  eventType: "VERIFIED_SPOTLIGHT_CLICK",
                                  sourcePage: "PETA",
                                });
                              }
                            }}
                            aria-label={`Lihat detail ${kostTitle}`}
                            className="glass-pill kk-tactile inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-700 hover:text-emerald-700"
                          >
                            <ArrowUpRight size={14} />
                          </Link>
                        </div>

                        <h2 className="mt-2 truncate font-heading text-sm font-bold text-slate-900">
                          {kostTitle}
                        </h2>

                        <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium tabular-nums text-slate-600">
                          <MapPin size={12} className="shrink-0 text-emerald-700" />
                          <span className="truncate">
                            {distanceMeters} m • Dekat {topFaculty}
                          </span>
                        </p>

                        <p className="mt-2 font-heading text-base font-extrabold tabular-nums text-slate-900">
                          {formatRupiah(monthlyRent)}
                          <span className="ml-1 text-xs font-normal text-slate-600">
                            /bln
                          </span>
                        </p>

                        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-700">
                          <span className="inline-flex items-center gap-1 rounded-full border border-slate-200/70 bg-white/70 px-2 py-0.5">
                            <Users size={11} className="text-slate-600" />
                            {kost.genderType ?? "Campur"}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full border border-slate-200/70 bg-white/70 px-2 py-0.5">
                            <Sparkles size={11} className="text-emerald-700" />
                            {topFacility}
                          </span>
                        </div>
                      </div>

                      <p className="mt-2.5 truncate border-t border-slate-200/60 pt-2 text-[11px] text-slate-600">
                        {formatKostAddress(kost.address ?? "")}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>

            {filteredKost.length === 0 && (
              <div className="glass-card rounded-2xl px-5 py-10 text-center">
                <p className="text-sm font-medium text-slate-600">
                  Tidak ada kost yang cocok dengan filter saat ini.
                </p>
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="glass-pill mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-emerald-700"
                  >
                    <RotateCcw size={13} /> Reset Filter
                  </button>
                )}
              </div>
            )}
          </div>

          <p className="hidden border-t border-white/70 bg-white/50 px-5 py-2.5 text-xs text-slate-600 backdrop-blur-xl lg:block">
            Peta © OpenStreetMap contributors
          </p>
        </aside>
      </div>
    </main>
  );
}
