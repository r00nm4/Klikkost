"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ExternalLink,
  Eye,
  MessageCircle,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

type LeadEventType = "WHATSAPP_CLICK" | "VERIFIED_SPOTLIGHT_CLICK" | "DETAIL_VIEW";
type EventFilter = "ALL" | LeadEventType;
type AreaFilter = "ALL" | "SEKARAN" | "BANARAN" | "PATEMON" | "LAINNYA";

export interface AdminLeadEventRow {
  id: string;
  kostId: string;
  eventType: LeadEventType;
  sourcePage: string;
  messagePreview: string | null;
  createdAt: string;
  kost: {
    id: string;
    slug: string;
    name: string;
    area: "SEKARAN" | "BANARAN" | "PATEMON" | "LAINNYA";
    tier: "REGULER" | "VERIFIED";
    address: string;
    ownerName: string;
    ownerWhatsapp: string;
  };
}

export interface AdminLeadSummary {
  totalEvents: number;
  waClicks: number;
  waClicks7d: number;
  verifiedClicks: number;
  verifiedClicks7d: number;
  detailViews: number;
}

const areaLabels: Record<string, string> = {
  SEKARAN: "Sekaran",
  BANARAN: "Banaran",
  PATEMON: "Patemon",
  LAINNYA: "Lainnya",
};

const sourceLabels: Record<string, string> = {
  BERANDA: "Beranda",
  PETA: "Peta",
  DETAIL_KOST: "Detail Kost",
  RIWAYAT: "Riwayat",
  TERSIMPAN: "Tersimpan",
};

const eventBadges: Record<
  LeadEventType,
  { label: string; className: string; icon: typeof MessageCircle }
> = {
  WHATSAPP_CLICK: {
    label: "Klik WhatsApp",
    className: "border-emerald-500/35 bg-emerald-50/90 text-emerald-700",
    icon: MessageCircle,
  },
  VERIFIED_SPOTLIGHT_CLICK: {
    label: "Klik Kost Verified",
    className: "border-sky-300/80 bg-sky-50/90 text-sky-700",
    icon: Sparkles,
  },
  DETAIL_VIEW: {
    label: "Tampilan Detail",
    className: "border-slate-200/80 bg-white/80 text-slate-700",
    icon: Eye,
  },
};

function formatTimestampWib(iso: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(iso));
}

