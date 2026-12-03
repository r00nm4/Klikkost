"use client";

import { Check, MessageCircle, ShieldCheck, Store } from "lucide-react";
import Modal from "@/components/ui/Modal";
import BrandLogo from "@/components/ui/BrandLogo";
import { getAdminPartnershipWaUrl } from "@/utils/kostHelpers";

export function PartnershipModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      subtitle="Kemitraan Pemilik Kost UNNES"
      title="Pilihan Publikasi Kost di KlikKost"
    >
      <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-white/75 bg-white/60 px-4 py-3 backdrop-blur-md">
        <BrandLogo size="sm" showTagline href={null} />
        <span className="rounded-full border border-emerald-500/30 bg-emerald-50/90 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
          Tanpa Komisi Transaksi
        </span>
      </div>

      <p className="text-sm leading-6 text-slate-600">
        KlikKost menawarkan dua layanan publikasi berbayar yang transparan bagi pemilik dan pengelola kost di sekitar UNNES. Calon penghuni langsung menghubungi WhatsApp Anda.
      </p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="glass-card flex flex-col rounded-2xl p-5">
          <div className="flex items-center gap-2 text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200/80 bg-white/80 text-slate-700">
              <Store size={16} />
            </span>
            <h3 className="font-heading text-base font-bold">Listing Reguler</h3>
          </div>
          <p className="mt-2 text-xs font-semibold text-slate-600">
            Jasa Listing Fee · Publikasi Katalog
          </p>
          <ul className="mt-4 space-y-2.5 text-xs leading-5 text-slate-600">
            <li className="flex items-start gap-2">
              <Check size={14} className="mt-0.5 shrink-0 text-emerald-700" />
              <span>Tampil di katalog &amp; peta area UNNES</span>
            </li>
            <li className="flex items-start gap-2">
              <Check size={14} className="mt-0.5 shrink-0 text-emerald-700" />
              <span>Info harga, foto dari pemilik, fasilitas, aturan &amp; kontak WA</span>
            </li>
            <li className="flex items-start gap-2">
              <Check size={14} className="mt-0.5 shrink-0 text-slate-400" />
              <span>Tanpa badge Verified &amp; tanpa laporan inspeksi 4 pilar</span>
            </li>
          </ul>
          <a
            href={getAdminPartnershipWaUrl("REGULER")}
            target="_blank"
            rel="noopener noreferrer"
            className="glass-pill mt-auto inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 pt-0 text-xs font-bold text-slate-900 hover:border-slate-300"
            style={{ marginTop: "1.25rem" }}
          >
            <MessageCircle size={15} />
            Tanya Listing Reguler
          </a>
        </div>

        <div className="glass-card glass-verified flex flex-col rounded-2xl bg-emerald-50/55 p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-emerald-800">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white shadow-xs">
                <ShieldCheck size={16} />
              </span>
              <h3 className="font-heading text-base font-bold text-slate-900">
                KlikKost Verified
              </h3>
            </div>
            <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold text-white shadow-xs">
              Prioritas Atas
            </span>
          </div>
          <p className="mt-2 text-xs font-semibold text-emerald-700">
            Jasa Visit Verification 1x oleh Tim KlikKost
          </p>
          <ul className="mt-4 space-y-2.5 text-xs leading-5 text-slate-900">
            <li className="flex items-start gap-2">
              <Check size={14} className="mt-0.5 shrink-0 text-emerald-700" />
              <span>Badge resmi KlikKost Verified &amp; prioritas di urutan atas katalog</span>
            </li>
            <li className="flex items-start gap-2">
              <Check size={14} className="mt-0.5 shrink-0 text-emerald-700" />
              <span>Laporan Inspeksi 4 Pilar (Sanitasi, Speedtest WiFi &amp; Air, Legalitas, Dokumentasi)</span>
            </li>
            <li className="flex items-start gap-2">
              <Check size={14} className="mt-0.5 shrink-0 text-emerald-700" />
              <span>Foto sudut standar + Video Walkthrough 30 detik</span>
            </li>
          </ul>
          <a
            href={getAdminPartnershipWaUrl("VERIFIED")}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-medium text-white shadow-md shadow-emerald-600/20 transition-all duration-200 ease-out hover:bg-emerald-700 hover:text-white focus-visible:text-white active:scale-[0.97] active:text-white"
          >
            <MessageCircle size={15} />
            Daftar KlikKost Verified
          </a>
        </div>
      </div>
    </Modal>
  );
}

export function PartnershipBanner({
  variant = "full",
}: {
  variant?: "full" | "compact";
}) {
  if (variant === "compact") {
    return (
      <section className="glass-card rounded-2xl p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-500/25 bg-emerald-50/90 text-emerald-700">
            <ShieldCheck size={20} />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-heading text-base font-bold text-slate-900">
              Pemilik Kost Dekat UNNES?
            </h3>
            <p className="mt-1 text-xs leading-5 text-slate-600">
              Tingkatkan keterisian kamar lewat paket{" "}
              <strong className="font-semibold text-slate-900">Listing Reguler</strong>{" "}
              atau{" "}
              <strong className="font-semibold text-emerald-700">KlikKost Verified</strong>{" "}
              (kunjungan verifikasi 1x). Konsultasi paket &amp; biaya via Admin.
            </p>
            <a
              href={getAdminPartnershipWaUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-medium text-white shadow-md shadow-emerald-600/20 transition-all duration-200 ease-out hover:bg-emerald-700 hover:text-white focus-visible:text-white active:scale-[0.97] active:text-white"
            >
              <MessageCircle size={15} />
              Hubungi Admin Kemitraan
            </a>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="glass-card rounded-2xl p-6 sm:p-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-50/90 px-3 py-1 text-xs font-semibold text-emerald-700">
            <ShieldCheck size={14} />
            Kemitraan Pemilik &amp; Pengelola Kost UNNES
          </span>
          <h2 className="mt-3 font-heading text-xl font-bold text-slate-900 sm:text-2xl">
            Kelola kost sekitar UNNES? Publikasikan di KlikKost
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Pilih layanan publikasi berbayar sesuai kebutuhan:{" "}
            <strong className="font-semibold text-slate-900">Listing Reguler (Jasa Listing Fee)</strong>{" "}
            untuk tampil terstruktur di katalog, atau{" "}
            <strong className="font-semibold text-emerald-700">KlikKost Verified (Jasa Visit Verification 1x)</strong>{" "}
            untuk mendapat badge Verified, posisi prioritas atas, dan laporan inspeksi 4 pilar.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row lg:shrink-0">
          <a
            href={getAdminPartnershipWaUrl("REGULER")}
            target="_blank"
            rel="noopener noreferrer"
            className="glass-pill inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-slate-900"
          >
            Info Listing Reguler
          </a>
          <a
            href={getAdminPartnershipWaUrl("VERIFIED")}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-medium text-white shadow-md shadow-emerald-600/20 transition-all duration-200 ease-out hover:bg-emerald-700 hover:text-white focus-visible:text-white active:scale-[0.97] active:text-white"
          >
            <MessageCircle size={17} />
            Daftar via WhatsApp Admin
          </a>
        </div>
      </div>
    </section>
  );
}
