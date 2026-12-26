import type { Metadata } from "next";
import { withSeo } from "@/lib/seo/meta";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { JsonLd, breadcrumbJsonLd } from "@/components/json-ld";
import { SellerNav } from "@/components/fabrication/seller-nav";
import { priceIdeas } from "@/lib/fulfillment/price-examples";
import { ShapeGlyph } from "@/components/fabrication/shape-glyph";
import { eur } from "@/lib/format";

const baseMetadata: Metadata = {
  title: { absolute: "Idées d'objets en bois personnalisés à vendre en ligne | Milimatiere" },
  description: "Porte-clés, dessous de verre, plaques de porte, marque-places : des idées d'objets en bois gravé à vendre sur Etsy ou Shopify, avec leur prix de fabrication réel.",
  alternates: { canonical: "/fabrication-a-la-demande/idees-de-produits" },
};
export const generateMetadata = () => withSeo("/fabrication-a-la-demande/idees-de-produits", baseMetadata);
export const revalidate = 3600;

export default async function Page() {
  const { rows, estimate } = await priceIdeas();
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([["Accueil", "/"], ["Fabrication à la demande", "/fabrication-a-la-demande"], ["Idées de produits", "/fabrication-a-la-demande/idees-de-produits"]])} />
      <SellerNav current="/fabrication-a-la-demande/idees-de-produits" />
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <h1 className="max-w-3xl text-4xl font-bold sm:text-5xl">Pas encore de produit ? Partez de ces formats.</h1>
        <p className="mt-4 max-w-[62ch] text-lg text-black/70">Des objets en bois simples à personnaliser et à expédier. Pour chacun, le prix de fabrication indiqué est calculé par notre moteur, à partir d&apos;un format type : à vous d&apos;y mettre votre dessin.</p>
        <ul className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {rows.map((r) => {
            const p10 = r.prices[1];
            return (
              <li key={r.slug} className="flex flex-col">
                <div className="flex aspect-[4/3] items-center justify-center rounded-2xl bg-sand"><ShapeGlyph shape={r.shape} /></div>
                <h2 className="mt-4 text-xl font-bold">{r.name}</h2>
                <p className="mt-1 text-sm text-black/70">{r.pitch}</p>
                <p className="mt-3 text-xs text-black/65">{r.material} · {r.dims}<br />Personnalisation : {r.perso}</p>
                {p10 && <p className="mt-2 text-sm"><span className="tabular font-semibold">{eur(p10.orderHT)} HT</span> les 10 pièces, découpe seule{estimate ? ", estimatif" : ""}{p10.minApplied ? " (minimum de commande appliqué)" : ` (${eur(p10.unitHT)} la pièce)`}</p>}
                <Link href={`/fabrication-a-la-demande/simulation?idee=${r.slug}`} className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-orange-dark hover:underline">Simuler ma marge <ArrowRight size={14} /></Link>
              </li>
            );
          })}
        </ul>
        <div className="mt-16 rounded-3xl bg-orange/15 p-8 sm:p-10">
          <h2 className="max-w-2xl text-3xl font-bold">Une idée, mais pas de fichier ?</h2>
          <p className="mt-3 max-w-[60ch] text-black/75">Le Studio dessine votre fichier de découpe à partir d&apos;un croquis, d&apos;une photo ou d&apos;une description.</p>
          <Link href="/fabrication-a-la-demande/studio" className="btn btn-orange mt-6">Découvrir le Studio <ArrowRight size={16} /></Link>
        </div>
      </div>
    </>
  );
}
