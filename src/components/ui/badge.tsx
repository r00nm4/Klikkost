import type { ReactNode } from "react";

interface BadgeProps {
  children: ReactNode;
  variant?: "default" | "verified" | "regular" | "warning" | "gender" | "danger";
  className?: string;
}

const variantStyles: Record<NonNullable<BadgeProps["variant"]>, string> = {
  default:
    "border-slate-200/80 bg-white/75 text-slate-700 backdrop-blur-md hover:bg-white/90",
  verified:
    "border-emerald-500/35 bg-emerald-50/90 text-emerald-800 backdrop-blur-md",
  regular:
    "border-slate-200/80 bg-white/80 text-slate-700 backdrop-blur-md",
  warning:
    "border-amber-300/70 bg-amber-50/90 text-amber-800 backdrop-blur-md",
  gender:
    "border-white/70 bg-white/85 text-slate-900 backdrop-blur-md shadow-xs",
  danger:
    "border-rose-300/70 bg-rose-50/90 text-rose-700 backdrop-blur-md",
};

export default function Badge({
  children,
  variant = "default",
  className = "",
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors duration-200 ${variantStyles[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
