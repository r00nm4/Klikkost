"use client";

interface ChipProps {
  children: React.ReactNode;
  selected?: boolean;
  onClick?: () => void;
  className?: string;
}

export default function Chip({
  children,
  selected = false,
  onClick,
  className = "",
}: ChipProps) {
  const classes = `inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 py-2 text-sm transition-all duration-200 ease-out active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-emerald-600/25 ${
    selected
      ? "border-emerald-600 bg-emerald-600 font-semibold text-white shadow-sm shadow-emerald-600/20 hover:bg-emerald-700 hover:text-white focus-visible:text-white active:text-white"
      : "glass-pill font-medium text-slate-700 hover:border-slate-300 hover:text-slate-900"
  } ${className}`;

  if (!onClick) {
    return <span className={classes}>{children}</span>;
  }

  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={classes}
    >
      {children}
    </button>
  );
}
