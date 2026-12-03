import Image from "next/image";
import Link from "next/link";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
  href?: string | null;
  centered?: boolean;
  className?: string;
}

const sizeConfig = {
  sm: {
    box: "h-9 w-9",
    img: 36,
    title: "text-base",
    tagline: "text-[11px]",
  },
  md: {
    box: "h-10 w-10",
    img: 40,
    title: "text-lg",
    tagline: "text-xs",
  },
  lg: {
    box: "h-12 w-12",
    img: 48,
    title: "text-xl",
    tagline: "text-xs",
  },
} as const;

export default function BrandLogo({
  size = "md",
  showTagline = true,
  href = "/",
  centered = false,
  className = "",
}: BrandLogoProps) {
  const cfg = sizeConfig[size];

  const content = (
    <span
      className={`inline-flex items-center gap-2.5 ${
        centered ? "flex-col text-center gap-2" : ""
      } ${className}`}
    >
      <span
        className={`relative flex ${cfg.box} shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/80 bg-white/85 shadow-sm ring-1 ring-slate-900/5 backdrop-blur-md`}
      >
        <Image
          src="/logoklikkost.png"
          alt="Logo KlikKost"
          width={cfg.img}
          height={cfg.img}
          priority
          unoptimized
          className="h-full w-full object-contain p-1"
        />
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={`font-heading ${cfg.title} font-bold tracking-tight text-slate-900`}
        >
          Klik<span className="text-emerald-700">Kost</span>
        </span>
        {showTagline && (
          <span
            className={`mt-1 ${cfg.tagline} font-medium tracking-normal text-slate-500`}
          >
            Kost Sekitar UNNES
          </span>
        )}
      </span>
    </span>
  );

  if (!href) {
    return content;
  }

  return (
    <Link
      href={href}
      className="inline-flex min-h-11 shrink-0 items-center rounded-xl transition-opacity hover:opacity-90 focus-visible:outline-emerald-700"
    >
      {content}
    </Link>
  );
}
