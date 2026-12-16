import Link from "next/link";

export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <rect x="2" y="2" width="36" height="36" rx="6" fill="#F47C32" />
      <path d="M10 29V11l10 11 10-11v18" fill="none" stroke="#FAF9F5" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx="30" cy="29" r="2.4" fill="#30392A" />
    </svg>
  );
}

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="Milimatiere — accueil">
      <LogoMark />
      <span className={`font-display text-xl font-bold tracking-tight ${light ? "text-cream" : "text-anthracite"}`}>MILIMATIERE</span>
    </Link>
  );
}
