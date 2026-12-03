"use client";

import Link from "next/link";
import Image from "next/image";
import {
  AlertTriangle,
  ArrowUpRight,
  Droplets,
  Heart,
  MapPin,
  MessageCircle,
  Play,
  Scale,
  ShieldCheck,
  Star,
  Wifi,
} from "lucide-react";

import type { KostListing } from "@/types";
import { formatRupiah, isOlderThan30Days } from "@/utils/formatRupiah";
import { formatKostAddress } from "@/utils/formatKostAddress";
import {
  getDefaultKostInquiryMessage,
  getKostWhatsappUrl,
  getPricingSummaryLine,
} from "@/utils/kostHelpers";
import { trackLeadEvent } from "@/lib/analytics";
import { useSavedStore } from "@/store/savedStore";
import { useContactStore } from "@/store/contactStore";
import { useCompareStore } from "@/store/compareStore";
import Badge from "@/components/ui/badge";

interface KostCardProps {
  kost: KostListing;
  sourcePage?: string;
}

export default function KostCard({
  kost,
  sourcePage = "BERANDA",
}: KostCardProps) {
  const { savedIds, toggleSaved } = useSavedStore();
  const { compareIds, toggleCompare } = useCompareStore();
  const addContact = useContactStore((state) => state.addContact);

  const isSaved = savedIds.includes(kost.id);
  const isCompared = compareIds.includes(kost.id);
  const isVerified = kost.verificationTier === "VERIFIED";
  const isFull = kost.availableRooms === 0;
  const stale = kost.updatedAt ? isOlderThan30Days(kost.updatedAt) : false;

  function openWhatsApp() {
    const message = getDefaultKostInquiryMessage(kost);
    addContact({
      kostId: kost.id,
      status: "WA_SENT",
      pesan: message,
      waktu: new Date().toISOString(),
    });
    trackLeadEvent({
      kostId: kost.id,
      eventType: "WHATSAPP_CLICK",
      sourcePage,
      messagePreview: message,
    });
    window.open(
      getKostWhatsappUrl(kost, message),
      "_blank",
      "noopener,noreferrer"
    );
  }

  function trackVerifiedClick() {
    if (!isVerified) return;
    trackLeadEvent({
      kostId: kost.id,
      eventType: "VERIFIED_SPOTLIGHT_CLICK",
      sourcePage,
    });
  }

  return (
    <article
      className={`glass-card kk-animate-fade-in-up group flex h-full flex-col overflow-hidden rounded-2xl transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-xl ${
        isVerified
          ? "glass-verified hover:bg-white/85"
          : "hover:border-slate-300/90 hover:bg-white/85"
      }`}
    >
      {/* MEDIA */}
      <div className="relative aspect-[16/10] overflow-hidden bg-slate-200/60">
        {kost.photos[0] ? (
          <Image
            src={kost.photos[0].url}
            alt={kost.photos[0].caption || `Foto ${kost.name}`}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            unoptimized
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-slate-600">
            Foto belum tersedia
          </div>
        )}

        {/* Top Left: Gender & Availability */}
        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          <Badge variant="gender">{kost.genderType}</Badge>
          {isFull ? (
            <Badge variant="danger">Penuh</Badge>
          ) : kost.availableRooms <= 3 ? (
            <Badge variant="warning" className="tabular-nums">
              Sisa {kost.availableRooms} kamar
            </Badge>
          ) : null}
        </div>

        {/* Top Right: Compare & Save (44x44 tap targets) */}
        <div className="absolute right-3 top-3 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => toggleCompare(kost.id)}
            aria-label={
              isCompared
                ? `Keluarkan ${kost.name} dari perbandingan`
                : `Bandingkan ${kost.name}`
            }
            aria-pressed={isCompared}
            title={isCompared ? "Masuk perbandingan" : "Bandingkan kost"}
            className={`flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-md transition-all duration-200 ease-out active:scale-[0.97] ${
              isCompared
                ? "border-emerald-500 bg-emerald-600 text-white shadow-md shadow-emerald-600/25 hover:bg-emerald-700 hover:text-white focus-visible:text-white active:text-white"
                : "border-white/80 bg-white/85 text-slate-700 hover:bg-white hover:text-emerald-700"
            }`}
          >
            <Scale size={17} strokeWidth={2} />
          </button>

          <button
            type="button"
            onClick={() => toggleSaved(kost.id)}
            aria-label={
              isSaved
                ? `Hapus ${kost.name} dari tersimpan`
                : `Simpan ${kost.name}`
            }
            aria-pressed={isSaved}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/80 bg-white/85 text-slate-700 backdrop-blur-md transition-all hover:bg-white hover:text-rose-600"
          >
            <Heart
              size={17}
              strokeWidth={2}
              fill={isSaved ? "#E11D48" : "none"}
              color={isSaved ? "#E11D48" : "currentColor"}
            />
          </button>
        </div>

        {/* Bottom Left: Tier Verification Badge */}
        <div className="absolute bottom-3 left-3 flex flex-wrap items-center gap-1.5">
          {isVerified ? (
            <>
              <span className="kk-verified-shimmer inline-flex items-center gap-1 rounded-full border border-emerald-300/60 bg-emerald-600/95 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm backdrop-blur-md">
                <ShieldCheck size={13} strokeWidth={2.2} />
                KlikKost Verified
              </span>
              {kost.inspectionReport?.documentation.hasVideoWalkthrough && (
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-900/65 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
                  <Play size={11} className="fill-white" />
                  Video 30d
                </span>
              )}
            </>
          ) : (
            <span className="inline-flex items-center rounded-full border border-white/75 bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-slate-700 backdrop-blur-md">
              Listing Reguler · Info Pemilik
            </span>
          )}
        </div>

        {/* Bottom Right: Distance */}
        <div className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-slate-900/65 px-2.5 py-1 text-[11px] font-semibold tabular-nums text-white backdrop-blur-md">
          <MapPin size={12} className="text-emerald-300" />
          {kost.distanceMeters} m
        </div>
      </div>

      {/* BODY */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link
              href={`/kost/${kost.slug}`}
              onClick={trackVerifiedClick}
              className="block truncate font-heading text-base font-bold text-slate-900 transition-colors hover:text-emerald-700"
            >
              {kost.name}
            </Link>
            <p className="mt-1 truncate text-xs text-slate-600">
              {formatKostAddress(kost.address)}
            </p>
          </div>

          <div className="shrink-0 rounded-full border border-slate-200/70 bg-white/75 px-2.5 py-1 text-xs font-semibold tabular-nums text-slate-900 backdrop-blur-md">
            {kost.rating !== undefined ? (
              <span className="inline-flex items-center gap-1">
                <Star
                  size={13}
                  className="fill-amber-500 text-amber-500"
                  strokeWidth={1.5}
                />
                {kost.rating.toFixed(1)}
                {kost.reviewCount ? (
                  <span className="text-slate-600">({kost.reviewCount})</span>
                ) : null}
              </span>
            ) : kost.isNew ? (
              <span className="text-emerald-700">Baru</span>
            ) : (
              <span className="text-slate-600">Belum ada ulasan</span>
            )}
          </div>
        </div>

        {/* Faculties & Room Size */}
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-slate-700">
          <span className="rounded-full border border-slate-200/70 bg-white/70 px-2.5 py-0.5 text-slate-900">
            Dekat {kost.nearestFaculties.slice(0, 3).join(", ")}
          </span>
          <span className="rounded-full border border-slate-200/70 bg-white/70 px-2.5 py-0.5 tabular-nums text-slate-700">
            {kost.roomSize}
          </span>
        </div>

        {/* Tier-specific Highlights */}
        {isVerified && kost.inspectionReport ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-50/90 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
              <ShieldCheck size={12} />
              Sanitasi: {kost.inspectionReport.sanitation.status}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200/70 bg-white/75 px-2.5 py-1 text-[11px] font-semibold tabular-nums text-slate-900">
              <Wifi size={12} className="text-emerald-700" />
              {kost.inspectionReport.utilities.wifiSpeedMbps} Mbps
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200/70 bg-white/75 px-2.5 py-1 text-[11px] font-medium text-slate-700">
              <Droplets size={12} className="text-emerald-700" />
              {kost.inspectionReport.utilities.waterQuality.split(",")[0]}
            </span>
          </div>
        ) : (
          <div className="mt-3 space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {kost.roomFacilities.slice(0, 3).map((facility) => (
                <span
                  key={facility}
                  className="rounded-full border border-slate-200/70 bg-white/75 px-2.5 py-1 text-[11px] font-medium text-slate-700"
                >
                  {facility}
                </span>
              ))}
            </div>
            <p className="flex items-start gap-1.5 rounded-xl border border-amber-200/80 bg-amber-50/80 px-2.5 py-1.5 text-[11px] leading-4 text-amber-900">
              <AlertTriangle size={13} className="mt-0.5 shrink-0 text-amber-600" />
              Belum inspeksi fisik KlikKost — cek lokasi langsung sebelum bayar.
            </p>
          </div>
        )}

        {/* Pricing summary + Updated freshness */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="font-medium text-slate-600">
            {getPricingSummaryLine(kost)}
          </span>
          <span className={stale ? "font-semibold text-amber-700" : "text-slate-600"}>
            {kost.updatedAtLabel}
          </span>
        </div>

        {/* FOOTER */}
        <div className="mt-auto flex items-end justify-between gap-2 border-t border-slate-200/70 pt-4">
          <div className="min-w-0">
            <p className="font-heading text-lg font-extrabold tabular-nums text-slate-900">
              {formatRupiah(kost.pricing.monthlyRent)}
              <span className="ml-1 text-xs font-normal text-slate-600">/bln</span>
            </p>
            <p className="mt-0.5 truncate text-[11px] text-slate-600">
              {isVerified && !kost.pricing.hasHiddenFees
                ? "Biaya transparan terverifikasi"
                : kost.pricing.deposit !== null
                ? `Deposit ${formatRupiah(kost.pricing.deposit)}`
                : "Konfirmasi detail biaya ke pemilik"}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <Link
              href={`/kost/${kost.slug}`}
              onClick={trackVerifiedClick}
              className="glass-pill kk-tactile inline-flex min-h-11 items-center justify-center gap-1 rounded-xl px-3 text-xs font-semibold text-slate-900"
              aria-label={`Lihat detail ${kost.name}`}
            >
              Detail
              <ArrowUpRight size={14} />
            </Link>
            <button
              type="button"
              onClick={openWhatsApp}
              disabled={!kost.ownerWhatsapp}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-xs font-medium text-white shadow-md shadow-emerald-600/20 transition-all duration-200 ease-out hover:bg-emerald-700 hover:text-white focus-visible:text-white active:scale-[0.97] active:text-white disabled:transform-none disabled:cursor-not-allowed disabled:bg-slate-200/80 disabled:text-slate-400 disabled:shadow-none"
            >
              <MessageCircle size={15} />
              Chat WA
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
