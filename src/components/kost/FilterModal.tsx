"use client";

import { SlidersHorizontal } from "lucide-react";
import { useFilterStore, type TierFilter } from "@/store/filterStore";
import { formatRupiah } from "@/utils/formatRupiah";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/button";
import Chip from "@/components/ui/Chip";

interface FilterModalProps {
  open: boolean;
  onClose: () => void;
  resultCount: number;
}

const facilities = [
  "AC",
  "KM Dalam",
  "Kasur",
  "Lemari",
  "Meja Belajar",
  "Kipas Angin",
  "Parkir Motor",
  "Dapur",
  "Jemuran",
  "CCTV",
  "Laundry",
];

const faculties = [
  "Semua",
  "FMIPA",
  "FT",
  "FEB",
  "FIPP",
  "FBS",
  "FISIP",
  "FIK",
  "FH",
];

export default function FilterModal({
  open,
  onClose,
  resultCount,
}: FilterModalProps) {
  const {
    tipe,
    fasilitas,
    fakultas,
    minHarga,
    maxHarga,
    verified,
    onlyAvailable,
    sort,
    setTipe,
    setFasilitas,
    setFakultas,
    setMinHarga,
    setMaxHarga,
    setVerified,
    setOnlyAvailable,
    setSort,
    reset,
  } = useFilterStore();

  return (
    <Modal
      open={open}
      onClose={onClose}
      subtitle="Sesuaikan Kriteria Pencarian"
      title="Filter Lengkap Kost"
    >
      <div className="space-y-6">
        {/* TIER VERIFIKASI */}
        <section>
          <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
            <SlidersHorizontal size={15} className="text-emerald-700" />
            Tier Layanan &amp; Verifikasi
          </h3>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { value: "Semua", label: "Semua Tier" },
                { value: "VERIFIED", label: "KlikKost Verified" },
                { value: "REGULAR", label: "Listing Reguler" },
              ] as { value: TierFilter; label: string }[]
            ).map((item) => (
              <button
                key={item.value}
                type="button"
                aria-pressed={verified === item.value}
                onClick={() => setVerified(item.value)}
                className={`min-h-11 rounded-xl border px-3 text-xs font-semibold transition-all duration-200 ease-out active:scale-[0.97] ${
                  verified === item.value
                    ? "border-emerald-600 bg-emerald-600 text-white shadow-sm shadow-emerald-600/20 hover:bg-emerald-700 hover:text-white focus-visible:text-white active:text-white"
                    : "glass-pill text-slate-700 hover:text-slate-900"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </section>

        {/* TIPE KOST */}
        <section>
          <h3 className="mb-3 text-sm font-bold text-slate-900">Tipe Kost</h3>
          <div className="flex flex-wrap gap-2">
            {["Putra", "Putri", "Campur"].map((item) => (
              <Chip
                key={item}
                selected={tipe.includes(item)}
                onClick={() => setTipe(item)}
              >
                {item}
              </Chip>
            ))}
          </div>
        </section>

        {/* FAKULTAS TERDEKAT */}
        <section>
          <h3 className="mb-3 text-sm font-bold text-slate-900">
            Dekat Fakultas UNNES
          </h3>
          <div className="flex flex-wrap gap-2">
            {faculties.map((item) => (
              <Chip
                key={item}
                selected={fakultas === item}
                onClick={() => setFakultas(item)}
              >
                {item === "Semua" ? "Semua Fakultas" : item}
              </Chip>
            ))}
          </div>
        </section>

        {/* HARGA */}
        <section>
          <h3 className="mb-3 text-sm font-bold text-slate-900">
            Rentang Harga per Bulan
          </h3>

          <div className="mb-4 grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="min-harga"
                className="mb-1.5 block text-xs font-medium text-slate-600"
              >
                Harga Minimum
              </label>
              <input
                id="min-harga"
                type="number"
                min={0}
                max={maxHarga}
                step={50000}
                value={minHarga}
                onChange={(e) =>
                  setMinHarga(Math.min(Number(e.target.value) || 0, maxHarga))
                }
                className="glass-input min-h-11 w-full rounded-xl px-3 text-sm tabular-nums text-slate-900 outline-none"
              />
              <p className="mt-1 text-xs tabular-nums text-slate-600">
                {formatRupiah(minHarga)}
              </p>
            </div>

            <div>
              <label
                htmlFor="max-harga"
                className="mb-1.5 block text-xs font-medium text-slate-600"
              >
                Harga Maksimum
              </label>
              <input
                id="max-harga"
                type="number"
                min={minHarga}
                max={3000000}
                step={50000}
                value={maxHarga}
                onChange={(e) =>
                  setMaxHarga(Math.max(Number(e.target.value) || 0, minHarga))
                }
                className="glass-input min-h-11 w-full rounded-xl px-3 text-sm tabular-nums text-slate-900 outline-none"
              />
              <p className="mt-1 text-xs tabular-nums text-slate-600">
                {formatRupiah(maxHarga)}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <input
              aria-label="Slider harga minimum"
              type="range"
              min={0}
              max={2000000}
              step={50000}
              value={minHarga}
              onChange={(e) =>
                setMinHarga(Math.min(Number(e.target.value), maxHarga))
              }
              className="w-full accent-emerald-600"
            />
            <input
              aria-label="Slider harga maksimum"
              type="range"
              min={0}
              max={2000000}
              step={50000}
              value={maxHarga}
              onChange={(e) =>
                setMaxHarga(Math.max(Number(e.target.value), minHarga))
              }
              className="w-full accent-emerald-600"
            />
          </div>
        </section>

        {/* KETERSEDIAAN */}
        <section>
          <label className="glass-pill flex min-h-11 cursor-pointer items-center justify-between rounded-xl px-4 py-2.5">
            <span className="text-sm font-semibold text-slate-900">
              Hanya tampilkan kost dengan kamar tersedia
            </span>
            <input
              type="checkbox"
              checked={onlyAvailable}
              onChange={(e) => setOnlyAvailable(e.target.checked)}
              className="h-5 w-5 accent-emerald-600"
            />
          </label>
        </section>

        {/* FASILITAS */}
        <section>
          <h3 className="mb-3 text-sm font-bold text-slate-900">Fasilitas</h3>
          <div className="flex flex-wrap gap-2">
            {facilities.map((item) => (
              <Chip
                key={item}
                selected={fasilitas.includes(item)}
                onClick={() => setFasilitas(item)}
              >
                {item}
              </Chip>
            ))}
          </div>
        </section>

        {/* SORT */}
        <section>
          <h3 className="mb-3 text-sm font-bold text-slate-900">Urutkan</h3>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="glass-input min-h-11 w-full rounded-xl px-3 text-sm text-slate-900 outline-none"
          >
            <option value="Prioritas Verified">
              Prioritas KlikKost Verified (Rekomendasi)
            </option>
            <option value="Harga Terendah">Harga Terendah (Verified dulu)</option>
            <option value="Harga Tertinggi">Harga Tertinggi (Verified dulu)</option>
            <option value="Jarak Terdekat">Jarak Terdekat ke UNNES</option>
            <option value="Rating Tertinggi">Rating Tertinggi</option>
          </select>
        </section>

        <div className="flex gap-3 border-t border-slate-200/70 pt-4">
          <Button variant="outline" onClick={reset} className="min-w-24">
            Reset
          </Button>
          <Button className="flex-1 tabular-nums" onClick={onClose}>
            Tampilkan {resultCount} kost
          </Button>
        </div>
      </div>
    </Modal>
  );
}
