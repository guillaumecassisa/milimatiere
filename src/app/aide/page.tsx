import type { Metadata } from "next";
import Link from "next/link";
import { PageHero, Section } from "@/components/page-hero";
import { Faq, FAQ_ITEMS } from "@/components/faq";

export const metadata: Metadata = { title: "Aide et FAQ", description: "Préparer son fichier DXF, comprendre le prix, les matières, la commande et la livraison." };

export default function AidePage() {
  const cats = [...new Set(FAQ_ITEMS.map((f) => f.cat))];
  return (
    <>
      <PageHero eyebrow="Aide et FAQ" title="Toutes les réponses, avant même de commander." cta={false} dark={false} />
      <Section>
        <div className="grid gap-10 lg:grid-cols-[1fr_320px]">
          <div className="space-y-10">
            {cats.map((c) => (
              <div key={c}><h2 className="mb-4 text-2xl font-bold">{c}</h2><Faq items={FAQ_ITEMS.filter((f) => f.cat === c)} /></div>
            ))}
          </div>
          <aside className="space-y-4">
            <div className="card p-6">
              <p className="font-display text-lg font-bold">Une question sur votre fichier ?</p>
              <p className="mt-2 text-sm text-black/60">Ouvrez une demande d&apos;assistance : elle sera associée à votre devis ou à votre commande.</p>
              <Link href="/contact" className="btn btn-orange mt-4 w-full">Contacter l&apos;atelier</Link>
            </div>
            <div className="card p-6 text-sm">
              <p className="font-display text-lg font-bold">Code couleur des SVG</p>
              <p className="mt-2 text-black/60">Trait bleu (#0000FF) ou calque « gravure » : gravure. Tout autre trait : découpe.</p>
            </div>
          </aside>
        </div>
      </Section>
    </>
  );
}
