"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  AlertTriangle,
  ArrowLeft,
  Bike,
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Droplets,
  Footprints,
  Gauge,
  Heart,
  MapPin,
  Maximize2,
  MessageCircle,
  Move,
  Pause,
  Play,
  RotateCcw,
  Ruler,
  Scale,
  Share2,
  ShieldCheck,
  Snowflake,
  Star,
  UserCheck,
  Wifi,
} from "lucide-react";

import type { KostListing } from "@/types";
import {
  formatDateIndonesian,
  formatRupiah,
  isOlderThan30Days,
} from "@/utils/formatRupiah";
import {
  estimateInitialMoveInCost,
  getDefaultKostInquiryMessage,
  getDepositDisplayLabel,
  getKostWhatsappUrl,
} from "@/utils/kostHelpers";
import { trackLeadEvent } from "@/lib/analytics";
import { useSavedStore } from "@/store/savedStore";
import { useCompareStore } from "@/store/compareStore";
import { useContactStore } from "@/store/contactStore";
import Badge from "@/components/ui/badge";
import Modal from "@/components/ui/Modal";
import MapCanvas from "@/components/map/MapCanvas";
import { POI_CATEGORY_CONFIG } from "@/components/map/poiCategories";
import {
  NEARBY_POI_RADIUS_METERS,
  useNearbyPois,
} from "@/hooks/useNearbyPois";

const ALL_POI_CATEGORIES = POI_CATEGORY_CONFIG.map(({ category }) => category);

function Video360Viewer({
  src,
  poster,
}: {
  src: string;
  poster?: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [interactivePan, setInteractivePan] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragState = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  }>({ active: false, startX: 0, startY: 0, originX: 0, originY: 0 });

  function togglePlay() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      void video.play();
      setIsPlaying(true);
    } else {
      video.pause();
      setIsPlaying(false);
    }
  }

  function handlePointerDown(e: PointerEvent<HTMLDivElement>) {
    if (!interactivePan) return;
    dragState.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      originX: pan.x,
      originY: pan.y,
    };
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e: PointerEvent<HTMLDivElement>) {
    if (!interactivePan || !dragState.current.active) return;
    const dx = e.clientX - dragState.current.startX;
    const dy = e.clientY - dragState.current.startY;
    setPan({
      x: Math.max(-180, Math.min(180, dragState.current.originX + dx * 0.6)),
      y: Math.max(-80, Math.min(80, dragState.current.originY + dy * 0.45)),
    });
  }

  function handlePointerUp() {
    dragState.current.active = false;
    setIsDragging(false);
  }

  return (
    <div className="space-y-3">
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`relative aspect-video overflow-hidden rounded-2xl bg-slate-950 select-none ${
          interactivePan ? "cursor-grab active:cursor-grabbing" : ""
        }`}
      >
        <video
          ref={videoRef}
          src={src}
          poster={poster}
          controls={!interactivePan}
          playsInline
          loop
          preload="metadata"
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          style={
            interactivePan
              ? {
                  transform: `scale(1.28) translate(${pan.x}px, ${pan.y}px)`,
                  transition: isDragging
                    ? "none"
                    : "transform 160ms ease-out",
                }
              : undefined
          }
          className="h-full w-full object-cover"
        />

        <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900/80 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md">
            <Compass size={13} className="text-emerald-300" />
            Video 360° Walkthrough
          </span>
          {interactivePan && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600/90 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
              <Move size={11} />
              Geser untuk lihat sekeliling
            </span>
          )}
        </div>

        {interactivePan && (
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={togglePlay}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-slate-900/85 px-3.5 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-slate-900"
            >
              {isPlaying ? <Pause size={13} /> : <Play size={13} className="fill-white" />}
              {isPlaying ? "Jeda" : "Putar Video"}
            </button>

            <button
              type="button"
              onClick={() => setPan({ x: 0, y: 0 })}
              className="inline-flex min-h-9 items-center gap-1 rounded-full bg-slate-900/85 px-3 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-slate-900"
            >
              <RotateCcw size={13} />
              Reset Sudut
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <span>
          Mode: <strong className="text-slate-900">{interactivePan ? "Panoramatic 360° Drag" : "Pemutar Standar"}</strong>
        </span>
        <button
          type="button"
          onClick={() => {
            setInteractivePan((prev) => !prev);
            setPan({ x: 0, y: 0 });
          }}
          className="glass-pill rounded-full px-3 py-1 font-semibold text-emerald-700"
        >
          {interactivePan ? "Gunakan Kontrol Standar" : "Aktifkan Mode Geser 360°"}
        </button>
      </div>
    </div>
  );
}

