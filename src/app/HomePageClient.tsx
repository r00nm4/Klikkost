"use client";

import { useMemo, useState } from "react";
import {
  ArrowRight,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Store,
} from "lucide-react";
import Header from "@/components/layout/header";
import KostCard from "@/components/kost/KostCard";
import FilterModal from "@/components/kost/FilterModal";
import VerifiedInfoPopover from "@/components/kost/VerifiedInfoPopover";
import { CompareBar } from "@/components/kost/CompareDrawer";
import HeroCarousel from "@/components/home/HeroCarousel";
import type { KostListing } from "@/types";
import { useFilterStore } from "@/store/filterStore";
import { sortKostListings } from "@/utils/kostHelpers";

const quickCategories = [
  "Semua",
  "KlikKost Verified",
  "Dekat FMIPA",
  "Dekat FT",
  "<500m Kampus",
  "Biaya All-In",
  "Kamar Tersedia",
  "Rating 4.8+",
];

export default function HomePageClient({
  kostData,
}: {
  kostData: KostListing[];
}) {
  const [filterOpen, setFilterOpen] = useState(false);
  const {
    search,
    setSearch,
    quick,
    setQuick,
    tipe,
    setSingleTipe,
    fasilitas,
    fakultas,
    minHarga,
    maxHarga,
    setMinHarga,
    setMaxHarga,
    verified,
    onlyAvailable,
    sort,
    setSort,
    reset,
  } = useFilterStore();

  const filteredKost = useMemo(() => {
    const keyword = search.toLowerCase().trim();
    const result = kostData.filter((kost) => {
      const matchesSearch =
        !keyword ||
        kost.name.toLowerCase().includes(keyword) ||
        kost.address.toLowerCase().includes(keyword) ||
        kost.area.toLowerCase().includes(keyword) ||
        kost.nearestFaculties.some((fac) => fac.toLowerCase().includes(keyword)) ||
        kost.roomFacilities.some((fac) => fac.toLowerCase().includes(keyword)) ||
        kost.sharedFacilities.some((fac) => fac.toLowerCase().includes(keyword));

      const matchesTipe = tipe.length === 0 || tipe.includes(kost.genderType);

      const matchesFakultas =
        fakultas === "Semua" || kost.nearestFaculties.includes(fakultas);

      const allFacilities = [...kost.roomFacilities, ...kost.sharedFacilities];
      const matchesFasilitas = fasilitas.every((facility) =>
        allFacilities.includes(facility)
      );

      const matchesHarga =
        kost.pricing.monthlyRent >= minHarga &&
        kost.pricing.monthlyRent <= maxHarga;

      const matchesTier =
        verified === "Semua" || kost.verificationTier === verified;

      const matchesAvail = !onlyAvailable || kost.availableRooms > 0;

      const matchesQuick =
        quick === "Semua" ||
        (quick === "KlikKost Verified" &&
          kost.verificationTier === "VERIFIED") ||
        (quick === "Dekat FMIPA" &&
          (kost.nearestFaculties.includes("FMIPA") ||
            kost.distanceMeters < 600)) ||
        (quick === "Dekat FT" && kost.nearestFaculties.includes("FT")) ||
        (quick === "<500m Kampus" && kost.distanceMeters < 500) ||
        (quick === "Biaya All-In" && kost.pricing.isAllIn) ||
        (quick === "Kamar Tersedia" && kost.availableRooms > 0) ||
        (quick === "Rating 4.8+" && (kost.rating ?? 0) >= 4.8);

      return (
        matchesSearch &&
        matchesTipe &&
        matchesFakultas &&
        matchesFasilitas &&
        matchesHarga &&
        matchesTier &&
        matchesAvail &&
        matchesQuick
      );
    });

    return sortKostListings(result, sort);
  }, [
    kostData,
    search,
    tipe,
    fakultas,
    fasilitas,
    minHarga,
    maxHarga,
    verified,
    onlyAvailable,
    quick,
    sort,
  ]);

  const verifiedListings = useMemo(
    () => filteredKost.filter((k) => k.verificationTier === "VERIFIED"),
    [filteredKost]
  );
  const regularListings = useMemo(
    () => filteredKost.filter((k) => k.verificationTier === "REGULAR"),
    [filteredKost]
  );
  const heroSlides = useMemo(
    () =>
      sortKostListings(kostData, "Prioritas Verified")
        .filter((kost) => kost.photos[0]?.url)
        .slice(0, 3),
    [kostData]
  );

  return (
    <main className="min-h-[100dvh] pb-32 md:pb-14">
      <Header />

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {/* HERO */}
        <section className="pb-6 pt-7 sm:pb-8 sm:pt-10">
          <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,1.12fr)_minmax(320px,0.88fr)] lg:gap-10">
            <div className="max-w-2xl">
              <span className="glass-pill inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold text-slate-900">
                <span className="h-2 w-2 rounded-full bg-emerald-600" />
                Area UNNES • Sekaran, Banaran &amp; Patemon
              </span>
              <h1 className="mt-4 font-heading text-3xl font-extrabold leading-[1.15] text-slate-900 sm:text-5xl">
                Cari Kost Sekitar UNNES,{" "}
                <span className="text-emerald-700">Jelas &amp; Transparan</span>
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-slate-600 sm:text-base">
                Tanpa login atau unduh aplikasi. Bandingkan info pemilik dan kost{" "}
                <strong className="font-semibold text-emerald-700">
                  KlikKost Verified
                </strong>{" "}
                yang sudah diaudit fisik 4 pilar.
              </p>
            </div>
            <HeroCarousel slides={heroSlides} />
          </div>

          {/* UNIFIED ELEVATED GLASS SEARCH & FILTER BAR */}
          <div className="glass-elevated mt-7 rounded-2xl p-2">
            <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_150px_185px_145px]">
              <label className="flex min-h-12 items-center gap-3 rounded-xl px-3 transition-shadow focus-within:bg-white/75 focus-within:ring-2 focus-within:ring-emerald-600/30">
                <Search size={18} className="shrink-0 text-slate-500" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  type="search"
                  placeholder="Cari nama kost, gang, fakultas (FMIPA, FT)..."
                  aria-label="Cari nama kost, gang, atau fakultas"
                  className="w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-500"
                />
              </label>

              <label className="flex min-h-12 items-center border-t border-slate-200/70 px-3 md:border-l md:border-t-0">
                <span className="sr-only">Tipe kost</span>
                <select
                  value={tipe[0] ?? "Semua"}
                  onChange={(e) => setSingleTipe(e.target.value)}
                  className="w-full bg-transparent text-sm font-medium text-slate-900 outline-none"
                >
                  <option value="Semua">Semua tipe</option>
                  <option value="Putra">Putra</option>
                  <option value="Putri">Putri</option>
                  <option value="Campur">Campur</option>
                </select>
              </label>

              <label className="flex min-h-12 items-center border-t border-slate-200/70 px-3 md:border-l md:border-t-0">
                <span className="sr-only">Rentang harga</span>
                <select
                  value={
                    maxHarga === 550000
                      ? "550000"
                      : maxHarga === 750000
                      ? "750000"
                      : maxHarga === 1000000
                      ? "1000000"
                      : "2000000"
                  }
                  onChange={(e) => {
                    setMinHarga(0);
                    setMaxHarga(Number(e.target.value));
                  }}
                  className="w-full bg-transparent text-sm font-medium tabular-nums text-slate-900 outline-none"
                >
                  <option value="2000000">Semua harga</option>
                  <option value="550000">≤ Rp 550 ribu</option>
                  <option value="750000">≤ Rp 750 ribu</option>
                  <option value="1000000">≤ Rp 1 juta</option>
                </select>
              </label>

              <button
                type="button"
                onClick={() =>
                  document
                    .getElementById("daftar-kost")
                    ?.scrollIntoView({ behavior: "smooth" })
                }
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-medium text-white shadow-md shadow-emerald-600/20 transition-all duration-200 ease-out hover:bg-emerald-700 hover:text-white focus-visible:text-white active:scale-[0.97] active:text-white"
              >
                Cari Kost
                <ArrowRight size={16} />
              </button>
            </div>
          </div>

          {/* MINIMALIST HORIZONTAL SCROLLABLE FILTER CHIPS */}
          <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1">
            {quickCategories.map((category) => (
              <button
                key={category}
                type="button"
                aria-pressed={quick === category}
                onClick={() => setQuick(category)}
                className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-4 text-xs font-semibold transition-all duration-200 ease-out active:scale-[0.97] sm:text-sm ${
                  quick === category
                    ? "border-emerald-600 bg-emerald-600 text-white shadow-sm shadow-emerald-600/20 hover:bg-emerald-700 hover:text-white focus-visible:text-white active:text-white"
                    : "glass-pill text-slate-700 hover:border-slate-300 hover:text-slate-900"
                }`}
              >
                {category === "KlikKost Verified" && (
                  <ShieldCheck
                    size={14}
                    className={
                      quick === category ? "text-white" : "text-emerald-700"
                    }
                  />
                )}
                {category}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setFilterOpen(true)}
              className="glass-pill kk-tactile inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full px-4 text-xs font-semibold text-slate-900 hover:border-emerald-500/40 hover:text-emerald-700 sm:text-sm"
            >
              <SlidersHorizontal size={15} />
              Filter Lengkap
            </button>
          </div>
        </section>

        {/* CATALOG */}
        <section id="daftar-kost" className="scroll-mt-20 pb-12 pt-2">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-slate-200/70 pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="font-heading text-2xl font-bold text-slate-900">
                  Katalog Kost Sekitar UNNES
                </h2>
                <VerifiedInfoPopover />
              </div>
              <p className="mt-1.5 text-xs tabular-nums text-slate-600 sm:text-sm">
                Menampilkan {filteredKost.length} kost ({verifiedListings.length}{" "}
                KlikKost Verified · {regularListings.length} Listing Reguler)
              </p>
            </div>

            <div className="flex items-center gap-2">
              <label
                htmlFor="catalog-sort"
                className="text-xs font-semibold text-slate-600"
              >
                Urutkan:
              </label>
              <select
                id="catalog-sort"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="glass-pill min-h-10 rounded-xl px-3 text-xs font-semibold text-slate-900 outline-none focus:border-emerald-600 sm:text-sm"
              >
                <option value="Prioritas Verified">Prioritas Verified</option>
                <option value="Harga Terendah">Harga Terendah</option>
                <option value="Harga Tertinggi">Harga Tertinggi</option>
                <option value="Jarak Terdekat">Jarak Terdekat</option>
                <option value="Rating Tertinggi">Rating Tertinggi</option>
              </select>
            </div>
          </div>

          {filteredKost.length === 0 ? (
            <div className="glass-card rounded-2xl px-6 py-14 text-center">
              <Search size={30} className="mx-auto text-slate-500" />
              <h3 className="mt-4 font-heading text-lg font-bold text-slate-900">
                Kost tidak ditemukan
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">
                Coba ubah kata kunci pencarian atau reset filter pilihanmu.
              </p>
              <button
                type="button"
                onClick={reset}
                className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-emerald-600 px-5 text-sm font-medium text-white shadow-md shadow-emerald-600/20 transition-all duration-200 ease-out hover:bg-emerald-700 hover:text-white focus-visible:text-white active:scale-[0.97] active:text-white"
              >
                Reset Semua Filter
              </button>
            </div>
          ) : (
            <div className="space-y-10">
              {verifiedListings.length > 0 && (
                <div>
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="kk-verified-shimmer inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-50/90 px-3 py-1 text-xs font-bold text-emerald-700 backdrop-blur-md">
                        <ShieldCheck size={14} />
                        KlikKost Verified ({verifiedListings.length})
                      </span>
                      <span className="text-xs text-slate-600">
                        Diprioritaskan di urutan atas · Lulus inspeksi fisik 4 pilar
                      </span>
                    </div>
                  </div>
                  <div className="grid items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {verifiedListings.map((kost) => (
                      <KostCard key={kost.id} kost={kost} />
                    ))}
                  </div>
                </div>
              )}

              {regularListings.length > 0 && (
                <div>
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold text-slate-900">
                        <Store size={14} className="text-slate-600" />
                        Listing Reguler ({regularListings.length})
                      </span>
                      <span className="text-xs text-slate-600">
                        Data langsung dari pemilik · Pastikan cek fisik saat survei
                      </span>
                    </div>
                  </div>
                  <div className="grid items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {regularListings.map((kost) => (
                      <KostCard key={kost.id} kost={kost} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      <FilterModal
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        resultCount={filteredKost.length}
      />

      <CompareBar kostData={kostData} />
    </main>
  );
}
