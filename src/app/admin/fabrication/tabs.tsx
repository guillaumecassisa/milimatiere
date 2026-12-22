import Link from "next/link";

const TABS = [["", "Production"], ["emails", "Commandes reçues par e-mail"], ["partenaires", "Partenaires et catalogues"], ["demandes", "Demandes de devis"], ["simulateur", "Simulateur de coût"]];

export function FabTabs({ active }: { active: string }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-bold">Fabrication à la demande</h1>
      <nav aria-label="Sections" className="mt-4 flex gap-2 overflow-x-auto pb-1 text-sm">
        {TABS.map(([h, l]) => <Link key={h} href={`/admin/fabrication${h ? `/${h}` : ""}`} aria-current={active === h ? "page" : undefined} className={`whitespace-nowrap rounded-full px-3 py-1.5 font-semibold ${active === h ? "bg-anthracite text-cream" : "bg-white hover:bg-sand"}`}>{l}</Link>)}
      </nav>
    </div>
  );
}
