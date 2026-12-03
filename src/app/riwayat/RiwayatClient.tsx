"use client";

import { useMemo, useState, useSyncExternalStore, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AlertCircle,
  ArrowUpRight,
  Clock3,
  MessageCircle,
  Search,
  Send,
  ShieldCheck,
} from "lucide-react";
import Header from "@/components/layout/header";
import Button from "@/components/ui/button";
import { trackLeadEvent } from "@/lib/analytics";
import type { ContactStatus, KostListing } from "@/types";
import { useContactStore } from "@/store/contactStore";
import { useContactsHydrated } from "@/store/usePersistedHydration";
import { formatRupiah } from "@/utils/formatRupiah";
import {
  getDefaultKostInquiryMessage,
  getKostWhatsappUrl,
} from "@/utils/kostHelpers";

const subscribeToLocation = (onChange: () => void) => {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
};
const getRequestedKostId = () =>
  new URLSearchParams(window.location.search).get("kostId") ?? "";

const statusLabels: Record<ContactStatus, string> = {
  DRAFT: "Belum dikirim",
  WA_SENT: "Pertanyaan dikirim",
  AVAILABLE: "Kost tersedia",
  UNAVAILABLE: "Kost tidak tersedia",
  VISIT_REQUESTED: "Meminta jadwal kunjungan",
  VISIT_CONFIRMED: "Kunjungan terjadwal",
  VISITED: "Sudah dikunjungi",
  NOT_SUITABLE: "Tidak sesuai",
  PROCEED_RENT: "Lanjut proses sewa",
};

