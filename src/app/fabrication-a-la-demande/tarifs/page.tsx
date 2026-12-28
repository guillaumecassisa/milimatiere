import type { Metadata } from "next";
import { withSeo } from "@/lib/seo/meta";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { JsonLd, breadcrumbJsonLd, faqJsonLd } from "@/components/json-ld";
import { Faq } from "@/components/faq";
import { SellerNav } from "@/components/fabrication/seller-nav";
import { PriceTable } from "@/components/fabrication/price-table";
import { priceIdeas } from "@/lib/fulfillment/price-examples";
import { eur } from "@/lib/format";

const baseMetadata: Metadata = {
  title: { absolute: "Tarifs découpe et gravure laser bois à la pièce pour vendeurs | Milimatiere" },
  description: "Prix estimatifs de découpe laser bois à l'unité et en série : porte-clés, dessous de verre, plaques, décorations. Prix effectif par pièce affiché pour chaque quantité, minimum de commande compris.",
  alternates: { canonical: "/fabrication-a-la-demande/tarifs" },
};
export const generateMetadata = () => withSeo("/fabrication-a-la-demande/tarifs", baseMetadata);
export const revalidate = 3600;

const FAQ = [
  { q: "Le prix par pièce baisse-t-il toujours avec la quantité ?", a: "Souvent, parce que la préparation est répartie sur toute la commande, mais pas toujours : pour les grandes pièces, la consommation de planche peut faire varier le prix d'un palier à l'autre. Le prix est donc affiché pour chaque quantité." },
  { q: "Que comprend le prix ?", a: "La matière, la découpe, la préparation et la manutention. La gravure s'ajoute selon sa surface et sa longueur de tracé. La livraison est calculée à part selon le colis et la destination." },
  { q: "Et les références que je commande souvent ?", a: "Une fois validée, une référence reçoit son propre tarif par palier de quantité, avec la personnalisation et le conditionnement. Vous la commandez ensuite sans repasser par un devis." },
  { q: "Les autres matières ?", a: "Les bois massifs de 1 à 4 mm, jusqu'au format A3, ont un prix immédiat. Les métaux, le plexiglas et les grands formats sont chiffrés sur devis." },
];

export default async function Page() {
  const { rows, minOrderHT, estimate } = await priceIdeas();
  return (
    <>
      <JsonLd data={[breadcrumbJsonLd([["Accueil", "/"], ["Fabrication à la demande", "/fabrication-a-la-demande"], ["Tarifs", "/fabrication-a-la-demande/tarifs"]]), faqJsonLd(FAQ)]} />
      <SellerNav current="/fabrication-a-la-demande/tarifs" />
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <h1 className="max-w-3xl text-4xl font-bold sm:text-5xl">Le prix effectif de vos pièces, selon la quantité</h1>
        <p className="mt-4 max-w-[62ch] text-lg text-black/70">Pas d&apos;abonnement ni de frais d&apos;ouverture : vous payez les pièces commandées. Les prix ci-dessous sont calculés à l&apos;instant par le même moteur que nos devis en ligne.</p>
        <div className="mt-10"><PriceTable rows={rows} minOrderHT={minOrderHT} estimate={estimate} /></div>
        <div className="mt-12 grid gap-x-10 gap-y-6 md:grid-cols-3">
          <div className="border-t-2 border-anthracite pt-4"><h2 className="text-xl font-bold">Minimum par commande</h2><p className="mt-1 text-black/70">{eur(minOrderHT)} HT de pièces, hors livraison. Regrouper plusieurs ventes dans une commande le fait vite disparaître.</p></div>
          <div className="border-t-2 border-anthracite pt-4"><h2 className="text-xl font-bold">Bois de l&apos;atelier</h2><p className="mt-1 text-black/70">Dix essences massives, de 1 à 4 mm d&apos;épaisseur, jusqu&apos;au format A3 (420 × 297 mm).</p></div>
          <div className="border-t-2 border-anthracite pt-4"><h2 className="text-xl font-bold">Votre fichier, votre prix</h2><p className="mt-1 text-black/70">Le tableau donne des repères : déposez votre propre fichier pour obtenir son prix exact.</p></div>
        </div>
        <div className="mt-10 flex flex-wrap gap-3"><Link href="/fabrication-a-la-demande/simulation" className="btn btn-orange">Déposer mon fichier <ArrowRight size={16} /></Link><Link href="/fabrication-a-la-demande/idees-de-produits" className="btn btn-ghost">Voir les idées de produits</Link></div>
        <section className="mt-16 max-w-4xl"><h2 className="text-3xl font-bold">Questions sur les prix</h2><div className="mt-6"><Faq items={FAQ.map((f) => ({ ...f, cat: "" }))} /></div></section>
      </div>
    </>
  );
}
