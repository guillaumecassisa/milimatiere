export const dynamic = "force-dynamic";
import Link from "next/link";
import { redirect } from "next/navigation";
import { hasDatabase } from "@/lib/data/mode";
import { currentUser } from "@/lib/auth/server";
import { NeedsDatabase } from "@/components/page-hero";

const NAV = [["/compte", "Tableau de bord"], ["/compte/devis", "Mes devis"], ["/compte/commandes", "Mes commandes"], ["/compte/fichiers", "Mes fichiers"], ["/compte/adresses", "Adresses"], ["/compte/entreprise", "Entreprise"]];

export default async function CompteLayout({ children }: { children: React.ReactNode }) {
  if (!hasDatabase()) return <div className="px-4 py-16"><NeedsDatabase what="Espace client" /></div>;
  const user = await currentUser();
  if (!user) redirect("/connexion");
  return (
    <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[220px_1fr]">
      <nav className="flex gap-2 overflow-x-auto lg:flex-col">
        {NAV.map(([h, l]) => <Link key={h} href={h} className="whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold hover:bg-white">{l}</Link>)}
        <form action="/api/auth/logout" method="post"><button className="px-4 py-2.5 text-sm text-black/65 hover:text-orange">Déconnexion</button></form>
      </nav>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
