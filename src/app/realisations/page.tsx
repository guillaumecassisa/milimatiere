export const revalidate = 60;
import type { Metadata } from "next";
import Link from "next/link";
import { withSeo } from "@/lib/seo/meta";
import { PageHero } from "@/components/page-hero";
import { hasDatabase } from "@/lib/data/mode";
import { db } from "@/lib/data/repo";

const baseMetadata: Metadata = { title: { absolute: "Réalisations en découpe et gravure laser | Milimatiere" }, description: "Découvrez des pièces fabriquées par Milimatiere en découpe laser et gravure laser : métal, bois, plexiglas, signalétique et objets personnalisés sur mesure.", alternates: { canonical: "/realisations" } };
// tant que la galerie est vide, la page n'est pas proposée aux moteurs de recherche
export const generateMetadata = async () => ({ ...(await withSeo("/realisations", baseMetadata)), ...((await loadItems()).length ? {} : { robots: { index: false, follow: true } }) });

async function loadItems(): Promise<{ title: string; text: string; image?: string }[]> {
  if (!hasDatabase()) return [];
  const { data } = await db().from("content_blocks").select("value").eq("key", "realisations").maybeSingle();
  return (data?.value as { title: string; text: string; image?: string }[]) ?? [];
}

export default async function RealisationsPage() {
  const items = await loadItems();
  return (
    <>
      <PageHero eyebrow="Réalisations" title="Des idées devenues pièces." text={items.length ? "Une sélection de pièces fabriquées, publiées avec l'accord de nos clients." : "Les premières pièces seront présentées ici, avec l'accord de nos clients."} />
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        {items.length === 0 ? (
          <div className="card mx-auto max-w-xl p-10 text-center">
            <p className="font-display text-2xl font-bold">Pas encore de réalisation publiée.</p>
            <p className="mt-3 text-black/65">En attendant, voyez les formats que nous fabriquons et leur prix.</p>
            <Link href="/fabrication-a-la-demande/idees-de-produits" className="btn btn-orange mt-6">Idées de produits</Link>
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
