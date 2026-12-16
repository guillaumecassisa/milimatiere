"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "./brand";

const COLS = [
  { title: "Fabriquer", links: [["/devis", "Devis instantané"], ["/decoupe-laser", "Découpe laser"], ["/gravure-laser", "Gravure laser"], ["/matieres", "Banque de matières"], ["/boutique", "Boutique"]] },
  { title: "Professionnels", links: [["/professionnels", "Services professionnels"], ["/professionnels/ouverture", "Ouvrir un compte pro"], ["/realisations", "Réalisations"], ["/atelier", "L'atelier"]] },
  { title: "Aide", links: [["/aide", "Aide et FAQ"], ["/blog", "Blog"], ["/contact", "Contact"], ["/compte", "Espace client"], ["/compte/commandes", "Suivi des commandes"]] },
  { title: "Informations", links: [["/legal/mentions-legales", "Mentions légales"], ["/legal/cgv-particuliers", "CGV particuliers"], ["/legal/cgv-professionnels", "CGV professionnels"], ["/legal/confidentialite", "Confidentialité"], ["/legal/cookies", "Cookies"], ["/legal/livraison", "Livraison"], ["/legal/retours", "Retours"], ["/legal/configurateur", "Conditions du configurateur"]] },
];

export function SiteFooter() {
  const path = usePathname();
  if (path.startsWith("/admin")) return null;
  return (
    <footer className="tex-grid-dark bg-kaki-dark pb-24 pt-16 text-cream sm:pb-10">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[1.3fr_repeat(4,1fr)]">
        <div>
          <Logo light />
          <p className="mt-4 max-w-xs font-display text-2xl leading-tight">De l&apos;idée à la matière.</p>
          <p className="mt-3 text-sm text-cream/60">Découpe laser, gravure laser et fabrication sur mesure, de la pièce unique à la série.</p>
        </div>
        {COLS.map((c) => (
          <div key={c.title}>
            <p className="eyebrow text-orange">{c.title}</p>
            <ul className="mt-4 space-y-2 text-sm text-cream/75">
              {c.links.map(([h, l]) => (
                <li key={h}><Link href={h} className="hover:text-orange">{l}</Link></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mx-auto mt-12 max-w-7xl border-t border-cream/10 px-4 pt-6 text-xs text-cream/50 sm:px-6">
        © {new Date().getFullYear()} MILIMATIERE
      </div>
    </footer>
  );
}
