import type { Metadata } from "next";
import { withSeo } from "@/lib/seo/meta";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { JsonLd, breadcrumbJsonLd, serviceJsonLd } from "@/components/json-ld";
import { SellerNav } from "@/components/fabrication/seller-nav";

const DESC = "Vous avez une idée d'objet en bois mais pas de fichier : à partir d'un croquis, d'une photo ou d'une description, l'atelier dessine le fichier de découpe et de gravure, sur devis.";
const baseMetadata: Metadata = {
  title: { absolute: "Studio : création de fichier de découpe laser bois sur mesure | Milimatiere" },
  description: DESC,
  alternates: { canonical: "/fabrication-a-la-demande/studio" },
};
export const generateMetadata = () => withSeo("/fabrication-a-la-demande/studio", baseMetadata);

const STEPS: [string, string][] = [
  ["Votre idée", "Un croquis sur papier, une photo d'un objet, une capture d'écran ou quelques lignes de description, avec les dimensions souhaitées."],
  ["Le devis de création", "Nous vous disons ce qui est réalisable en bois découpé et gravé, et le prix du dessin, avant de commencer."],
  ["Le fichier", "Nous dessinons un fichier vectoriel prêt pour le laser, avec la découpe et la gravure séparées, et les zones de personnalisation si besoin."],
  ["Le prototype", "Une première pièce pour valider le rendu, puis la référence rejoint votre catalogue et se commande à l'unité."],
];

export default function Page() {
  return (
    <>
      <JsonLd data={[serviceJsonLd("Création de fichier de découpe laser", DESC, "/fabrication-a-la-demande/studio"), breadcrumbJsonLd([["Accueil", "/"], ["Fabrication à la demande", "/fabrication-a-la-demande"], ["Studio", "/fabrication-a-la-demande/studio"]])]} />
      <SellerNav current="/fabrication-a-la-demande/studio" />
      <section className="bg-kaki-dark text-cream">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20">
          <p className="font-semibold text-orange">Studio</p>
          <h1 className="mt-2 max-w-3xl text-4xl font-bold leading-[1.05] sm:text-6xl">Pas de fichier ? On le dessine pour vous.</h1>
          <p className="mt-6 max-w-[60ch] text-lg text-cream/80">Décrivez l&apos;objet que vous voulez vendre. Nous préparons le fichier de découpe et de gravure, prêt à produire.</p>
          <Link href="/fabrication-a-la-demande/demande" className="btn btn-orange mt-8">Décrire mon idée <ArrowRight size={16} /></Link>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <h2 className="text-3xl font-bold sm:text-4xl">Comment ça se passe</h2>
        <ol className="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(([t, d], i) => <li key={t} className="border-t-2 border-anthracite pt-4"><p className="font-display text-xl font-bold"><span className="tabular text-black/65">{i + 1}.</span> {t}</p><p className="mt-1 text-black/70">{d}</p></li>)}
        </ol>
      </section>
      <section className="bg-sand">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 md:grid-cols-2">
          <div><h2 className="text-2xl font-bold">Ce que nous dessinons</h2><p className="mt-3 max-w-[56ch] text-black/75">Silhouettes, lettrages, porte-clés, plaques, décorations, boîtes et pièces à assembler en bois de 1 à 4 mm, jusqu&apos;au format A3.</p></div>
          <div><h2 className="text-2xl font-bold">Ce que nous ne faisons pas</h2><p className="mt-3 max-w-[56ch] text-black/75">Reproduire un logo, un personnage ou un dessin dont vous n&apos;avez pas les droits. Vous confirmez détenir les droits sur ce que vous nous transmettez.</p></div>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="rounded-3xl bg-orange/15 p-8 sm:p-12">
          <h2 className="max-w-2xl text-3xl font-bold sm:text-4xl">Envoyez votre croquis.</h2>
          <p className="mt-3 max-w-[60ch] text-black/75">Joignez une photo ou un dessin et précisez les dimensions : l&apos;étude et le devis de création ne vous engagent à rien.</p>
          <Link href="/fabrication-a-la-demande/demande" className="btn btn-orange mt-6">Décrire mon idée <ArrowRight size={16} /></Link>
        </div>
      </section>
    </>
  );
}
