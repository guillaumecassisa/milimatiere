import type { Metadata } from "next";
import { withSeo } from "@/lib/seo/meta";
import { JsonLd, breadcrumbJsonLd } from "@/components/json-ld";
import { SellerNav } from "@/components/fabrication/seller-nav";
import { MarginSimulator } from "@/components/fabrication/margin-simulator";
import { ideaBySlug } from "@/lib/fulfillment/ideas";

const baseMetadata: Metadata = {
  title: { absolute: "Simulateur de marge : objets en bois découpés et gravés au laser | Milimatiere" },
  description: "Déposez votre fichier SVG ou DXF, choisissez l'essence de bois et votre prix de vente : le prix de fabrication réel et votre marge par vente s'affichent tout de suite, sans compte.",
  alternates: { canonical: "/fabrication-a-la-demande/simulation" },
};
export const generateMetadata = () => withSeo("/fabrication-a-la-demande/simulation", baseMetadata);

export default async function Page({ searchParams }: { searchParams: Promise<{ idee?: string }> }) {
  const idea = ideaBySlug((await searchParams).idee);
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([["Accueil", "/"], ["Fabrication à la demande", "/fabrication-a-la-demande"], ["Simulateur de marge", "/fabrication-a-la-demande/simulation"]])} />
      <SellerNav current="/fabrication-a-la-demande/simulation" />
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <h1 className="max-w-3xl text-4xl font-bold sm:text-5xl">Combien gagnez-vous par vente ?</h1>
        <p className="mt-4 max-w-[60ch] text-lg text-black/70">{idea ? `${idea.name} : ${idea.dims}. ` : ""}Déposez votre fichier ou choisissez une forme, indiquez votre prix de vente : le prix de fabrication vient de notre moteur de devis, sans compte ni engagement.</p>
        <div className="mt-10"><MarginSimulator key={idea?.slug ?? "libre"} initialShape={idea?.shape} initialMaterial={idea?.materialId} initialThickness={idea?.thickness} /></div>
      </div>
    </>
  );
}
