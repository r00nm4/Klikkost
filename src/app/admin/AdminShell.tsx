"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Building2,
  ClipboardCheck,
  ClipboardList,
  DoorOpen,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  Search,
  Star,
  Users,
  X,
} from "lucide-react";
import { useState } from "react";
import BrandLogo from "@/components/ui/BrandLogo";

const navigation = [
  { href: "/admin", label: "Ringkasan", icon: LayoutDashboard },
  { href: "/admin/pemilik", label: "Verifikasi Pemilik", icon: Users },
  { href: "/admin/kost", label: "Kelola Kost", icon: Building2 },
  { href: "/admin/inspeksi", label: "Inspeksi Verified", icon: ClipboardList },
  { href: "/admin/antrean", label: "Antrean Review", icon: ClipboardCheck },
  { href: "/admin/ketersediaan", label: "Kamar Tersedia", icon: DoorOpen },
  { href: "/admin/pertanyaan", label: "Log & Analitik Leads", icon: MessageCircle },
  { href: "/admin/ulasan", label: "Ulasan", icon: Star },
];

const titles: Record<string, string> = {
  "/admin": "Ringkasan Admin",
  "/admin/antrean": "Antrean Review Listing",
  "/admin/kost": "Manajemen Seluruh Kost",
  "/admin/ketersediaan": "Ketersediaan Kamar",
  "/admin/inspeksi": "Panel Inspeksi KlikKost Verified",
  "/admin/pemilik": "Verifikasi Akun & Pemilik Kost",
  "/admin/pertanyaan": "Log & Analitik Klik Leads",
  "/admin/ulasan": "Ulasan Penghuni",
};

function isActivePath(pathname: string, href: string) {
  return href === "/admin"
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`);
}

export default function AdminShell({
  adminName,
  pendingCount,
  pendingOwnerCount,
  children,
}: Readonly<{
  adminName: string;
  pendingCount?: number;
  pendingOwnerCount?: number;
  children: React.ReactNode;
}>) {
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);

  const today = new Intl.DateTimeFormat("id-ID", {
    dateStyle: "full",
    timeZone: "Asia/Jakarta",
  }).format(new Date());
  const title = titles[pathname] ?? "Panel Admin";

  async function logout() {
    setLogoutError("");
    setLoggingOut(true);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) {
        throw new Error("Gagal keluar dari panel admin.");
      }
      router.push("/akun/masuk");
      router.refresh();
    } catch (error) {
      setLogoutError(
        error instanceof Error ? error.message : "Gagal keluar dari panel admin."
      );
    } finally {
      setLoggingOut(false);
    }
  }

  function sidebar() {
    return (
      <div className="flex h-full flex-col border-r border-white/70 bg-white/75 backdrop-blur-2xl">
        <div className="flex h-[76px] items-center justify-between border-b border-slate-200/70 px-5">
          <div className="flex items-center gap-2">
            <BrandLogo size="sm" href="/admin" />
            <span className="rounded-md bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-white">
              ADMIN
            </span>
          </div>
          <button
            type="button"
            className="rounded-xl p-2 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 lg:hidden"
            aria-label="Tutup menu"
            onClick={() => setDrawerOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-5 pt-4" aria-label="Menu admin">
          {navigation.map(({ href, label, icon: Icon }) => {
            const active = isActivePath(pathname, href);
            const badge =
              href === "/admin/antrean" &&
              typeof pendingCount === "number" &&
              pendingCount > 0
                ? pendingCount
                : href === "/admin/pemilik" &&
                  typeof pendingOwnerCount === "number" &&
                  pendingOwnerCount > 0
                ? pendingOwnerCount
                : 0;

            return (
              <Link
                key={href}
                href={href}
                onClick={() => setDrawerOpen(false)}
                aria-current={active ? "page" : undefined}
                className={`group flex min-h-11 items-center justify-between gap-2.5 rounded-xl px-3.5 py-2 text-sm transition-all duration-200 ease-out active:scale-[0.97] ${
                  active
                    ? "bg-emerald-600 font-bold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 hover:text-white focus-visible:text-white active:text-white"
                    : "font-medium text-slate-700 hover:bg-white/90 hover:text-slate-900"
                }`}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <Icon
                    size={18}
                    strokeWidth={active ? 2.2 : 1.9}
                    className={
                      active
                        ? "shrink-0 text-white"
                        : "shrink-0 text-slate-500 group-hover:text-emerald-700"
                    }
                  />
                  <span className="truncate">{label}</span>
                </span>

                {badge > 0 && (
                  <span
                    className={`inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[11px] font-bold tabular-nums ${
                      active
                        ? "bg-white/25 text-white"
                        : "bg-amber-500 text-white"
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-200/70 px-4 pb-7 pt-4">
          <p className="truncate text-sm font-bold text-slate-900">{adminName}</p>
          <p className="pt-0.5 text-xs text-slate-600">Administrator KlikKost</p>
          <div className="mt-3 flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={loggingOut}
              onClick={() => void logout()}
              className="glass-pill kk-tactile inline-flex min-h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-60"
            >
              <LogOut size={14} />
              <span>{loggingOut ? "Keluar..." : "Keluar"}</span>
            </button>
            <Link
              href="/"
              className="glass-pill kk-tactile inline-flex min-h-9 items-center gap-1 rounded-xl px-3 text-xs font-semibold text-emerald-700"
            >
              Katalog
              <ExternalLink size={12} />
            </Link>
          </div>
          {logoutError && (
            <p role="alert" className="pt-2 text-xs text-rose-700">
              {logoutError}
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] text-slate-600">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        {sidebar()}
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Tutup menu"
            className="absolute inset-0 bg-slate-950/45 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative h-full w-72 max-w-[85vw] shadow-xl">
            {sidebar()}
          </aside>
        </div>
      )}

      <div className="min-h-[100dvh] lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-white/60 bg-white/75 backdrop-blur-xl shadow-[0_8px_32px_rgba(15,23,42,0.04)]">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
            <div className="flex min-h-[76px] items-center gap-3">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="glass-pill flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-900 lg:hidden"
                aria-label="Buka menu"
              >
                <Menu size={19} />
              </button>

              <div className="min-w-0 flex-1">
                <h1 className="truncate font-heading text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                  {title}
                </h1>
                <p className="truncate text-[11px] text-slate-600 sm:text-xs">
                  Halo, {adminName} · {today}
                </p>
              </div>

              <form action="/admin/kost" className="hidden w-full max-w-sm md:block">
                <label className="relative block">
                  <Search
                    size={17}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                  />
                  <input
                    name="q"
                    placeholder="Cari nama kost atau area..."
                    aria-label="Cari nama kost atau area"
                    className="glass-input h-10 w-full rounded-xl pl-10 pr-3.5 text-sm text-slate-900 outline-none placeholder:text-slate-500"
                  />
                </label>
              </form>

              <div className="hidden items-center gap-2.5 pl-2 sm:flex">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-600 text-sm font-bold text-white shadow-xs">
                  {adminName.slice(0, 1).toUpperCase()}
                </div>
                <span className="max-w-32 truncate text-sm font-semibold text-slate-900">
                  {adminName}
                </span>
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
          {children}
        </main>
      </div>
    </div>
  );
}
