"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  LayoutDashboard,
  LogIn,
  LogOut,
  Plus,
  UserPlus,
  UserRound,
} from "lucide-react";
import BrandLogo from "@/components/ui/BrandLogo";
import { useSavedStore } from "@/store/savedStore";
import { useContactStore } from "@/store/contactStore";
import { PartnershipModal } from "@/components/kost/PartnershipSection";

const navigation = [
  { href: "/", label: "Beranda" },
  { href: "/peta", label: "Peta" },
  { href: "/tersimpan", label: "Tersimpan" },
  { href: "/riwayat", label: "Riwayat" },
];

type SessionUser = {
  name: string;
  role: "ADMIN" | "OWNER" | "STUDENT";
} | null;

const roleLabel: Record<string, string> = {
  ADMIN: "Admin",
  OWNER: "Pemilik Kost",
  STUDENT: "Mahasiswa",
};

const menuItemClass =
  "flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm font-semibold text-slate-900 transition-colors hover:bg-white/80";

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const [ownerOpen, setOwnerOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [user, setUser] = useState<SessionUser>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const savedCount = useSavedStore((state) => state.savedIds.length);
  const inquiryCount = useContactStore((state) => state.contacts.length);

  // Cek siapa yang login. Kalau endpoint belum ada / gagal, anggap belum login.
  useEffect(() => {
    let cancelled = false;
    async function loadSession() {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (!res.ok) throw new Error("not ok");
        const data = await res.json();
        if (!cancelled) setUser(data?.user ?? null);
      } catch {
        if (!cancelled) setUser(null);
      }
    }
    loadSession();
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  // Tutup menu saat klik di luar atau tekan Escape.
  useEffect(() => {
    if (!menuOpen) return;
    function onPointerDown(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  async function handleLogout() {
    setMenuOpen(false);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      setUser(null);
      router.push("/");
      router.refresh();
    }
  }

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/60 bg-white/80 backdrop-blur-xl shadow-[0_8px_32px_rgba(15,23,42,0.06)]">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <BrandLogo size="md" />

          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-1 rounded-full border border-white/80 bg-white/60 p-1 shadow-xs backdrop-blur-md md:flex"
          >
            {navigation.map(({ href, label }) => {
              const active =
                href === "/" ? pathname === "/" : pathname.startsWith(href);
              const badgeCount =
                label === "Tersimpan"
                  ? savedCount
                  : label === "Riwayat"
                  ? inquiryCount
                  : 0;

              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-all duration-200 ease-out active:scale-[0.97] ${
                    active
                      ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/20 hover:bg-emerald-700 hover:text-white focus-visible:text-white active:text-white"
                      : "text-slate-600 hover:bg-white/90 hover:text-slate-900"
                  }`}
                >
                  {label}
                  {badgeCount > 0 && (
                    <span
                      className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold tabular-nums ${
                        active
                          ? "bg-white/25 text-white"
                          : "bg-emerald-600 text-white"
                      }`}
                    >
                      {badgeCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label="Menu akun"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              className="glass-pill relative inline-flex h-11 w-11 items-center justify-center rounded-xl text-slate-800 hover:text-emerald-700"
            >
              <UserRound size={20} strokeWidth={2.1} />
              {user && (
                <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-600" />
              )}
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="glass-elevated absolute right-0 top-full z-50 mt-2 w-64 rounded-2xl p-2"
              >
                {user ? (
                  <>
                    <div className="px-3 pb-2 pt-1.5">
                      <p className="truncate text-sm font-bold text-slate-900">
                        {user.name}
                      </p>
                      <span className="mt-1 inline-flex rounded-full border border-emerald-500/25 bg-emerald-50/90 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                        {roleLabel[user.role] ?? user.role}
                      </span>
                    </div>
                    <div className="my-1 h-px bg-slate-200/70" />
                    {user.role === "ADMIN" ? (
                      <Link
                        href="/admin"
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className={menuItemClass}
                      >
                        <LayoutDashboard size={16} className="text-slate-600" />
                        Dashboard Admin
                      </Link>
                    ) : (
                      <Link
                        href="/akun"
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className={menuItemClass}
                      >
                        <UserRound size={16} className="text-slate-600" />
                        Akun Saya
                      </Link>
                    )}
                  </>
                ) : (
                  <>
                    <Link
                      href="/akun/masuk"
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                      className={menuItemClass}
                    >
                      <LogIn size={16} className="text-slate-600" />
                      Masuk Pemilik Kost
                    </Link>
                    <Link
                      href="/akun/daftar"
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                      className={menuItemClass}
                    >
                      <UserPlus size={16} className="text-slate-600" />
                      Daftar Pemilik Kost
                    </Link>
                  </>
                )}

                {user?.role !== "ADMIN" && (
                  <>
                    <div className="my-1 h-px bg-slate-200/70" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        setOwnerOpen(true);
                      }}
                      className="flex min-h-11 w-full items-center gap-2.5 rounded-xl border border-emerald-500/25 bg-emerald-50/85 px-3 text-left text-sm font-semibold text-emerald-800 transition-colors hover:bg-emerald-100/90"
                    >
                      <Plus size={16} strokeWidth={2.4} />
                      Mitra Pemilik Kost
                    </button>
                  </>
                )}

                {user && (
                  <>
                    <div className="my-1 h-px bg-slate-200/70" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className={menuItemClass}
                    >
                      <LogOut size={16} className="text-slate-600" />
                      Keluar
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      <PartnershipModal open={ownerOpen} onClose={() => setOwnerOpen(false)} />
    </>
  );
}