const quickMessages = [
  "Apakah kamar masih kosong bulan depan?",
  "Boleh survei lokasi langsung?",
  "Total biaya sewa + listrik + air berapa ya?",
];

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function RiwayatClient({
  kostData,
}: {
  kostData: KostListing[];
}) {
  const contacts = useContactStore((state) => state.contacts);
  const addContact = useContactStore((state) => state.addContact);
  const requestedKostId = useSyncExternalStore(
    subscribeToLocation,
    getRequestedKostId,
    () => ""
  );
  const [selectedKostOverride, setSelectedKostOverride] = useState<
    string | null
  >(null);
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState("");
  const hydrated = useContactsHydrated();
  const selectedKostId = selectedKostOverride ?? requestedKostId;

  const selectedKost = useMemo(
    () => kostData.find((kost) => kost.id === selectedKostId),
    [kostData, selectedKostId]
  );

  const automaticMessage = selectedKost
    ? getDefaultKostInquiryMessage(selectedKost)
    : "";
  const previewMessage = message.trim() || automaticMessage;
  const isReadyToSend = Boolean(selectedKost && selectedKost.ownerWhatsapp);

  const sortedContacts = useMemo(
    () =>
      [...contacts].sort(
        (a, b) => new Date(b.waktu).getTime() - new Date(a.waktu).getTime()
      ),
    [contacts]
  );

  function startInquiry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedKost) return;
    if (!selectedKost.ownerWhatsapp) {
      setNotice(
        "Nomor pemilik kost ini belum tersedia. Silakan pilih kost lain."
      );
      return;
    }

    const text = previewMessage;
    addContact({
      kostId: selectedKost.id,
      status: "WA_SENT",
      pesan: text,
      waktu: new Date().toISOString(),
    });
    trackLeadEvent({
      kostId: selectedKost.id,
      eventType: "WHATSAPP_CLICK",
      sourcePage: "RIWAYAT",
      messagePreview: text,
    });

    window.open(
      getKostWhatsappUrl(selectedKost, text),
      "_blank",
      "noopener,noreferrer"
    );
    setNotice("Pertanyaan dicatat. Percakapan WhatsApp dibuka di tab baru.");
    setMessage("");
  }

  return (
    <main className="min-h-[100dvh] pb-32 md:pb-14">
      <Header />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-8">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
            Kontak Langsung Pemilik
          </p>
          <h1 className="mt-1 font-heading text-3xl font-bold text-slate-900">
            Riwayat &amp; Pertanyaan
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            Siapkan pesan ke pemilik kost via WhatsApp dan pantau kembali
            pertanyaan yang pernah kamu kirim dari perangkat ini.
          </p>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-2">
          {/* FORM KONTAK */}
          <section className="glass-card rounded-2xl p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-500/25 bg-emerald-50/90 text-emerald-700">
                <MessageCircle size={20} />
              </span>
              <div>
                <h2 className="font-heading text-lg font-bold text-slate-900">
                  Hubungi Pemilik via WhatsApp
                </h2>
                <p className="text-xs text-slate-600">
                  Pilih kost tujuan lalu kirim template atau pesanmu sendiri
                </p>
              </div>
            </div>

            <form onSubmit={startInquiry} className="space-y-5">
              <div>
                <label
                  htmlFor="kost-selection"
                  className="mb-2 block text-sm font-semibold text-slate-900"
                >
                  Pilih kost
                </label>
                <select
                  id="kost-selection"
                  required
                  value={selectedKostId}
                  onChange={(event) => {
                    setSelectedKostOverride(event.target.value);
                    setNotice("");
                  }}
                  className="glass-input min-h-12 w-full rounded-xl px-3 text-sm text-slate-900 outline-none"
                >
                  <option value="">Pilih kost yang ingin ditanyakan</option>
                  {kostData.map((kost) => (
                    <option key={kost.id} value={kost.id}>
                      {kost.name} ({kost.verificationTier === "VERIFIED" ? "Verified" : "Reguler"}) —{" "}
                      {formatRupiah(kost.pricing.monthlyRent)}/bln
                    </option>
                  ))}
                </select>

                {selectedKost && (
                  <div className="glass-pill mt-3 flex items-center gap-3 rounded-xl p-3">
                    {selectedKost.photos[0] ? (
                      <Image
                        src={selectedKost.photos[0].url}
                        alt={selectedKost.name}
                        width={64}
                        height={56}
                        unoptimized
                        className="h-14 w-16 shrink-0 rounded-xl object-cover"
                      />
                    ) : (
                      <div className="h-14 w-16 shrink-0 rounded-xl bg-slate-200/80" />
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate font-heading text-sm font-bold text-slate-900">
                          {selectedKost.name}
                        </p>
                        {selectedKost.verificationTier === "VERIFIED" && (
                          <ShieldCheck size={14} className="shrink-0 text-emerald-700" />
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-xs tabular-nums text-slate-600">
                        {selectedKost.area} · {formatRupiah(selectedKost.pricing.monthlyRent)}/bln
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <span className="mb-2 block text-sm font-semibold text-slate-900">
                  Pertanyaan cepat
                </span>
                <div className="flex flex-wrap gap-2">
                  {quickMessages.map((quickMessage) => {
                    const isActive = message === quickMessage;
                    return (
                      <button
                        key={quickMessage}
                        type="button"
                        onClick={() => setMessage(quickMessage)}
                        className={`min-h-10 rounded-full border px-3.5 text-xs font-medium transition-all duration-200 ease-out active:scale-[0.97] ${
                          isActive
                            ? "border-emerald-600 bg-emerald-600 text-white shadow-sm shadow-emerald-600/20 hover:bg-emerald-700 hover:text-white focus-visible:text-white active:text-white"
                            : "glass-pill text-slate-700 hover:border-emerald-500/40 hover:text-emerald-800"
                        }`}
                      >
                        {quickMessage}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="inquiry-message"
                  className="mb-2 block text-sm font-semibold text-slate-900"
                >
                  Pesan
                </label>
                <textarea
                  id="inquiry-message"
                  rows={4}
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder="Tulis pertanyaanmu atau pilih salah satu template di atas."
                  className="glass-input w-full resize-y rounded-xl p-3 text-sm leading-6 text-slate-900 outline-none placeholder:text-slate-500"
                />
              </div>

              {selectedKost && (
                <div className="rounded-xl border border-emerald-500/25 bg-emerald-50/75 p-4 backdrop-blur-md">
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                    Pratinjau pesan WhatsApp
                  </p>
                  <p className="mt-1.5 text-sm leading-6 text-slate-900">
                    {previewMessage}
                  </p>
                </div>
              )}

              {selectedKost && !selectedKost.ownerWhatsapp && (
                <p
                  role="status"
                  className="flex items-start gap-2 rounded-xl border border-amber-300/70 bg-amber-50/90 p-3 text-sm text-amber-900"
                >
                  <AlertCircle size={17} className="mt-0.5 shrink-0 text-amber-600" />
                  Nomor pemilik belum tersedia. Silakan pilih kost lain.
                </p>
              )}

              <Button
                type="submit"
                variant="whatsapp"
                disabled={!isReadyToSend}
                className="w-full"
              >
                <Send size={16} />
                {!selectedKost
                  ? "Pilih kost untuk mengirim via WhatsApp"
                  : !selectedKost.ownerWhatsapp
                  ? "WhatsApp belum tersedia"
                  : "Kirim via WhatsApp"}
              </Button>

              {notice && (
                <p
                  role="status"
                  className="rounded-xl border border-emerald-500/25 bg-emerald-50/85 px-3.5 py-2.5 text-sm font-medium text-emerald-800"
                >
                  {notice}
                </p>
              )}
            </form>
          </section>

          {/* TIMELINE RIWAYAT */}
          <section className="glass-card rounded-2xl p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200/80 bg-white/80 text-slate-900">
                <Clock3 size={20} />
              </span>
              <div>
                <h2 className="font-heading text-lg font-bold text-slate-900">
                  Aktivitas &amp; Riwayat Pertanyaan
                </h2>
                <p className="mt-0.5 text-xs tabular-nums text-slate-600">
                  {contacts.length} aktivitas tersimpan di perangkat ini
                </p>
              </div>
            </div>

            {!hydrated ? (
              <div className="space-y-4" aria-label="Memuat riwayat">
                {[0, 1, 2].map((item) => (
                  <div
                    key={item}
                    className="flex gap-3 border-l border-slate-200/80 pb-5 pl-5"
                  >
                    <div className="kk-skeleton h-10 w-10 rounded-xl" />
                    <div className="flex-1 space-y-2.5">
                      <div className="kk-skeleton h-4 w-1/2 rounded" />
                      <div className="kk-skeleton h-3 w-full rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : sortedContacts.length > 0 ? (
              <div className="space-y-0">
                {sortedContacts.map((contact) => {
                  const kost = kostData.find((item) => item.id === contact.kostId);
                  if (!kost) return null;

                  return (
                    <article
                      key={contact.id}
                      className="relative border-l border-slate-200/80 pb-6 pl-5 last:pb-0"
                    >
                      <span className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-600 shadow-xs" />
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-heading font-bold text-slate-900">
                            {kost.name}
                          </h3>
                          <p className="mt-0.5 text-xs text-slate-600">
                            {formatDate(contact.waktu)}
                          </p>
                        </div>
                        <span className="rounded-full border border-emerald-500/25 bg-emerald-50/90 px-3 py-1 text-xs font-semibold text-emerald-700">
                          {statusLabels[contact.status]}
                        </span>
                      </div>
                      <p className="mt-2.5 line-clamp-2 text-sm leading-6 text-slate-600">
                        {contact.pesan}
                      </p>
                      {contact.adminNote && (
                        <p className="mt-2 rounded-xl border border-slate-200/70 bg-white/75 px-3 py-2 text-xs text-slate-900">
                          Catatan: {contact.adminNote}
                        </p>
                      )}
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Link
                          href={`/kost/${kost.slug}`}
                          className="glass-pill kk-tactile inline-flex min-h-11 items-center gap-1 rounded-xl px-3.5 text-xs font-semibold text-slate-900"
                        >
                          Detail <ArrowUpRight size={14} />
                        </Link>
                        {kost.ownerWhatsapp && (
                          <a
                            href={getKostWhatsappUrl(kost, contact.pesan)}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() =>
                              trackLeadEvent({
                                kostId: kost.id,
                                eventType: "WHATSAPP_CLICK",
                                sourcePage: "RIWAYAT",
                                messagePreview: contact.pesan,
                              })
                            }
                            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-xs font-medium text-white shadow-md shadow-emerald-600/20 transition-all duration-200 ease-out hover:bg-emerald-700 hover:text-white focus-visible:text-white active:scale-[0.97] active:text-white"
                          >
                            <MessageCircle size={14} />
                            Chat Lagi
                          </a>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-white/70 bg-white/60 px-5 py-12 text-center backdrop-blur-md">
                <Search size={28} className="mx-auto text-slate-500" />
                <p className="mt-3 font-heading font-bold text-slate-900">
                  Belum ada riwayat pertanyaan
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  Setiap tombol Chat WA yang kamu klik akan tercatat rapi di sini.
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
