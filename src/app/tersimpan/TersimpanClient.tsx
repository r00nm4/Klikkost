"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowRight, Heart, Scale, Trash2 } from "lucide-react";
import Header from "@/components/layout/header";
import KostCard from "@/components/kost/KostCard";
import { CompareBar, ComparisonMatrix } from "@/components/kost/CompareDrawer";
import type { KostListing } from "@/types";
import { useSavedStore } from "@/store/savedStore";
import { useSavedHydrated } from "@/store/usePersistedHydration";
import { sortKostListings } from "@/utils/kostHelpers";

export default function TersimpanClient({
  kostData,
}: {
  kostData: KostListing[];
}) {
  const hydrated = useSavedHydrated();
  const savedIds = useSavedStore((state) => state.savedIds);
  const clearSaved = useSavedStore((state) => state.clearSaved);

  const savedKost = useMemo(
    () =>
      sortKostListings(
        kostData.filter((kost) => savedIds.includes(kost.id)),
        "Prioritas Verified"
      ),
    [kostData, savedIds]
  );

  const recommendations = useMemo(
    () => sortKostListings(kostData, "Prioritas Verified").slice(0, 3),
    [kostData]
  );

  function confirmClearSaved() {
    if (window.confirm("Hapus semua kost dari daftar tersimpan?")) {
      clearSaved();
    }
  }

  return (
    <main className="min-h-[100dvh] pb-32 md:pb-14">
      <Header />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Daftar Pilihanmu
            </p>
            <h1 className="mt-1 font-heading text-3xl font-bold text-slate-900">
              Kost Tersimpan
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              {hydrated
                ? `${savedKost.length} kost tersimpan di perangkat ini (tanpa perlu login).`
                : "Memuat daftar kost tersimpan..."}
            </p>
          </div>

          {hydrated && savedIds.length > 0 && (
            <button
              type="button"
              onClick={confirmClearSaved}
              className="glass-pill inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-slate-700 hover:border-rose-300/80 hover:bg-rose-50/90 hover:text-rose-700"
            >
              <Trash2 size={16} />
              Hapus Semua
            </button>
          )}
        </div>

        {!hydrated ? (
          <div
            className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
            aria-label="Memuat kost tersimpan"
          >
            {[0, 1, 2].map((item) => (
              <div key={item} className="glass-card overflow-hidden rounded-2xl">
                <div className="kk-skeleton aspect-[16/10]" />
                <div className="space-y-3 p-5">
                  <div className="kk-skeleton h-4 w-2/3 rounded" />
                  <div className="kk-skeleton h-3 w-1/2 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : savedKost.length > 0 ? (
          <div className="space-y-10">
            <div className="grid items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {savedKost.map((kost) => (
                <KostCard key={kost.id} kost={kost} sourcePage="TERSIMPAN" />
              ))}
            </div>

            {savedKost.length >= 2 && (
              <section>
                <div className="mb-4 flex items-center gap-2.5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/25 bg-emerald-50/90 text-emerald-700">
                    <Scale size={18} />
                  </span>
                  <div>
                    <h2 className="font-heading text-xl font-bold text-slate-900">
                      Perbandingan Kost Tersimpan
                    </h2>
                    <p className="text-xs text-slate-600">
                      Bandingkan status verifikasi, biaya, jarak, dan hasil uji 4 pilar secara langsung
                    </p>
                  </div>
                </div>
                <ComparisonMatrix
                  items={savedKost.slice(0, 3)}
                  sourcePage="TERSIMPAN"
                />
              </section>
            )}
          </div>
        ) : (
          <div className="glass-card mx-auto max-w-xl rounded-3xl px-6 py-12 text-center sm:px-10">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-500/25 bg-emerald-50/90 text-emerald-700 shadow-xs">
              <Heart size={24} />
            </span>
            <h2 className="mt-4 font-heading text-xl font-bold text-slate-900">
              {savedIds.length > 0
                ? "Kost tersimpan tidak tersedia"
                : "Belum ada kost tersimpan"}
            </h2>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-600">
              {savedIds.length > 0
                ? "Data kost yang pernah kamu simpan sudah tidak ditemukan."
                : "Tekan ikon hati pada kartu kost untuk menyimpannya di perangkat ini dan membandingkannya nanti."}
            </p>
            <Link
              href="/"
              className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-medium text-white shadow-md shadow-emerald-600/20 transition-all duration-200 ease-out hover:bg-emerald-700 hover:text-white focus-visible:text-white active:scale-[0.97] active:text-white"
            >
              Jelajahi Kost
              <ArrowRight size={16} />
            </Link>
          </div>
        )}

        {savedKost.length === 0 && (
          <section className="mt-12">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  Pilihan Teratas
                </p>
                <h2 className="mt-1 font-heading text-2xl font-bold text-slate-900">
                  Rekomendasi Kost Dekat UNNES
                </h2>
              </div>
              <Link
                href="/"
                className="text-xs font-semibold text-emerald-700 hover:underline sm:text-sm"
              >
                Lihat semua kost
              </Link>
            </div>
            <div className="grid items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {recommendations.map((kost) => (
                <KostCard key={kost.id} kost={kost} sourcePage="TERSIMPAN" />
              ))}
            </div>
          </section>
        )}
      </div>

      <CompareBar kostData={kostData} sourcePage="TERSIMPAN" />
    </main>
  );
}
