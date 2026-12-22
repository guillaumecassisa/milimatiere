export const revalidate = 60;
import type { Metadata } from "next";
import { withSeo } from "@/lib/seo/meta";
import { PageHero } from "@/components/page-hero";
import { hasDatabase } from "@/lib/data/mode";
import { db } from "@/lib/data/repo";

const baseMetadata: Metadata = { title: { absolute: "Réalisations en découpe et gravure laser | Milimatiere" }, description: "Découvrez des pièces fabriquées par Milimatiere en découpe laser et gravure laser : métal, bois, plexiglas, signalétique et objets personnalisés sur mesure.", alternates: { canonical: "/realisations" } };
export const generateMetadata = () => withSeo("/realisations", baseMetadata);

export default async function RealisationsPage() {
  let items: { title: string; text: string; image?: string }[] = [];
  if (hasDatabase()) {
    const { data } = await db().from("content_blocks").select("value").eq("key", "realisations").maybeSingle();
    items = (data?.value as typeof items) ?? [];
  }
  return (
    <>
      <PageHero eyebrow="Réalisations" title="Des idées devenues pièces." text="Une sélection de pièces fabriquées à l'atelier, publiées avec l'accord de nos clients." />
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        {items.length === 0 ? (
          <div className="card mx-auto max-w-xl p-10 text-center">
            <p className="font-display text-2xl font-bold">La galerie arrive bientôt.</p>
            <p className="mt-3 text-black/65">Les premières réalisations seront publiées ici depuis l&apos;administration (Contenus du site).</p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((r) => (
              <figure key={r.title} className="card overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {r.image && <img src={r.image} alt={r.title} className="aspect-[4/3] w-full object-cover" />}
                <figcaption className="p-5"><p className="font-display text-lg font-bold">{r.title}</p><p className="mt-1 text-sm text-black/65">{r.text}</p></figcaption>
              </figure>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
