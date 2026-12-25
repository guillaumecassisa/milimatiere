export const dynamic = "force-dynamic";
import Link from "next/link";
import { adminContext } from "@/lib/admin/guard";
import { LogoMark } from "@/components/brand";

const ADMIN_MENU: [string, string][] = [
  ["", "Tableau de bord"], ["commandes", "Commandes"], ["devis", "Devis"], ["clients", "Clients"], ["comptes-pros", "Comptes professionnels"], ["messages", "Demandes et messages"],
  ["production", "Production"], ["fabrication", "Fabrication à la demande"], ["matieres", "Matières"], ["stocks", "Stocks"], ["machines", "Machines"], ["fournisseurs", "Fournisseurs"],
  ["tarification", "Tarification"], ["transporteurs", "Transporteurs"], ["paiements", "Paiements"], ["factures", "Factures"], ["remboursements", "Remboursements"],
  ["seo", "Agent SEO"], ["statistiques", "Statistiques"], ["promotions", "Promotions"], ["contenus", "Contenus du site"], ["parametres", "Paramètres"],
];

export const metadata = { title: "Administration", robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const ctx = await adminContext();
  return (
    <div className="flex min-h-screen bg-[#f3f2ec]">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 overflow-y-auto bg-kaki-dark p-4 text-cream lg:block">
        <Link href="/admin" className="flex items-center gap-2 px-2 py-3"><LogoMark className="h-7 w-7" /><span className="font-display font-bold">Back-office</span></Link>
        <nav className="mt-4 space-y-0.5 text-sm">
          {ADMIN_MENU.map(([h, l]) => <Link key={h} href={`/admin/${h}`} className="block rounded-lg px-3 py-2 text-cream/80 hover:bg-cream/10 hover:text-cream">{l}</Link>)}
        </nav>
        <Link href="/" className="mt-6 block px-3 text-xs text-cream/75 hover:text-orange">← Retour au site</Link>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="flex items-center justify-between border-b border-black/5 bg-white px-6 py-3 text-sm">
          <details className="lg:hidden"><summary className="cursor-pointer font-semibold">Menu</summary><nav className="absolute z-50 mt-2 grid rounded-xl bg-white p-3 shadow-xl">{ADMIN_MENU.map(([h, l]) => <Link key={h} href={`/admin/${h}`} className="px-3 py-1.5">{l}</Link>)}</nav></details>
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${ctx.mode === "demo" ? "bg-orange/15 text-orange-dark" : "bg-kaki/15 text-kaki-dark"}`}>{ctx.mode === "demo" ? "DÉMONSTRATION — lecture seule" : "PRODUCTION"}</span>
          <span className="text-black/65">{ctx.user?.email ?? "Aucune base reliée"}</span>
        </header>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}
