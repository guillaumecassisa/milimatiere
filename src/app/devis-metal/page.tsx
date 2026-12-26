import type { Metadata } from "next";
import Link from "next/link";
import { withSeo } from "@/lib/seo/meta";
import { hasDatabase } from "@/lib/data/mode";
import { MetalQuoteForm } from "./metal-form";

const baseMetadata: Metadata = {
  title: { absolute: "Demande de devis découpe laser métal | Milimatiere" },
  description: "Envoyez votre plan et la nuance, l'épaisseur et la quantité de vos pièces en inox, acier ou aluminium : chaque demande est étudiée avant un devis ferme.",
  alternates: { canonical: "/devis-metal" },
};
export const generateMetadata = () => withSeo("/devis-metal", baseMetadata);
const MATERIALS = ["Inox", "Acier", "Aluminium", "Laiton", "Cuivre"];

export default async function Page({ searchParams }: { searchParams: Promise<{ matiere?: string }> }) {
  const m = (await searchParams).matiere;
  const material = MATERIALS.find((x) => x.toLowerCase() === m?.toLowerCase()) ?? "";
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <nav aria-label="Fil d'Ariane" className="text-sm text-black/65"><Link href="/" className="hover:text-orange">Accueil</Link>{material === "Inox" && <> / <Link href="/decoupe-laser-inox" className="hover:text-orange">Découpe laser inox</Link></>} / Devis métal</nav>
      <h1 className="mt-4 text-4xl font-bold sm:text-5xl">Demande de devis métal</h1>
      <p className="mt-4 max-w-[60ch] text-black/70">Les pièces en métal sont étudiées une par une : vous recevez un devis ferme ou une question si une information manque. Il n&apos;y a pas de prix en ligne pour le métal, et rien n&apos;est engagé à l&apos;envoi.</p>
      <MetalQuoteForm material={material} available={hasDatabase()} />
    </div>
  );
}
