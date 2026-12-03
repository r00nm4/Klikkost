import type { ButtonHTMLAttributes, ReactNode } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: "primary" | "whatsapp" | "secondary" | "outline" | "ghost";
  loading?: boolean;
}

export default function Button({
  children,
  variant = "primary",
  className = "",
  loading = false,
  disabled,
  ...props
}: ButtonProps) {
  const styles = {
    primary:
      "bg-emerald-600 text-white hover:bg-emerald-700 hover:text-white focus-visible:text-white active:bg-emerald-700 active:text-white font-medium shadow-md shadow-emerald-600/20",
    whatsapp:
      "bg-emerald-600 text-white hover:bg-emerald-700 hover:text-white focus-visible:text-white active:bg-emerald-700 active:text-white font-medium shadow-md shadow-emerald-600/20",
    secondary:
      "border border-emerald-500/30 bg-emerald-50/85 text-emerald-800 backdrop-blur-md hover:bg-emerald-100/90 font-semibold",
    outline:
      "border border-slate-200/80 bg-white/75 text-slate-900 backdrop-blur-md hover:bg-white font-semibold",
    ghost:
      "bg-transparent text-slate-600 hover:bg-white/70 hover:text-slate-900 font-semibold",
  };

  return (
    <button
      {...props}
      disabled={disabled || loading}
      aria-busy={loading || props["aria-busy"]}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm transition-all duration-200 ease-out active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-emerald-600/30 disabled:transform-none disabled:cursor-not-allowed disabled:border-transparent disabled:bg-slate-200/80 disabled:text-slate-400 disabled:shadow-none ${styles[variant]} ${className}`}
    >
      {loading && <span aria-hidden="true" className="kk-button-spinner" />}
      {children}
    </button>
  );
}
