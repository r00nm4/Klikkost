import Link from "next/link";
import {
  Building2,
  ClipboardCheck,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { getAdminOverviewData } from "@/lib/adminQueries";
import {
  PendingOwnersQuickCard,
  QuickApprovalList,
  RoomAvailabilityProgressCard,
  SubmissionTrendCard,
  TopClickedKostsCard,
} from "./AdminOverviewClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const {
    totalKostCount,
    verifiedCount,
    regularCount,
    pendingOwnerCount,
    pendingReviewCount,
    totalWaClicks,
    waClicks7d,
    totalVerifiedClicks,
    verifiedClicks7d,
    totalDetailViews,
    topClickedKosts,
    pendingOwners,
    pendingReviewKosts,
    topRooms,
    series7,
    series30,
  } = await getAdminOverviewData();

  const verifiedPct =
    totalKostCount > 0 ? Math.round((verifiedCount / totalKostCount) * 100) : 0;
  const regularPct = totalKostCount > 0 ? 100 - verifiedPct : 0;

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const verifiedStroke = (verifiedPct / 100) * circumference;

  const cards = [
    {
      label: "Total Kost Terdaftar",
      value: totalKostCount,
      detail: `${verifiedCount} Verified · ${regularCount} Reguler`,
      icon: Building2,
      iconClass: "border-emerald-500/25 bg-emerald-50/90 text-emerald-700",
    },
    {
      label: "KlikKost Verified",
      value: verifiedCount,
      detail: `${verifiedPct}% dari seluruh listing`,
      icon: ShieldCheck,
      iconClass: "border-emerald-500/35 bg-emerald-600 text-white",
    },
    {
      label: "Pemilik Menunggu Verifikasi",
      value: pendingOwnerCount,
      detail: "akun owner berstatus PENDING",
      icon: UserCheck,
      iconClass: "border-amber-300/70 bg-amber-50/90 text-amber-700",
    },
    {
      label: "Listing Menunggu Review",
      value: pendingReviewCount,
      detail: "status PENDING_REVIEW",
      icon: ClipboardCheck,
      iconClass: "border-sky-300/70 bg-sky-50/90 text-sky-700",
    },
  ];

  return (
    <div className="space-y-6">
      {/* BANNER UTAMA */}
      <section className="glass-elevated glass-verified relative overflow-hidden rounded-3xl p-6 sm:p-7">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-50/90 px-3 py-1 text-xs font-bold text-emerald-700">
              <ShieldCheck size={14} />
              Pusat Kendali KlikKost
            </span>
            <h2 className="mt-3 font-heading text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              {pendingOwnerCount > 0 || pendingReviewCount > 0
                ? `${pendingOwnerCount} pemilik kost & ${pendingReviewCount} listing menunggu tinjauan`
                : "Seluruh antrean verifikasi sudah tertangani"}
            </h2>
            <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-slate-600 sm:text-sm">
              Setujui akun pemilik kost baru, kelola publikasi listing reguler, dan terbitkan laporan inspeksi 4 pilar beserta video 360° untuk KlikKost Verified.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/admin/pemilik"
              className="glass-pill kk-tactile inline-flex h-11 items-center justify-center rounded-xl px-4 text-sm font-semibold text-slate-900"
            >
              Verifikasi Pemilik ({pendingOwnerCount})
            </Link>
            <Link
              href="/admin/inspeksi"
              className="inline-flex h-11 items-center justify-center rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white shadow-md shadow-emerald-600/20 transition-all duration-200 ease-out hover:bg-emerald-700 hover:text-white focus-visible:text-white active:scale-[0.97] active:text-white"
            >
              Panel Inspeksi 4 Pilar
            </Link>
          </div>
        </div>
      </section>

      {/* 4 KARTU KPI */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="KPI admin">
        {cards.map(({ label, value, detail, icon: Icon, iconClass }) => (
          <article
            key={label}
            className="glass-card kk-animate-fade-in-up rounded-3xl p-5 transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-xl"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-medium text-slate-600">{label}</p>
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border ${iconClass}`}
              >
                <Icon size={18} />
              </span>
            </div>
            <p className="mt-3 font-heading text-3xl font-extrabold tabular-nums text-slate-900">
              {value.toLocaleString("id-ID")}
            </p>
            <p className="mt-1.5 text-xs text-slate-600">{detail}</p>
          </article>
        ))}
      </section>

      {/* KARTU STATISTIK KONVERSI & IKLAN */}
      <section className="grid gap-4 md:grid-cols-2" aria-label="Statistik konversi leads dan iklan">
        <article className="glass-card kk-animate-fade-in-up rounded-3xl p-6 transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-xl">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                Konversi Leads Langsung
              </p>
              <h2 className="mt-1 font-heading text-lg font-bold text-slate-900">
                Total Klik WhatsApp
              </h2>
            </div>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm shadow-emerald-600/20">
              <MessageCircle size={20} />
            </span>
          </div>

          <div className="mt-4 flex flex-wrap items-baseline justify-between gap-3">
            <p className="font-heading text-4xl font-extrabold tabular-nums text-slate-900">
              {totalWaClicks.toLocaleString("id-ID")}
            </p>
            <span className="rounded-full border border-emerald-500/30 bg-emerald-50/90 px-3 py-1 text-xs font-bold tabular-nums text-emerald-700">
              +{waClicks7d.toLocaleString("id-ID")} klik 7 hari terakhir
            </span>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-slate-200/70 pt-3 text-xs text-slate-600">
            <span>Indikator leads langsung mahasiswa ke WhatsApp pemilik kost</span>
            <Link
              href="/admin/pertanyaan"
              className="shrink-0 font-bold text-emerald-700 hover:underline"
            >
              Log Leads →
            </Link>
          </div>
        </article>

        <article className="glass-card glass-verified kk-animate-fade-in-up rounded-3xl p-6 transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-xl">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                Performa Paket Berbayar
              </p>
              <h2 className="mt-1 font-heading text-lg font-bold text-slate-900">
                Total Klik Listing Verified
              </h2>
            </div>
            <span className="kk-verified-shimmer flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-50/90 text-emerald-700">
              <Sparkles size={20} />
            </span>
          </div>

          <div className="mt-4 flex flex-wrap items-baseline justify-between gap-3">
            <p className="font-heading text-4xl font-extrabold tabular-nums text-slate-900">
              {totalVerifiedClicks.toLocaleString("id-ID")}
            </p>
            <span className="rounded-full border border-emerald-500/30 bg-emerald-50/90 px-3 py-1 text-xs font-bold tabular-nums text-emerald-700">
              +{verifiedClicks7d.toLocaleString("id-ID")} klik 7 hari terakhir
            </span>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-slate-200/70 pt-3 text-xs text-slate-600">
            <span>
              Eksposur KlikKost Verified ·{" "}
              <strong className="tabular-nums text-slate-900">
                {totalDetailViews.toLocaleString("id-ID")}
              </strong>{" "}
              tampilan halaman detail
            </span>
            <Link
              href="/admin/pertanyaan"
              className="shrink-0 font-bold text-emerald-700 hover:underline"
            >
              Analitik →
            </Link>
          </div>
        </article>
      </section>

      {/* VERIFIKASI PEMILIK & ANTREAN REVIEW */}
      <div className="grid gap-6 xl:grid-cols-2">
        <PendingOwnersQuickCard owners={pendingOwners} />
        <QuickApprovalList items={pendingReviewKosts} />
      </div>

      {/* BARIS GRAFIK: TREN & KOMPOSISI */}
      <div className="grid gap-6 xl:grid-cols-[1.35fr_0.85fr]">
        <SubmissionTrendCard series7={series7} series30={series30} />

        <section className="glass-card flex flex-col justify-between rounded-3xl p-6">
          <div>
            <h2 className="font-heading text-lg font-bold text-slate-900">
              Komposisi Tier Kost
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              KlikKost Verified dibanding Listing Reguler
            </p>
          </div>

          <div className="my-auto flex flex-wrap items-center justify-center gap-6 py-4 sm:justify-between">
            <div className="relative flex h-40 w-40 shrink-0 items-center justify-center">
              <svg viewBox="0 0 144 144" className="h-40 w-40 -rotate-90">
                <circle
                  cx="72"
                  cy="72"
                  r={radius}
                  fill="none"
                  stroke="#E2E8F0"
                  strokeWidth="16"
                />
                {verifiedStroke > 0 && (
                  <circle
                    cx="72"
                    cy="72"
                    r={radius}
                    fill="none"
                    stroke="#059669"
                    strokeWidth="16"
                    strokeDasharray={`${verifiedStroke} ${circumference}`}
                    strokeLinecap="round"
                  />
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-heading text-2xl font-extrabold tabular-nums text-slate-900">
                  {totalKostCount.toLocaleString("id-ID")}
                </span>
                <span className="text-[11px] font-medium text-slate-600">
                  total kost
                </span>
              </div>
            </div>

            <div className="flex-1 space-y-3">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="inline-flex items-center gap-2 font-semibold text-slate-900">
                  <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" />
                  Verified
                </span>
                <span className="tabular-nums text-xs font-semibold text-slate-600">
                  <strong className="text-slate-900">{verifiedCount}</strong> · {verifiedPct}%
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="inline-flex items-center gap-2 font-semibold text-slate-900">
                  <span className="h-2.5 w-2.5 rounded-xs bg-slate-200" />
                  Reguler
                </span>
                <span className="tabular-nums text-xs font-semibold text-slate-600">
                  <strong className="text-slate-900">{regularCount}</strong> · {regularPct}%
                </span>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* TOP 5 KOST & KETERSEDIAAN KAMAR */}
      <div className="grid gap-6 xl:grid-cols-2">
        <TopClickedKostsCard items={topClickedKosts} />
        <RoomAvailabilityProgressCard rooms={topRooms} />
      </div>
    </div>
  );
}