export default function KostDetailClient({
  kost,
}: {
  kost: KostListing | null;
}) {
  const router = useRouter();
  const [activeImage, setActiveImage] = useState(0);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [mediaTab, setMediaTab] = useState<"photos" | "video360">("photos");
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const photoCount = kost?.photos.length ?? 0;

  useEffect(() => {
    if (!galleryOpen || photoCount < 2) return;

    function handleGalleryKeys(event: KeyboardEvent) {
      if (event.key === "ArrowLeft") {
        setActiveImage((current) => (current - 1 + photoCount) % photoCount);
      } else if (event.key === "ArrowRight") {
        setActiveImage((current) => (current + 1) % photoCount);
      }
    }

    window.addEventListener("keydown", handleGalleryKeys);
    return () => window.removeEventListener("keydown", handleGalleryKeys);
  }, [galleryOpen, photoCount]);

  const { savedIds, toggleSaved } = useSavedStore();
  const { compareIds, toggleCompare } = useCompareStore();
  const addContact = useContactStore((state) => state.addContact);
  const trackedDetailRef = useRef<string | null>(null);
  const { nearbyPois, poiLoading, poiError, retryPois } = useNearbyPois(
    kost ? kost.coordinates : null,
    NEARBY_POI_RADIUS_METERS,
    kost?.slug
  );

  useEffect(() => {
    if (!kost || trackedDetailRef.current === kost.id) return;
    trackedDetailRef.current = kost.id;
    trackLeadEvent({
      kostId: kost.id,
      eventType: "DETAIL_VIEW",
      sourcePage: "DETAIL_KOST",
    });
  }, [kost]);

  if (!kost) {
    return (
      <main className="flex min-h-[100dvh] flex-col items-center justify-center p-6 text-center">
        <div className="glass-elevated max-w-md rounded-3xl p-8">
          <h1 className="font-heading text-2xl font-bold text-slate-900">
            Kost tidak ditemukan
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Data kost yang kamu cari mungkin belum dipublikasikan atau tidak aktif lagi.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-emerald-600 px-5 text-sm font-bold text-white shadow-md shadow-emerald-600/20 transition-all duration-200 ease-out hover:bg-emerald-700 hover:text-white focus-visible:text-white active:scale-[0.97] active:text-white"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </main>
    );
  }

  const isSaved = savedIds.includes(kost.id);
  const isCompared = compareIds.includes(kost.id);
  const isVerified = kost.verificationTier === "VERIFIED";
  const hasVideo360 = isVerified && Boolean(kost.videoWalkthroughUrl);
  const isFull = kost.availableRooms === 0;
  const stale = kost.updatedAt ? isOlderThan30Days(kost.updatedAt) : false;
  const initialCost = estimateInitialMoveInCost(kost);
  const activeImageIndex = Math.min(activeImage, Math.max(0, kost.photos.length - 1));
  const activePhoto = kost.photos[activeImageIndex];
  const visiblePhotos = kost.photos.slice(0, 4);
  const extraPhotoCount = Math.max(0, kost.photos.length - visiblePhotos.length);
  const walkMinutes = Math.max(1, Math.round(kost.distanceMeters / 75));
  const rideMinutes = Math.max(1, Math.round(kost.distanceMeters / 350));

  function openGallery(index: number) {
    setActiveImage(index);
    setGalleryOpen(true);
  }

  function handleShare() {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleWhatsApp() {
    if (!kost || !kost.ownerWhatsapp) return;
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
      sourcePage: "DETAIL_KOST",
      messagePreview: message,
    });
    window.open(
      getKostWhatsappUrl(kost, message),
      "_blank",
      "noopener,noreferrer"
    );
  }

  return (
    <main className="min-h-[100dvh] pb-32 text-slate-600 lg:pb-16">
      {/* TOP BAR */}
      <header className="sticky top-0 z-40 border-b border-white/60 bg-white/80 backdrop-blur-xl shadow-[0_8px_32px_rgba(15,23,42,0.06)]">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => router.back()}
            className="glass-pill inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-slate-700 hover:text-slate-900"
          >
            <ArrowLeft size={17} />
            Kembali
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => toggleCompare(kost.id)}
              aria-label={
                isCompared
                  ? "Keluarkan dari perbandingan"
                  : "Tambah ke perbandingan"
              }
              aria-pressed={isCompared}
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-all duration-200 ease-out active:scale-[0.97] ${
                isCompared
                  ? "border-emerald-500 bg-emerald-600 text-white shadow-sm shadow-emerald-600/20 hover:bg-emerald-700 hover:text-white focus-visible:text-white active:text-white"
                  : "glass-pill text-slate-700 hover:text-slate-900"
              }`}
            >
              <Scale size={15} />
              <span className="hidden sm:inline">
                {isCompared ? "Dibandingkan" : "Bandingkan"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => toggleSaved(kost.id)}
              aria-label={isSaved ? "Hapus dari tersimpan" : "Simpan kost"}
              aria-pressed={isSaved}
              className="glass-pill flex h-10 w-10 items-center justify-center rounded-xl text-slate-700 hover:text-rose-600"
            >
              <Heart
                size={17}
                fill={isSaved ? "#E11D48" : "none"}
                color={isSaved ? "#E11D48" : "currentColor"}
              />
            </button>

            <button
              type="button"
              onClick={handleShare}
              aria-label="Salin tautan kost"
              className="glass-pill inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-slate-700"
            >
              {copied ? (
                <>
                  <Check size={15} className="text-emerald-700" />
                  <span className="hidden text-emerald-700 sm:inline">Disalin</span>
                </>
              ) : (
                <Share2 size={15} />
              )}
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {/* BREADCRUMB */}
        <nav
          aria-label="Breadcrumb"
          className="mb-5 flex flex-wrap items-center gap-1.5 text-xs text-slate-600 sm:text-sm"
        >
          <Link href="/" className="font-medium hover:text-emerald-700">
            Beranda
          </Link>
          <span>/</span>
          <span>{kost.area}</span>
          <span>/</span>
          <span className="font-semibold text-slate-900">{kost.name}</span>
        </nav>

        {/* HEADER TITLE & BADGES */}
        <section
          className={`glass-card mb-6 rounded-3xl p-5 sm:p-6 ${
            isVerified ? "glass-verified" : ""
          }`}
        >
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="gender">{kost.genderType}</Badge>
            {isVerified ? (
              <Badge variant="verified" className="kk-verified-shimmer">
                <ShieldCheck size={14} />
                KlikKost Verified
              </Badge>
            ) : (
              <Badge variant="regular">Listing Reguler · Info Pemilik</Badge>
            )}
            <Badge variant={isFull ? "danger" : "default"} className="tabular-nums">
              {isFull
                ? "Kamar Penuh"
                : `Tersedia ${kost.availableRooms} kamar`}
            </Badge>
            {kost.pricing.isAllIn && (
              <Badge variant="verified">All-In Termasuk Listrik/Air</Badge>
            )}
            {kost.rating !== undefined && (
              <Badge variant="warning" className="tabular-nums">
                <Star size={13} className="fill-amber-500 text-amber-500" />
                {kost.rating.toFixed(1)}
                {kost.reviewCount ? ` (${kost.reviewCount} ulasan)` : ""}
              </Badge>
            )}
          </div>

          <div className="mt-4 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <h1 className="font-heading text-2xl font-extrabold text-slate-900 sm:text-3xl">
                {kost.name}
              </h1>
              <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-600">
                <MapPin size={16} className="shrink-0 text-emerald-700" />
                {kost.address}
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                  <Ruler size={14} className="text-emerald-700" />
                  Ukuran kamar: {kost.roomSize}
                </span>
                <span>·</span>
                <span className={stale ? "font-semibold text-amber-700" : ""}>
                  {kost.updatedAtLabel}
                </span>
              </div>
            </div>

            <div className="glass-pill rounded-2xl px-5 py-3 md:text-right">
              <p className="text-xs font-medium text-slate-600">
                Harga sewa mulai
              </p>
              <p className="mt-0.5 font-heading text-2xl font-extrabold tabular-nums text-slate-900">
                {formatRupiah(kost.pricing.monthlyRent)}
                <span className="text-sm font-normal text-slate-600">/bln</span>
              </p>
            </div>
          </div>
        </section>

        {/* MEDIA GALLERY + VIDEO 360 TAB/MODAL */}
        <section aria-label="Galeri media kost" className="mb-8 space-y-3">
          {hasVideo360 && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="glass-pill inline-flex rounded-2xl p-1">
                <button
                  type="button"
                  onClick={() => setMediaTab("photos")}
                  className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold transition-all duration-200 ease-out active:scale-[0.97] ${
                    mediaTab === "photos"
                      ? "bg-emerald-600 text-white shadow-sm hover:bg-emerald-700 hover:text-white focus-visible:text-white active:text-white"
                      : "text-slate-700 hover:text-slate-900"
                  }`}
                >
                  <Camera size={14} />
                  Galeri Foto ({kost.photos.length})
                </button>
                <button
                  type="button"
                  onClick={() => setMediaTab("video360")}
                  className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold transition-all duration-200 ease-out active:scale-[0.97] ${
                    mediaTab === "video360"
                      ? "bg-emerald-600 text-white shadow-sm hover:bg-emerald-700 hover:text-white focus-visible:text-white active:text-white"
                      : "text-slate-700 hover:text-slate-900"
                  }`}
                >
                  <Compass size={14} />
                  Video 360° Walkthrough
                </button>
              </div>

              <button
                type="button"
                onClick={() => setVideoModalOpen(true)}
                className="glass-pill inline-flex min-h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-emerald-700"
              >
                <Maximize2 size={14} />
                Buka Layar Penuh 360°
              </button>
            </div>
          )}

          {mediaTab === "video360" && kost.videoWalkthroughUrl ? (
            <div className="glass-card rounded-3xl p-4">
              <Video360Viewer
                src={kost.videoWalkthroughUrl}
                poster={kost.photos[0]?.url}
              />
            </div>
          ) : (
            <div className="grid gap-3 lg:grid-cols-[minmax(0,3fr)_minmax(0,1fr)]">
              <div className="glass-card relative aspect-video overflow-hidden rounded-3xl bg-slate-200/70 lg:aspect-auto lg:h-[420px]">
                {activePhoto ? (
                  <button
                    type="button"
                    onClick={() => openGallery(activeImageIndex)}
                    aria-label="Buka foto kost ukuran besar"
                    className="group relative block h-full w-full"
                  >
                    <Image
                      src={activePhoto.url}
                      alt={activePhoto.caption || kost.name}
                      fill
                      sizes="(max-width: 1024px) 100vw, 75vw"
                      unoptimized
                      className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                    <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-slate-900/75 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md">
                      <Maximize2 size={13} />
                      Perbesar Foto
                    </span>
                  </button>
                ) : (
                  <div className="flex h-full items-center justify-center text-sm text-slate-600">
                    Foto belum tersedia
                  </div>
                )}
              </div>

              <div className="-mx-1 flex gap-2.5 overflow-x-auto px-1 pb-1 lg:mx-0 lg:h-[420px] lg:flex-col lg:justify-start lg:overflow-y-auto lg:p-0">
                {visiblePhotos.map((photo, index) => (
                  <button
                    key={`${photo.url}-${index}`}
                    type="button"
                    onClick={() => setActiveImage(index)}
                    onDoubleClick={() => openGallery(index)}
                    aria-label={`Pilih foto ${index + 1}`}
                    aria-pressed={activeImageIndex === index}
                    className={`relative h-24 w-36 shrink-0 overflow-hidden rounded-2xl border-2 transition-all lg:h-28 lg:w-full lg:flex-none ${
                      activeImageIndex === index
                        ? "border-emerald-600 shadow-md shadow-emerald-600/15"
                        : "border-white/75 opacity-85 hover:opacity-100"
                    }`}
                  >
                    <Image
                      src={photo.url}
                      alt={photo.caption || `Foto ${index + 1}`}
                      fill
                      unoptimized
                      sizes="(max-width: 1024px) 144px, 25vw"
                      className="object-cover"
                    />
                    {extraPhotoCount > 0 && index === visiblePhotos.length - 1 && (
                      <span
                        onClick={(e) => {
                          e.stopPropagation();
                          openGallery(index);
                        }}
                        className="absolute inset-0 flex items-center justify-center bg-slate-950/60 text-sm font-bold text-white backdrop-blur-xs"
                      >
                        +{extraPhotoCount} Foto
                      </span>
                    )}
                    {photo.isUnfilteredStandard && (
                      <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded-full bg-emerald-600/90 px-2 py-0.5 text-[10px] font-semibold text-white">
                        <Camera size={10} />
                        Standar
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* LIGHTBOX MODAL */}
        {galleryOpen && activePhoto && (
          <Modal
            open={galleryOpen}
            onClose={() => setGalleryOpen(false)}
            subtitle={`Foto ${activeImageIndex + 1} dari ${photoCount}`}
            title={kost.name}
            className="max-w-5xl"
          >
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-slate-950 sm:aspect-video">
              <Image
                src={activePhoto.url}
                alt={activePhoto.caption || kost.name}
                fill
                sizes="(max-width: 768px) 100vw, 80vw"
                unoptimized
                className="object-contain"
              />
              {photoCount > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveImage(
                        (current) => (current - 1 + photoCount) % photoCount
                      )
                    }
                    aria-label="Foto sebelumnya"
                    className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-slate-900/75 text-white hover:bg-slate-900"
                  >
                    <ChevronLeft size={22} />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveImage((current) => (current + 1) % photoCount)
                    }
                    aria-label="Foto berikutnya"
                    className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-slate-900/75 text-white hover:bg-slate-900"
                  >
                    <ChevronRight size={22} />
                  </button>
                </>
              )}
            </div>
            {activePhoto.caption && (
              <p className="mt-3 text-center text-sm text-slate-600">
                {activePhoto.caption}
              </p>
            )}
          </Modal>
        )}

        {/* MODAL VIDEO 360 FULLSCREEN */}
        {videoModalOpen && kost.videoWalkthroughUrl && (
          <Modal
            open={videoModalOpen}
            onClose={() => setVideoModalOpen(false)}
            subtitle="Tur Virtual KlikKost Verified"
            title={`Video 360° — ${kost.name}`}
            className="max-w-4xl"
          >
            <Video360Viewer
              src={kost.videoWalkthroughUrl}
              poster={kost.photos[0]?.url}
            />
          </Modal>
        )}

        {/* MAIN CONTENT GRID */}
        <div className="grid items-start gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            {/* 4-PILLAR INSPECTION OR REGULAR CAUTION */}
            {isVerified && kost.inspectionReport ? (
              <section className="glass-card glass-verified rounded-3xl p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200/70 pb-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-500/25 bg-emerald-50/90 text-emerald-700">
                      <ShieldCheck size={22} />
                    </div>
                    <div>
                      <h2 className="font-heading text-lg font-bold text-slate-900 sm:text-xl">
                        Laporan Inspeksi 4 Pilar KlikKost
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-600">
                        Hasil kunjungan fisik langsung tim KlikKost di lokasi
                      </p>
                    </div>
                  </div>
                  {kost.verifiedAt && (
                    <span className="rounded-full border border-emerald-500/30 bg-emerald-50/90 px-3 py-1 text-xs font-semibold text-emerald-700">
                      Inspeksi {formatDateIndonesian(kost.verifiedAt)}
                    </span>
                  )}
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div className="glass-pill rounded-2xl p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-700">
                        <CheckCircle2 size={15} />
                        1. Fisik &amp; Sanitasi
                      </span>
                      <Badge
                        variant={
                          kost.inspectionReport.sanitation.status === "Lolos"
                            ? "verified"
                            : "warning"
                        }
                      >
                        {kost.inspectionReport.sanitation.status}
                      </Badge>
                    </div>
                    <p className="mt-2.5 text-sm font-medium text-slate-900">
                      {kost.inspectionReport.sanitation.summary}
                    </p>
                    <div className="mt-3 space-y-1 text-xs text-slate-600">
                      <p>
                        Kelembapan:{" "}
                        <strong className="text-slate-900">
                          {kost.inspectionReport.sanitation.humidity}
                        </strong>
                      </p>
                      <p>
                        Sirkulasi:{" "}
                        <strong className="text-slate-900">
                          {kost.inspectionReport.sanitation.ventilation}
                        </strong>
                      </p>
                    </div>
                  </div>

                  <div className="glass-pill rounded-2xl p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-700">
                        <Gauge size={15} />
                        2. Uji Utilitas Nyata
                      </span>
                      <span className="rounded-full border border-emerald-500/30 bg-emerald-50/90 px-2.5 py-0.5 text-xs font-bold tabular-nums text-emerald-700">
                        {kost.inspectionReport.utilities.wifiSpeedMbps} Mbps
                      </span>
                    </div>
                    <div className="mt-2.5 space-y-2 text-xs text-slate-600">
                      <p className="flex items-start gap-2">
                        <Wifi size={14} className="mt-0.5 shrink-0 text-emerald-700" />
                        <span>
                          Speedtest WiFi terukur{" "}
                          <strong className="tabular-nums text-slate-900">
                            {kost.inspectionReport.utilities.wifiSpeedMbps} Mbps
                          </strong>
                        </span>
                      </p>
                      <p className="flex items-start gap-2">
                        <Droplets size={14} className="mt-0.5 shrink-0 text-emerald-700" />
                        <span>
                          Air:{" "}
                          <strong className="text-slate-900">
                            {kost.inspectionReport.utilities.waterQuality}
                          </strong>{" "}
                          — {kost.inspectionReport.utilities.waterFlow}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="glass-pill rounded-2xl p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-700">
                        <UserCheck size={15} />
                        3. Legalitas &amp; Pengelola
                      </span>
                      {kost.inspectionReport.hostValidation.antiFraudVerified && (
                        <Badge variant="verified">Anti-Penipuan</Badge>
                      )}
                    </div>
                    <p className="mt-2.5 text-sm font-bold text-slate-900">
                      {kost.inspectionReport.hostValidation.verifiedOwnerName}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      {kost.inspectionReport.hostValidation.legalityNote || (
                        <>
                          Peran terverifikasi:{" "}
                          <strong className="text-slate-900">
                            {kost.inspectionReport.hostValidation.role}
                          </strong>
                          . Identitas dan pengelolaan properti dicek langsung di tempat.
                        </>
                      )}
                    </p>
                  </div>

                  <div className="glass-pill rounded-2xl p-4">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-700">
                      <Camera size={15} />
                      4. Dokumentasi Riil
                    </span>
                    <ul className="mt-2.5 space-y-1.5 text-xs text-slate-900">
                      <li className="flex items-center gap-2">
                        <Check size={14} className="text-emerald-700" />
                        Foto sudut standar (tanpa lensa wide menipu)
                      </li>
                      <li className="flex items-center gap-2">
                        <Check size={14} className="text-emerald-700" />
                        {hasVideo360
                          ? "Video 360° walkthrough tersedia"
                          : "Dokumentasi foto terverifikasi"}
                      </li>
                    </ul>
                  </div>
                </div>
              </section>
            ) : (
              <section
                role="note"
                className="glass-card rounded-3xl border-amber-300/70 bg-amber-50/75 p-5 sm:p-6"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                    <AlertTriangle size={20} />
                  </div>
                  <div>
                    <h2 className="font-heading text-base font-bold text-slate-900 sm:text-lg">
                      Listing Reguler — Informasi Diinput Langsung Oleh Pemilik
                    </h2>
                    <p className="mt-1.5 text-sm leading-6 text-slate-600">
                      Foto, harga, dan spesifikasi pada halaman ini berasal langsung dari pemilik kost (Paket Listing Reguler). KlikKost belum melakukan inspeksi fisik 4 pilar di lokasi.
                    </p>
                    <ul className="mt-3 space-y-1 text-xs font-medium text-amber-900">
                      <li>• Disarankan survei langsung ke lokasi sebelum membayar DP/sewa.</li>
                      <li>• Konfirmasi ulang biaya listrik, air, dan deposit via WhatsApp pemilik.</li>
                    </ul>
                  </div>
                </div>
              </section>
            )}

            {/* DESKRIPSI */}
            {kost.description && (
              <section className="glass-card rounded-3xl p-5 sm:p-6">
                <h2 className="font-heading text-lg font-bold text-slate-900">
                  Tentang Kost
                </h2>
                <p className="mt-3 text-sm leading-7 text-slate-600">
                  {kost.description}
                </p>
              </section>
            )}

            {/* FASILITAS */}
            <section className="glass-card rounded-3xl p-5 sm:p-6">
              <h2 className="font-heading text-lg font-bold text-slate-900">
                Fasilitas Kamar &amp; Bersama
              </h2>

              <div className="mt-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Fasilitas Kamar ({kost.roomSize})
                </h3>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {kost.roomFacilities.map((item) => (
                    <span
                      key={item}
                      className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-slate-900"
                    >
                      {item === "AC" && (
                        <Snowflake size={14} className="text-emerald-700" />
                      )}
                      {item}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-5 border-t border-slate-200/70 pt-5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Fasilitas Bersama
                </h3>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {kost.sharedFacilities.map((item) => (
                    <span
                      key={item}
                      className="glass-pill inline-flex items-center rounded-full px-3.5 py-2 text-xs font-medium text-slate-700"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            </section>

            {/* PERATURAN KOST */}
            <section className="glass-card rounded-3xl p-5 sm:p-6">
              <h2 className="font-heading text-lg font-bold text-slate-900">
                Peraturan &amp; Ketentuan Kost
              </h2>
              <ul className="mt-4 space-y-2.5">
                {kost.rules.map((rule, index) => (
                  <li
                    key={`${rule}-${index}`}
                    className="flex items-start gap-2.5 text-sm text-slate-600"
                  >
                    <Check
                      size={16}
                      className="mt-0.5 shrink-0 text-emerald-700"
                    />
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* RINCIAN BIAYA TRANSPARAN */}
            <section className="glass-card rounded-3xl p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-heading text-lg font-bold text-slate-900">
                  Rincian Biaya Transparan
                </h2>
                {kost.pricing.isAllIn && (
                  <Badge variant="verified">Biaya All-In</Badge>
                )}
              </div>

              <div className="mt-4 divide-y divide-slate-200/70 text-sm">
                <div className="flex items-center justify-between py-3">
                  <span className="text-slate-600">Sewa kamar per bulan</span>
                  <span className="font-semibold tabular-nums text-slate-900">
                    {formatRupiah(kost.pricing.monthlyRent)}
                  </span>
                </div>
                <div className="flex items-center justify-between py-3">
                  <span className="text-slate-600">Listrik</span>
                  <span className="font-medium text-slate-900">
                    {kost.pricing.electricity}
                  </span>
                </div>
                <div className="flex items-center justify-between py-3">
                  <span className="text-slate-600">Air bersih</span>
                  <span className="font-medium text-slate-900">
                    {kost.pricing.water}
                  </span>
                </div>
                <div className="flex items-center justify-between py-3">
                  <span className="text-slate-600">WiFi</span>
                  <span className="font-medium text-slate-900">
                    {kost.pricing.wifi}
                  </span>
                </div>
                <div className="flex items-center justify-between py-3">
                  <span className="text-slate-600">Uang jaminan / Deposit</span>
                  <span className="font-medium tabular-nums text-slate-900">
                    {getDepositDisplayLabel(kost)}
                  </span>
                </div>
              </div>

              <div className="glass-pill mt-4 flex items-center justify-between rounded-2xl p-4">
                <span className="text-sm font-bold text-slate-900">
                  Estimasi bayar awal
                </span>
                <span className="font-heading text-lg font-extrabold tabular-nums text-emerald-700">
                  {initialCost !== null
                    ? formatRupiah(initialCost)
                    : "Konfirmasi pemilik"}
                </span>
              </div>

              {isVerified && !kost.pricing.hasHiddenFees ? (
                <p className="mt-3 text-xs font-medium text-emerald-700">
                  ✓ Rincian biaya telah dikonfirmasi tim KlikKost tanpa pungutan tersembunyi.
                </p>
              ) : (
                <p className="mt-3 text-xs text-amber-700">
                  * Sebagian komponen biaya berasal dari input mandiri pemilik. Pastikan total tagihan via WhatsApp sebelum membayar.
                </p>
              )}
            </section>
          </div>

          {/* STICKY GLASS SIDEBAR */}
          <aside className="space-y-5 lg:sticky lg:top-24">
            {/* STICKY BOOKING / INQUIRY CARD */}
            <section
              className={`glass-elevated rounded-3xl p-5 ${
                isVerified ? "glass-verified" : ""
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Sewa Bulanan
                  </p>
                  <p className="mt-1 font-heading text-2xl font-extrabold tabular-nums text-slate-900">
                    {formatRupiah(kost.pricing.monthlyRent)}
                    <span className="text-sm font-normal text-slate-600">/bln</span>
                  </p>
                </div>
                {kost.pricing.isAllIn && (
                  <Badge variant="verified">All-In</Badge>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between rounded-2xl border border-slate-200/70 bg-white/70 px-3.5 py-2.5 text-xs">
                <span className="font-medium text-slate-600">Ketersediaan kamar</span>
                <span
                  className={`font-bold tabular-nums ${
                    isFull ? "text-rose-600" : "text-emerald-700"
                  }`}
                >
                  {isFull ? "Penuh" : `Tersisa ${kost.availableRooms} kamar`}
                </span>
              </div>

              <div className="mt-4 space-y-2.5">
                <button
                  type="button"
                  onClick={handleWhatsApp}
                  disabled={!kost.ownerWhatsapp}
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white shadow-md shadow-emerald-600/20 transition-all duration-200 ease-out hover:bg-emerald-700 hover:text-white focus-visible:text-white active:scale-[0.97] active:text-white disabled:transform-none disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <MessageCircle size={18} />
                  {kost.ownerWhatsapp
                    ? "Tanya Pemilik via WhatsApp"
                    : "WhatsApp belum tersedia"}
                </button>

                <button
                  type="button"
                  onClick={() => toggleSaved(kost.id)}
                  aria-pressed={isSaved}
                  className="glass-pill inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-slate-900"
                >
                  <Heart
                    size={16}
                    fill={isSaved ? "#E11D48" : "none"}
                    color={isSaved ? "#E11D48" : "currentColor"}
                  />
                  {isSaved ? "Tersimpan di Favorit" : "Simpan Kost"}
                </button>
              </div>

              <p className="mt-3 text-center text-[11px] text-slate-600">
                Pertanyaan otomatis tercatat di menu{" "}
                <Link href="/riwayat" className="font-semibold text-emerald-700 hover:underline">
                  Riwayat
                </Link>{" "}
                untuk pantau jadwal survei.
              </p>
            </section>

            {/* MINI MAP LOCATION CARD */}
            <section className="glass-card rounded-3xl p-5">
              <h2 className="font-heading text-base font-bold text-slate-900">
                Lokasi &amp; Akses UNNES
              </h2>

              <div className="mt-4 space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Kawasan</span>
                  <span className="font-semibold text-slate-900">{kost.area}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Jarak ke Gerbang UNNES</span>
                  <span className="font-bold tabular-nums text-emerald-700">
                    {kost.distanceMeters} m
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div className="glass-pill flex items-center gap-2 rounded-xl px-3 py-2 text-xs">
                    <Footprints size={14} className="shrink-0 text-emerald-700" />
                    <span className="tabular-nums font-semibold text-slate-900">
                      ~{walkMinutes} mnt jalan
                    </span>
                  </div>
                  <div className="glass-pill flex items-center gap-2 rounded-xl px-3 py-2 text-xs">
                    <Bike size={14} className="shrink-0 text-emerald-700" />
                    <span className="tabular-nums font-semibold text-slate-900">
                      ~{rideMinutes} mnt motor
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Fakultas terdekat</span>
                  <span className="font-semibold text-slate-900">
                    {kost.nearestFaculties.join(", ")}
                  </span>
                </div>
              </div>

              <div className="mt-4 h-56 overflow-hidden rounded-2xl border border-white/80 bg-slate-100">
                <MapCanvas
                  kosts={[kost]}
                  selectedId={kost.id}
                  pois={nearbyPois}
                  visiblePoiCategories={ALL_POI_CATEGORIES}
                  poiRadiusMeters={NEARBY_POI_RADIUS_METERS}
                  compact
                  enableClustering={false}
                />
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-2 text-xs text-slate-600">
                <span>
                  {poiLoading
                    ? "Memuat tempat sekitar..."
                    : poiError
                    ? nearbyPois.some((poi) => poi.isApproximate)
                      ? "Data asli gagal dimuat; lokasi contoh ditampilkan."
                      : "Tempat sekitar belum tersedia."
                    : `${nearbyPois.length} tempat sekitar dalam ${NEARBY_POI_RADIUS_METERS} m`}
                </span>
                {poiError && (
                  <button
                    type="button"
                    onClick={retryPois}
                    className="font-semibold text-emerald-700 hover:underline"
                  >
                    Coba lagi
                  </button>
                )}
              </div>

              <div className="mt-4 grid gap-2">
                <Link
                  href={`/rute/${kost.id}`}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white shadow-sm shadow-emerald-600/20 transition-all duration-200 ease-out hover:bg-emerald-700 hover:text-white focus-visible:text-white active:scale-[0.97] active:text-white"
                >
                  <MapPin size={16} />
                  Lihat Rute ke UNNES
                </Link>
                <Link
                  href={`/peta?kost=${kost.slug}`}
                  className="glass-pill kk-tactile inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-slate-900"
                >
                  Buka di Peta Lengkap
                </Link>
              </div>
            </section>
          </aside>
        </div>
      </div>

      {/* MOBILE STICKY BOTTOM CTA */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/75 bg-white/85 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-2xl lg:hidden">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-heading text-base font-extrabold tabular-nums text-slate-900">
              {formatRupiah(kost.pricing.monthlyRent)}
              <span className="text-xs font-normal text-slate-600">/bln</span>
            </p>
            <p className="truncate text-[11px] text-slate-600">
              {isFull ? "Kamar penuh" : `Sisa ${kost.availableRooms} kamar`}
            </p>
          </div>
          <button
            type="button"
            onClick={handleWhatsApp}
            disabled={!kost.ownerWhatsapp}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white shadow-md shadow-emerald-600/20 transition-all duration-200 ease-out hover:bg-emerald-700 hover:text-white focus-visible:text-white active:scale-[0.97] active:text-white disabled:transform-none disabled:opacity-50"
          >
            <MessageCircle size={16} />
            Tanya via WA
          </button>
        </div>
      </div>
    </main>
  );
}
