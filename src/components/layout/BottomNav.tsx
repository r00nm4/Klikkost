"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Clock3, Heart, House, Map } from "lucide-react";
import { useSavedStore } from "@/store/savedStore";
import { useContactStore } from "@/store/contactStore";

const items = [
  { href: "/", label: "Beranda", icon: House },
  { href: "/peta", label: "Peta", icon: Map },
  { href: "/tersimpan", label: "Tersimpan", icon: Heart },
  { href: "/riwayat", label: "Riwayat", icon: Clock3 },
];

export default function BottomNav() {
  const pathname = usePathname();
  const savedCount = useSavedStore((state) => state.savedIds.length);
  const inquiryCount = useContactStore((state) => state.contacts.length);

  if (
    pathname.startsWith("/kost/") ||
    pathname.startsWith("/rute/") ||
    pathname.startsWith("/admin")
  ) {
    return null;
  }

  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-white/75 bg-white/85 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_32px_rgba(15,23,42,0.08)] backdrop-blur-2xl md:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-4 px-2 py-1.5">
        {items.map(({ href, label, icon: Icon }) => {
          const active =
            href === "/" ? pathname === "/" : pathname.startsWith(href);
          const count =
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
              className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-2 py-1 text-[11px] font-semibold transition-all duration-200 ease-out active:scale-[0.97] ${
                active
                  ? "text-emerald-700 hover:text-emerald-700"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <span
                className={`relative flex h-7 w-12 items-center justify-center rounded-full transition-all duration-200 ${
                  active
                    ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/25"
                    : ""
                }`}
              >
                <Icon
                  size={18}
                  strokeWidth={2}
                  aria-hidden="true"
                  className={active ? "text-white" : undefined}
                />
                {count > 0 && (
                  <span
                    className={`absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold tabular-nums ${
                      active
                        ? "border border-white bg-slate-900 text-white"
                        : "bg-emerald-600 text-white"
                    }`}
                  >
                    {count}
                  </span>
                )}
              </span>
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