export default function AdminClient({
  summary,
  events,
}: {
  summary: AdminLeadSummary;
  events: AdminLeadEventRow[];
}) {
  const [eventFilter, setEventFilter] = useState<EventFilter>("ALL");
  const [areaFilter, setAreaFilter] = useState<AreaFilter>("ALL");
  const [query, setQuery] = useState("");

  const filteredEvents = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return events.filter((event) => {
      const matchesType =
        eventFilter === "ALL" || event.eventType === eventFilter;
      const matchesArea =
        areaFilter === "ALL" || event.kost.area === areaFilter;
      const matchesQuery =
        !keyword ||
        event.kost.name.toLowerCase().includes(keyword) ||
        event.kost.address.toLowerCase().includes(keyword) ||
        event.kost.ownerName.toLowerCase().includes(keyword);
      return matchesType && matchesArea && matchesQuery;
    });
  }, [areaFilter, eventFilter, events, query]);

  const filterTabs: { value: EventFilter; label: string }[] = [
    { value: "ALL", label: `Semua (${events.length})` },
    { value: "WHATSAPP_CLICK", label: "Klik WhatsApp" },
    { value: "VERIFIED_SPOTLIGHT_CLICK", label: "Klik Kost Verified" },
    { value: "DETAIL_VIEW", label: "Tampilan Detail" },
  ];

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
            Analitik Server-Side · PostgreSQL
          </p>
          <h2 className="mt-1 font-heading text-2xl font-extrabold tracking-tight text-slate-900">
            Log &amp; Analitik Klik Leads
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Pantau klik WhatsApp mahasiswa, interaksi spotlight KlikKost Verified, dan kunjungan detail kost secara real-time dari seluruh perangkat.
          </p>
        </div>
      </div>

      {/* KARTU RINGKASAN */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <article className="glass-card kk-animate-fade-in-up rounded-3xl p-5 transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-xl">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Total Aktivitas
            </p>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/80 bg-white/80 text-slate-800">
              <Activity size={17} />
            </span>
          </div>
          <p className="mt-2.5 font-heading text-3xl font-extrabold tabular-nums text-slate-900">
            {summary.totalEvents.toLocaleString("id-ID")}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Menampilkan maks. 300 log terbaru
          </p>
        </article>

        <article className="glass-card kk-animate-fade-in-up rounded-3xl p-5 transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-xl">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Klik WhatsApp
            </p>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
              <MessageCircle size={17} />
            </span>
          </div>
          <p className="mt-2.5 font-heading text-3xl font-extrabold tabular-nums text-slate-900">
            {summary.waClicks.toLocaleString("id-ID")}
          </p>
          <p className="mt-1 text-xs font-medium text-emerald-700">
            +{summary.waClicks7d.toLocaleString("id-ID")} klik 7 hari terakhir
          </p>
        </article>

        <article className="glass-card glass-verified kk-animate-fade-in-up rounded-3xl p-5 transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-xl">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Klik Kost Verified
            </p>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-50/90 text-emerald-700">
              <Sparkles size={17} />
            </span>
          </div>
          <p className="mt-2.5 font-heading text-3xl font-extrabold tabular-nums text-slate-900">
            {summary.verifiedClicks.toLocaleString("id-ID")}
          </p>
          <p className="mt-1 text-xs font-medium text-emerald-700">
            +{summary.verifiedClicks7d.toLocaleString("id-ID")} klik 7 hari terakhir
          </p>
        </article>

        <article className="glass-card kk-animate-fade-in-up rounded-3xl p-5 transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-xl">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Tampilan Detail
            </p>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/80 bg-white/80 text-slate-700">
              <Eye size={17} />
            </span>
          </div>
          <p className="mt-2.5 font-heading text-3xl font-extrabold tabular-nums text-slate-900">
            {summary.detailViews.toLocaleString("id-ID")}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Kunjungan halaman detail kost
          </p>
        </article>
      </section>

      {/* FILTER BAR */}
      <section className="glass-card rounded-3xl p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {filterTabs.map((tab) => {
              const active = eventFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setEventFilter(tab.value)}
                  className={`min-h-10 rounded-full border px-4 text-xs font-semibold transition-all duration-200 ease-out active:scale-[0.97] ${
                    active
                      ? "border-emerald-600 bg-emerald-600 text-white shadow-sm shadow-emerald-600/20 hover:bg-emerald-700 hover:text-white focus-visible:text-white active:text-white"
                      : "glass-pill text-slate-700 hover:text-slate-900"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <select
              value={areaFilter}
              onChange={(e) => setAreaFilter(e.target.value as AreaFilter)}
              aria-label="Filter area kost"
              className="glass-input h-10 rounded-xl px-3.5 text-xs font-semibold text-slate-900 outline-none"
            >
              <option value="ALL">Semua Area</option>
              <option value="SEKARAN">Sekaran</option>
              <option value="BANARAN">Banaran</option>
              <option value="PATEMON">Patemon</option>
              <option value="LAINNYA">Lainnya</option>
            </select>

            <label className="glass-input flex h-10 items-center gap-2 rounded-xl px-3 sm:w-64">
              <Search size={15} className="shrink-0 text-slate-500" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari nama kost..."
                aria-label="Cari nama kost"
                className="w-full min-w-0 bg-transparent text-xs text-slate-900 outline-none placeholder:text-slate-500"
              />
            </label>
          </div>
        </div>
      </section>

      {/* TABEL / DAFTAR LOG KACA */}
      <section className="glass-card overflow-hidden rounded-3xl">
        {filteredEvents.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-500/25 bg-emerald-50/90 text-emerald-700">
              <MessageCircle size={22} />
            </div>
            <h3 className="mt-4 font-heading text-lg font-bold text-slate-900">
              Belum ada aktivitas yang cocok
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              {events.length === 0
                ? "Setiap klik tombol WhatsApp, kartu Verified, atau detail kost oleh pengunjung akan langsung tercatat di sini."
                : "Ubah filter aktivitas, area, atau kata kunci pencarian nama kost."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-slate-200/70 bg-white/60 text-xs font-semibold uppercase tracking-wide text-slate-600">
                <tr>
                  <th className="px-5 py-3.5">Waktu (WIB)</th>
                  <th className="px-5 py-3.5">Kost &amp; Tier</th>
                  <th className="px-5 py-3.5">Aktivitas</th>
                  <th className="px-5 py-3.5">Halaman Asal</th>
                  <th className="px-5 py-3.5">Cuplikan Pesan WhatsApp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60">
                {filteredEvents.map((event) => {
                  const badge = eventBadges[event.eventType];
                  const BadgeIcon = badge.icon;
                  const isVerified = event.kost.tier === "VERIFIED";

                  return (
                    <tr
                      key={event.id}
                      className="align-top transition-colors hover:bg-white/65"
                    >
                      <td className="whitespace-nowrap px-5 py-4 text-xs tabular-nums text-slate-600">
                        {formatTimestampWib(event.createdAt)}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/kost/${event.kost.slug}`}
                            target="_blank"
                            className="inline-flex items-center gap-1 font-semibold text-slate-900 hover:text-emerald-700"
                          >
                            {event.kost.name}
                            <ExternalLink size={12} className="text-slate-400" />
                          </Link>
                          {isVerified ? (
                            <span className="kk-verified-shimmer inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-50/90 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                              <ShieldCheck size={11} />
                              Verified
                            </span>
                          ) : (
                            <span className="glass-pill inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                              Reguler
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-slate-600">
                          {areaLabels[event.kost.area] ?? event.kost.area} · Pemilik:{" "}
                          {event.kost.ownerName}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${badge.className}`}
                        >
                          <BadgeIcon size={12} />
                          {badge.label}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4">
                        <span className="glass-pill inline-flex rounded-full px-2.5 py-1 text-xs font-semibold text-slate-800">
                          {sourceLabels[event.sourcePage] ?? event.sourcePage}
                        </span>
                      </td>
                      <td className="max-w-md px-5 py-4 text-xs leading-5 text-slate-600">
                        {event.messagePreview ? (
                          <p className="line-clamp-2 rounded-xl border border-slate-200/70 bg-white/75 px-3 py-2 text-slate-800">
                            {event.messagePreview}
                          </p>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
