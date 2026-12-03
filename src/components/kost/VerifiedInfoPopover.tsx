"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  Camera,
  Droplets,
  Info,
  ShieldCheck,
  Store,
  UserCheck,
  X,
} from "lucide-react";

const pillars = [
  {
    icon: ShieldCheck,
    title: "Sanitasi & Ventilasi",
    detail: "Cek kebersihan kamar, KM, kelembapan & bukaan udara.",
  },
  {
    icon: Droplets,
    title: "Speedtest WiFi & Air",
    detail: "Uji kecepatan internet Mbps & kelancaran aliran air.",
  },
  {
    icon: UserCheck,
    title: "Validasi Pengelola",
    detail: "Identitas pemilik/penjaga resmi terverifikasi anti-fraud.",
  },
  {
    icon: Camera,
    title: "Dokumentasi Jujur",
    detail: "Foto sudut normal tanpa wide-angle & video walkthrough 30d.",
  },
];

export default function VerifiedInfoPopover() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div
      ref={containerRef}
      className="relative inline-flex"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-50/90 px-3 py-1 text-xs font-semibold text-emerald-800 backdrop-blur-md transition-all duration-200 ease-out hover:border-emerald-500/60 hover:bg-emerald-100/90 active:scale-[0.97]"
      >
        <ShieldCheck size={14} className="text-emerald-700" />
        <span>Apa itu 4 Pilar Verified?</span>
        <Info size={13} className="text-emerald-700/80" />
      </button>

      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label="Rincian 4 Pilar KlikKost Verified"
          className="glass-elevated kk-animate-fade-in-up absolute left-0 top-full z-30 mt-2 w-[min(22rem,calc(100vw-2rem))] rounded-2xl p-4 text-left sm:w-96"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
                <ShieldCheck size={14} />
                KlikKost Verified
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                Prioritas urutan atas · Lulus inspeksi fisik langsung oleh tim:
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Tutup rincian verifikasi"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/60 hover:text-slate-900 lg:hidden"
            >
              <X size={14} />
            </button>
          </div>

          <ul className="mt-3 space-y-2">
            {pillars.map(({ icon: Icon, title, detail }) => (
              <li
                key={title}
                className="flex items-start gap-2.5 rounded-xl border border-emerald-500/15 bg-emerald-50/55 px-2.5 py-2"
              >
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-600/10 text-emerald-700">
                  <Icon size={13} />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900">{title}</p>
                  <p className="text-[11px] leading-4 text-slate-600">
                    {detail}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-3 flex items-start gap-2 rounded-xl border border-slate-200/70 bg-white/70 px-2.5 py-2 text-[11px] leading-4 text-slate-600">
            <Store size={13} className="mt-0.5 shrink-0 text-slate-600" />
            <span>
              <strong className="font-semibold text-slate-900">
                Listing Reguler
              </strong>{" "}
              diinput langsung pemilik tanpa inspeksi fisik tim KlikKost.
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
