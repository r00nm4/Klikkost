"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, Copy, Eye, MessageCircle, ShieldCheck, TrendingUp } from "lucide-react";

type ChartPoint = {
  label: string;
  count: number;
};

type PendingItem = {
  id: string;
  name: string;
  ownerName: string;
  area: string;
  createdAt: string;
};

type PendingOwnerItem = {
  id: string;
  fullName: string;
  email: string;
  phoneWhatsApp: string | null;
  createdAt: string;
};

type RoomAvailabilityItem = {
  id: string;
  name: string;
  availableRooms: number;
  totalRooms: number;
  kostName: string;
  area: string;
};

export type TopClickedKostItem = {
  id: string;
  name: string;
  slug: string;
  area: string;
  tier: "REGULER" | "VERIFIED";
  ownerName: string;
  waClicks: number;
  verifiedClicks: number;
  detailViews: number;
  totalClicks: number;
};

const barColors = [
  "bg-emerald-500",
  "bg-sky-500",
  "bg-violet-500",
  "bg-amber-500",
  "bg-emerald-700",
];

export function SubmissionTrendCard({
  series7,
  series30,
}: {
  series7: ChartPoint[];
  series30: ChartPoint[];
}) {
  const [range, setRange] = useState<"7" | "30">("7");
  const data = range === "7" ? series7 : series30;

  const width = 560;
  const height = 190;
  const padLeft = 28;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 28;
  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;

  const rawMax = Math.max(...data.map((d) => d.count), 4);
  const maxVal = Math.ceil(rawMax / 4) * 4;
  const midVal = Math.round(maxVal / 2);

  const points = data.map((point, index) => {
    const x =
      padLeft +
      (data.length <= 1 ? plotWidth / 2 : (index / (data.length - 1)) * plotWidth);
    const y = padTop + plotHeight - (point.count / maxVal) * plotHeight;
    return { ...point, x, y };
  });

  const linePath = points
    .map((pt, idx) => `${idx === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(" ");

  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + plotHeight).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + plotHeight).toFixed(1)} Z`
      : "";

  return (
    <section className="glass-card rounded-3xl p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-bold text-slate-900">
            Pengajuan kost masuk
          </h2>
          <p className="mt-0.5 text-xs text-slate-600">
            Jumlah listing baru per periode
          </p>
        </div>

        <div className="glass-pill inline-flex rounded-xl p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setRange("7")}
            className={`rounded-lg px-3 py-1.5 transition-all duration-200 ease-out active:scale-[0.97] ${
              range === "7"
                ? "bg-emerald-600 text-white shadow-xs hover:bg-emerald-700 hover:text-white focus-visible:text-white active:text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            7 hari
          </button>
          <button
            type="button"
            onClick={() => setRange("30")}
            className={`rounded-lg px-3 py-1.5 transition-all duration-200 ease-out active:scale-[0.97] ${
              range === "30"
                ? "bg-emerald-600 text-white shadow-xs hover:bg-emerald-700 hover:text-white focus-visible:text-white active:text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            30 hari
          </button>
        </div>
      </div>

      <div className="mt-5">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-52 w-full overflow-visible"
          role="img"
          aria-label="Grafik pengajuan kost masuk"
        >
          <defs>
            <linearGradient id="klikkostTrendFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10B981" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#10B981" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {[
            { val: maxVal, y: padTop },
            { val: midVal, y: padTop + plotHeight / 2 },
            { val: 0, y: padTop + plotHeight },
          ].map((grid) => (
            <g key={grid.val}>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={grid.y}
                y2={grid.y}
                stroke="#CBD5E1"
                strokeDasharray={grid.val === 0 ? undefined : "4 4"}
                strokeWidth="1"
              />
              <text
                x={padLeft - 8}
                y={grid.y + 4}
                textAnchor="end"
                className="fill-slate-500 text-[11px] font-medium"
              >
                {grid.val}
              </text>
            </g>
          ))}

          {areaPath && <path d={areaPath} fill="url(#klikkostTrendFill)" />}
          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke="#059669"
              strokeWidth="2.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {points.map((pt, idx) => {
            const showLabel =
              range === "7" || idx === 0 || idx === points.length - 1 || idx % 5 === 0;
            return (
              <g key={`${pt.label}-${idx}`}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={range === "7" ? 4.2 : 3}
                  fill="#FFFFFF"
                  stroke="#059669"
                  strokeWidth="2.5"
                >
                  <title>{`${pt.label}: ${pt.count} pengajuan`}</title>
                </circle>
                {showLabel && (
                  <text
                    x={pt.x}
                    y={height - 6}
                    textAnchor="middle"
                    className="fill-slate-600 text-[11px] font-medium"
                  >
                    {pt.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
}

export function PendingOwnersQuickCard({
  owners,
}: {
  owners: PendingOwnerItem[];
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  async function decide(
    owner: PendingOwnerItem,
    status: "APPROVED" | "REJECTED"
  ) {
    let rejectionNote: string | undefined;
    if (status === "REJECTED") {
      const note = window.prompt(
        `Alasan penolakan akun "${owner.fullName}" (opsional):`,
        "Data profil atau nomor WhatsApp belum dapat diverifikasi."
      );
      if (note === null) return;
      rejectionNote = note;
    }

    setError("");
    setBusyId(owner.id);
    try {
      const response = await fetch("/api/admin/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ownerVerification",
          userId: owner.id,
          status,
          rejectionNote,
        }),
      });
      const result = (await response.json()) as { message?: string };
      if (!response.ok) {
        throw new Error(result.message || "Gagal memperbarui status pemilik.");
      }
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memperbarui status pemilik."
      );
    } finally {
      setBusyId("");
    }
  }

  return (
    <section className="glass-card rounded-3xl p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-bold text-slate-900">
            Verifikasi Akun Pemilik Kost
          </h2>
          <p className="mt-0.5 text-xs text-slate-600">
            Pendaftar pemilik kost baru menunggu persetujuan
          </p>
        </div>
        <Link
          href="/admin/pemilik"
          className="rounded-full border border-amber-300/70 bg-amber-50/90 px-3 py-1 text-xs font-bold text-amber-800 hover:bg-amber-100"
        >
          Kelola semua
        </Link>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
        >
          {error}
        </p>
      )}

      {owners.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-slate-300/80 px-4 py-10 text-center text-sm text-slate-600">
          Tidak ada akun pemilik yang menunggu verifikasi.
        </div>
      ) : (
        <div className="mt-4 divide-y divide-slate-200/70">
          {owners.map((owner) => (
            <div
              key={owner.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-1"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-slate-900">
                  {owner.fullName}
                </p>
                <p className="mt-0.5 truncate text-xs text-slate-600">
                  {owner.email} · {owner.phoneWhatsApp || "WA belum diisi"}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  disabled={busyId === owner.id}
                  onClick={() => void decide(owner, "APPROVED")}
                  className="inline-flex h-9 items-center justify-center rounded-xl bg-emerald-600 px-3.5 text-xs font-bold text-white shadow-xs transition-all duration-200 ease-out hover:bg-emerald-700 hover:text-white focus-visible:text-white active:scale-[0.97] active:text-white disabled:opacity-50"
                >
                  Setujui
                </button>
                <button
                  type="button"
                  disabled={busyId === owner.id}
                  onClick={() => void decide(owner, "REJECTED")}
                  className="inline-flex h-9 items-center justify-center rounded-xl border border-rose-200 bg-white/80 px-3.5 text-xs font-bold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                >
                  Tolak
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export function QuickApprovalList({ items }: { items: PendingItem[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  async function handlePublish(
    item: PendingItem,
    publishStatus: "PUBLISHED" | "ARCHIVED"
  ) {
    if (
      publishStatus === "ARCHIVED" &&
      !window.confirm(`Arsipkan pengajuan "${item.name}"?`)
    ) {
      return;
    }
    setError("");
    setBusyId(item.id);
    try {
      const response = await fetch("/api/admin/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "publishStatus",
          kostId: item.id,
          publishStatus,
        }),
      });
      const result = (await response.json()) as { message?: string };
      if (!response.ok) {
        throw new Error(result.message || "Perubahan gagal disimpan.");
      }
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Perubahan gagal disimpan."
      );
    } finally {
      setBusyId("");
    }
  }

  return (
    <section className="glass-card rounded-3xl p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-bold text-slate-900">
            Antrean Review Listing
          </h2>
          <p className="mt-0.5 text-xs text-slate-600">
            Listing baru dari pemilik kost siap ditayangkan
          </p>
        </div>

        <Link
          href="/admin/antrean"
          className="rounded-full border border-emerald-500/30 bg-emerald-50/90 px-3 py-1 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
        >
          Lihat semua
        </Link>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
        >
          {error}
        </p>
      )}

      {items.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-slate-300/80 px-4 py-10 text-center text-sm text-slate-600">
          Tidak ada listing yang menunggu review.
        </div>
      ) : (
        <div className="mt-4 divide-y divide-slate-200/70">
          {items.map((kost) => (
            <div
              key={kost.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-1"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-slate-900">
                  {kost.name}
                </p>
                <p className="mt-0.5 truncate text-xs text-slate-600">
                  {kost.ownerName} · {kost.area} ·{" "}
                  {new Intl.DateTimeFormat("id-ID", {
                    dateStyle: "medium",
                    timeZone: "Asia/Jakarta",
                  }).format(new Date(kost.createdAt))}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  disabled={busyId === kost.id}
                  onClick={() => void handlePublish(kost, "PUBLISHED")}
                  className="inline-flex h-9 items-center justify-center rounded-xl bg-emerald-600 px-3.5 text-xs font-bold text-white shadow-xs transition-all duration-200 ease-out hover:bg-emerald-700 hover:text-white focus-visible:text-white active:scale-[0.97] active:text-white disabled:opacity-50"
                >
                  Tayangkan
                </button>
                <button
                  type="button"
                  disabled={busyId === kost.id}
                  onClick={() => void handlePublish(kost, "ARCHIVED")}
                  className="inline-flex h-9 items-center justify-center rounded-xl border border-rose-200 bg-white/80 px-3.5 text-xs font-bold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                >
                  Arsipkan
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export function RoomAvailabilityProgressCard({
  rooms,
}: {
  rooms: RoomAvailabilityItem[];
}) {
  return (
    <section className="glass-card rounded-3xl p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-bold text-slate-900">
            Ketersediaan kamar
          </h2>
          <p className="mt-0.5 text-xs text-slate-600">
            Kamar kosong dibanding kapasitas kost aktif
          </p>
        </div>
        <Link
          href="/admin/ketersediaan"
          className="text-xs font-bold text-emerald-700 hover:underline"
        >
          Kelola →
        </Link>
      </div>

      {rooms.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-slate-300/80 px-4 py-10 text-center text-sm text-slate-600">
          Belum ada kamar tersedia.
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          {rooms.map((room, index) => {
            const pct =
              room.totalRooms > 0
                ? Math.min(100, Math.round((room.availableRooms / room.totalRooms) * 100))
                : 0;
            const barClass = barColors[index % barColors.length];

            return (
              <div key={room.id}>
                <div className="flex items-center justify-between gap-3">
                  <p className="truncate text-sm text-slate-900">
                    <span className="font-bold">{room.kostName}</span>{" "}
                    <span className="text-xs font-normal text-slate-600">
                      · {room.area}
                    </span>
                  </p>
                  <span className="shrink-0 rounded-full border border-emerald-500/25 bg-emerald-50/90 px-2.5 py-0.5 text-xs font-bold tabular-nums text-emerald-700">
                    {room.availableRooms} / {room.totalRooms}
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200/75">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${barClass}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function TopClickedKostsCard({
  items,
}: {
  items: TopClickedKostItem[];
}) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  async function copyPerformanceReport(item: TopClickedKostItem) {
    const summaryText = [
      `Laporan Performa KlikKost — ${item.name}`,
      `Pemilik/Pengelola: ${item.ownerName} (${item.area})`,
      `Status Tier: ${item.tier === "VERIFIED" ? "KlikKost Verified" : "Listing Reguler"}`,
      `• Klik WhatsApp (Leads): ${item.waClicks} klik`,
      `• Klik Spotlight Verified: ${item.verifiedClicks} klik`,
      `• Tampilan Halaman Detail: ${item.detailViews} kali`,
      `Total Interaksi Tercatat: ${item.totalClicks} klik`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(summaryText);
      setCopiedId(item.id);
      window.setTimeout(() => {
        setCopiedId((current) => (current === item.id ? null : current));
      }, 2000);
    } catch {
      // Abaikan jika izin clipboard dibatasi browser.
    }
  }

  return (
    <section className="glass-card rounded-3xl p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
            <TrendingUp size={14} />
            Performa Leads &amp; Eksposur
          </span>
          <h2 className="mt-1 font-heading text-lg font-bold text-slate-900">
            Top 5 Kost Paling Banyak Diklik
          </h2>
          <p className="mt-0.5 text-xs text-slate-600">
            Peringkat berdasarkan klik WhatsApp, klik Verified, dan tampilan detail
          </p>
        </div>
        <Link
          href="/admin/pertanyaan"
          className="text-xs font-bold text-emerald-700 hover:underline"
        >
          Lihat Log →
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-slate-300/80 px-4 py-10 text-center text-sm text-slate-600">
          Belum ada klik leads atau eksposur yang tercatat di server.
        </div>
      ) : (
        <div className="mt-4 divide-y divide-slate-200/70">
          {items.map((item, idx) => {
            const isVerified = item.tier === "VERIFIED";
            const isCopied = copiedId === item.id;

            return (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-1"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold tabular-nums ${
                      idx === 0
                        ? "bg-emerald-600 text-white shadow-xs"
                        : "border border-slate-200/80 bg-white/80 text-slate-800"
                    }`}
                  >
                    #{idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/kost/${item.slug}`}
                        target="_blank"
                        className="truncate text-sm font-bold text-slate-900 hover:text-emerald-700"
                      >
                        {item.name}
                      </Link>
                      {isVerified ? (
                        <span className="kk-verified-shimmer inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-50/90 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                          <ShieldCheck size={11} />
                          Verified
                        </span>
                      ) : (
                        <span className="rounded-full border border-slate-200/80 bg-white/80 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                          Reguler
                        </span>
                      )}
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tabular-nums text-slate-600">
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                        <MessageCircle size={12} />
                        {item.waClicks} WA
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <ShieldCheck size={12} className="text-emerald-600" />
                        {item.verifiedClicks} Verified
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Eye size={12} className="text-slate-500" />
                        {item.detailViews} Detail
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span className="rounded-full border border-emerald-500/25 bg-emerald-50/90 px-2.5 py-1 text-xs font-extrabold tabular-nums text-emerald-700">
                    {item.totalClicks} klik
                  </span>
                  <button
                    type="button"
                    onClick={() => void copyPerformanceReport(item)}
                    className={`glass-pill kk-tactile inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold ${
                      isCopied
                        ? "border-emerald-500/40 bg-emerald-50/90 text-emerald-800"
                        : "text-slate-800 hover:border-emerald-500/40 hover:text-emerald-700"
                    }`}
                  >
                    {isCopied ? <Check size={13} /> : <Copy size={13} />}
                    <span>{isCopied ? "Disalin" : "Salin Ringkasan"}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
