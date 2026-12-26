"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { track } from "@/lib/client/track";
import { useState } from "react";
import { Menu, X, ShoppingBag, User } from "lucide-react";
import { Logo } from "./brand";

const NAV: { href: string; label: string; wide?: boolean }[] = [
  { href: "/decoupe-laser", label: "Découpe laser" },
  { href: "/gravure-laser", label: "Gravure laser" },
  { href: "/matieres", label: "Matières" },
  { href: "/boutique", label: "Boutique" },
  { href: "/realisations", label: "Réalisations", wide: true },
  { href: "/fabrication-a-la-demande", label: "Vendre sans atelier" },
  { href: "/professionnels", label: "Professionnels" },
  { href: "/atelier", label: "L'atelier", wide: true },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  if (path.startsWith("/admin")) return null;
  return (
    <>
    <header className="sticky top-0 z-40 border-b border-black/5 bg-cream/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Logo />
        <nav className="hidden items-center gap-5 whitespace-nowrap text-[0.92rem] font-medium xl:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={`transition hover:text-orange ${n.wide ? "hidden" : ""} ${path.startsWith(n.href) ? "text-orange" : ""}`}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/compte" className="hidden rounded-full p-2 hover:bg-black/5 sm:block" aria-label="Espace client"><User size={20} /></Link>
          <Link href="/panier" className="rounded-full p-2 hover:bg-black/5" aria-label="Panier"><ShoppingBag size={20} /></Link>
          <Link href="/devis" className="btn btn-orange hidden whitespace-nowrap !py-2.5 text-sm sm:inline-flex">Obtenir mon devis</Link>
          <button className="rounded-full p-2 hover:bg-black/5 xl:hidden" onClick={() => setOpen(!open)} aria-label="Menu">
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="border-t border-black/5 bg-cream px-4 pb-6 pt-2 xl:hidden">
          {[...NAV, { href: "/aide", label: "Aide et FAQ" }, { href: "/contact", label: "Contact" }, { href: "/compte", label: "Espace client" }].map((n) => (
            <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="block border-b border-black/5 py-3 font-display text-lg">
              {n.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
    {/* bouton devis permanent sur mobile (hors du header : le flou crée un bloc conteneur) */}
    {/* sur les pages professionnelles, le bouton mène au formulaire de demande de devis */}
    {path === "/decoupe-laser-inox" ? (
      <Link href="/devis-metal?matiere=inox" onClick={() => track("cta_devis_click")} className="btn btn-orange fixed bottom-4 left-4 right-4 z-50 sm:hidden">Demander un devis</Link>
    ) : path.startsWith("/fabrication-a-la-demande") && !path.startsWith("/fabrication-a-la-demande/demande") ? (
      <Link href="/fabrication-a-la-demande/demande" onClick={() => track("cta_devis_click")} className="btn btn-orange fixed bottom-4 left-4 right-4 z-50 sm:hidden">Demander un devis</Link>
    ) : !path.startsWith("/devis") && !path.startsWith("/espace-pro") && !path.startsWith("/fabrication-a-la-demande") && (
      <Link href="/devis" className="btn btn-orange fixed bottom-4 left-4 right-4 z-50 sm:hidden">Obtenir mon devis</Link>
    )}
    </>
  );
}
