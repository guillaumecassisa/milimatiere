export const dynamic = "force-dynamic";
import Link from "next/link";
import { redirect } from "next/navigation";
import { NeedsDatabase } from "@/components/page-hero";
import { espaceContext, moduleAvailable } from "@/lib/fulfillment/queries";
import { DemoNote } from "@/components/fabrication/ui";
import { Onboarding } from "./onboarding";

export const metadata = { title: "Espace professionnel", robots: { index: false, follow: false } };

const NAV = [["/espace-pro", "Tableau de bord"], ["/espace-pro/commandes", "Commandes"], ["/espace-pro/commandes/nouvelle", "Nouvelle commande"], ["/espace-pro/catalogue", "Catalogue"], ["/espace-pro/import", "Import CSV"], ["/espace-pro/parametres", "Paramètres"]];

export default async function Layout({ children }: { children: React.ReactNode }) {
  if (!moduleAvailable()) return <div className="px-4 py-16"><NeedsDatabase what="Espace professionnel" /></div>;
  const ctx = await espaceContext();
  if (!ctx) redirect("/connexion?suite=/espace-pro");
  if (!ctx.partner) return <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6"><Onboarding hasCompany={!!ctx.companyId} companyName={ctx.companyName} /></div>;
  return (
    <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[220px_1fr]">
      <nav aria-label="Espace professionnel" className="flex gap-2 overflow-x-auto lg:flex-col">
        <p className="hidden px-4 pb-2 font-display font-bold lg:block">{ctx.companyName}</p>
        {NAV.map(([h, l]) => <Link key={h} href={h} className="whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold hover:bg-white">{l}</Link>)}
        <Link href="/compte" className="whitespace-nowrap px-4 py-2.5 text-sm text-black/65 hover:text-orange">Mon compte</Link>
      </nav>
      <div className="min-w-0">
        {ctx.demo && <DemoNote />}
        {ctx.partner.status !== "actif" && <p className="mb-6 rounded-xl bg-sand px-4 py-3 text-sm">Votre espace est <strong>en cours de validation</strong> par l&apos;atelier. Vous pouvez déjà préparer votre catalogue ; les commandes s&apos;ouvrent après validation.</p>}
        {children}
      </div>
    </div>
  );
}
