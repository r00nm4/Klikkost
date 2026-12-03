"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AlertTriangle,
  MessageCircle,
  Scale,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import type { KostListing } from "@/types";
import { formatRupiah } from "@/utils/formatRupiah";
import { trackLeadEvent } from "@/lib/analytics";
import {
  getDefaultKostInquiryMessage,
  getDepositDisplayLabel,
  getKostWhatsappUrl,
} from "@/utils/kostHelpers";
import { MAX_COMPARE_ITEMS, useCompareStore } from "@/store/compareStore";
import { useContactStore } from "@/store/contactStore";
import Modal from "@/components/ui/Modal";

export function ComparisonMatrix({
  items,
  onRemove,
  sourcePage = "BERANDA",
}: {
  items: KostListing[];
  onRemove?: (id: string) => void;
  sourcePage?: string;
}) {
  const addContact = useContactStore((state) => state.addContact);
  if (items.length === 0) return null;

  return (
    <div className="glass-card overflow-x-auto rounded-2xl">
      <table className="w-full min-w-[640px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200/70 bg-white/50">
            <th className="w-44 p-4 text-xs font-bold uppercase tracking-wider text-slate-600">
              Kriteria
            </th>
            {items.map((kost) => (
              <th key={kost.id} className="min-w-[200px] p-4 align-top">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    {kost.photos[0] && (
                      <div className="relative mb-2.5 h-24 w-full overflow-hidden rounded-xl bg-slate-200/60">
                        <Image
                          src={kost.photos[0].url}
                          alt={kost.name}
                          fill
                          unoptimized
                          className="object-cover"
                        />
                      </div>
                    )}
                    <Link
                      href={`/kost/${kost.slug}`}
                      className="block font-heading text-sm font-bold text-slate-900 hover:text-emerald-700"
                    >
                      {kost.name}
                    </Link>
                    <p className="mt-0.5 text-xs font-normal text-slate-600">
                      {kost.genderType} · {kost.area}
                    </p>
                  </div>
                  {onRemove && (
                    <button
                      type="button"
                      onClick={() => onRemove(kost.id)}
                      aria-label={`Hapus ${kost.name} dari perbandingan`}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-200/70 hover:text-slate-900"
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200/70 text-xs sm:text-sm">
          <tr>
            <td className="p-4 font-semibold text-slate-900">Status Verifikasi</td>
            {items.map((kost) => (
              <td key={kost.id} className="p-4">
                {kost.verificationTier === "VERIFIED" ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-50/90 px-2.5 py-1 text-xs font-bold text-emerald-700">
                    <ShieldCheck size={13} /> KlikKost Verified
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/70 bg-amber-50/90 px-2.5 py-1 text-xs font-semibold text-amber-800">
                    <AlertTriangle size={13} /> Listing Reguler
                  </span>
                )}
              </td>
            ))}
          </tr>

          <tr>
            <td className="p-4 font-semibold text-slate-900">Harga / Bulan</td>
            {items.map((kost) => (
              <td
                key={kost.id}
                className="p-4 font-heading font-bold tabular-nums text-slate-900"
              >
                {formatRupiah(kost.pricing.monthlyRent)}
                <span className="block text-xs font-normal text-slate-600">
                  {kost.pricing.isAllIn ? "All-In" : "Belum All-In"}
                </span>
              </td>
            ))}
          </tr>

          <tr>
            <td className="p-4 font-semibold text-slate-900">
              Listrik / Air / WiFi
            </td>
            {items.map((kost) => (
              <td key={kost.id} className="p-4 text-xs text-slate-600">
                <p>Listrik: {kost.pricing.electricity}</p>
                <p className="mt-1">Air: {kost.pricing.water}</p>
                <p className="mt-1">WiFi: {kost.pricing.wifi}</p>
              </td>
            ))}
          </tr>

          <tr>
            <td className="p-4 font-semibold text-slate-900">Deposit</td>
            {items.map((kost) => (
              <td key={kost.id} className="p-4 tabular-nums text-slate-600">
                {getDepositDisplayLabel(kost)}
              </td>
            ))}
          </tr>

          <tr>
            <td className="p-4 font-semibold text-slate-900">
              Jarak &amp; Fakultas
            </td>
            {items.map((kost) => (
              <td key={kost.id} className="p-4 text-slate-600">
                <p className="font-semibold tabular-nums text-slate-900">
                  {kost.distanceMeters} m dari UNNES
                </p>
                <p className="mt-0.5 text-xs text-slate-600">
                  Dekat {kost.nearestFaculties.join(", ")}
                </p>
              </td>
            ))}
          </tr>

          <tr>
            <td className="p-4 font-semibold text-slate-900">
              Kamar &amp; Ketersediaan
            </td>
            {items.map((kost) => (
              <td key={kost.id} className="p-4 tabular-nums text-slate-600">
                <p>{kost.roomSize}</p>
                <p
                  className={`mt-0.5 text-xs font-semibold ${
                    kost.availableRooms > 0 ? "text-emerald-700" : "text-rose-600"
                  }`}
                >
                  {kost.availableRooms > 0
                    ? `Tersedia ${kost.availableRooms} kamar`
                    : "Penuh"}
                </p>
              </td>
            ))}
          </tr>

          <tr>
            <td className="p-4 font-semibold text-slate-900">
              Hasil Uji 4 Pilar
            </td>
            {items.map((kost) => (
              <td key={kost.id} className="p-4 text-xs">
                {kost.verificationTier === "VERIFIED" && kost.inspectionReport ? (
                  <div className="space-y-1 text-slate-900">
                    <p>
                      Sanitasi:{" "}
                      <strong>{kost.inspectionReport.sanitation.status}</strong>
                    </p>
                    <p className="tabular-nums">
                      WiFi:{" "}
                      <strong>
                        {kost.inspectionReport.utilities.wifiSpeedMbps} Mbps
                      </strong>
                    </p>
                    <p>Air: {kost.inspectionReport.utilities.waterQuality}</p>
                    <p>
                      Pengelola:{" "}
                      {kost.inspectionReport.hostValidation.verifiedOwnerName}
                    </p>
                  </div>
                ) : (
                  <span className="text-amber-700">
                    Belum diinspeksi fisik oleh tim KlikKost
                  </span>
                )}
              </td>
            ))}
          </tr>

          <tr>
            <td className="p-4 font-semibold text-slate-900">Fasilitas Utama</td>
            {items.map((kost) => (
              <td key={kost.id} className="p-4 text-xs text-slate-600">
                {[...kost.roomFacilities, ...kost.sharedFacilities]
                  .slice(0, 6)
                  .join(", ")}
              </td>
            ))}
          </tr>

          <tr>
            <td className="p-4 font-semibold text-slate-900">Aksi</td>
            {items.map((kost) => (
              <td key={kost.id} className="p-4">
                <a
                  href={getKostWhatsappUrl(kost)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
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
                  }}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-medium text-white shadow-md shadow-emerald-600/20 transition-all duration-200 ease-out hover:bg-emerald-700 hover:text-white focus-visible:text-white active:scale-[0.97] active:text-white"
                >
                  <MessageCircle size={14} />
                  Chat WA Pemilik
                </a>
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export function CompareBar({
  kostData,
  sourcePage = "BERANDA",
}: {
  kostData: KostListing[];
  sourcePage?: string;
}) {
  const { compareIds, removeCompare, clearCompare } = useCompareStore();
  const [modalOpen, setModalOpen] = useState(false);

  const selectedItems = kostData.filter((k) => compareIds.includes(k.id));
  if (selectedItems.length === 0) return null;

  return (
    <>
      <div className="glass-elevated fixed inset-x-3 bottom-[76px] z-40 mx-auto max-w-4xl rounded-2xl p-3 md:bottom-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-2.5 overflow-x-auto">
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-50/90 px-2.5 py-1.5 text-xs font-bold tabular-nums text-emerald-700">
              <Scale size={14} />
              {selectedItems.length}/{MAX_COMPARE_ITEMS}
            </span>
            {selectedItems.map((item) => (
              <span
                key={item.id}
                className="glass-pill inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium text-slate-900"
              >
                <span className="max-w-28 truncate">{item.name}</span>
                <button
                  type="button"
                  onClick={() => removeCompare(item.id)}
                  aria-label={`Hapus ${item.name}`}
                  className="text-slate-500 hover:text-slate-900"
                >
                  <X size={13} />
                </button>
              </span>
            ))}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={clearCompare}
              aria-label="Kosongkan perbandingan"
              className="glass-pill flex h-11 w-11 items-center justify-center rounded-xl text-slate-600 hover:text-rose-600"
            >
              <Trash2 size={16} />
            </button>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              disabled={selectedItems.length < 2}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-medium text-white shadow-md shadow-emerald-600/20 transition-all duration-200 ease-out hover:bg-emerald-700 hover:text-white focus-visible:text-white active:scale-[0.97] active:text-white disabled:transform-none disabled:cursor-not-allowed disabled:bg-slate-200/80 disabled:text-slate-400 disabled:shadow-none"
            >
              {selectedItems.length < 2
                ? "Pilih 1 lagi"
                : `Bandingkan (${selectedItems.length})`}
            </button>
          </div>
        </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        subtitle="Perbandingan Side-by-Side"
        title={`Bandingkan ${selectedItems.length} Kost`}
        className="max-w-5xl"
      >
        <ComparisonMatrix
          items={selectedItems}
          onRemove={removeCompare}
          sourcePage={sourcePage}
        />
      </Modal>
    </>
  );
}
