import type { Metadata } from "next";
import { withSeo } from "@/lib/seo/meta";
import Link from "next/link";
import { RequestForm } from "./request-form";
import { hasDatabase } from "@/lib/data/mode";

const baseMetadata: Metadata = {
  title: { absolute: "Demande de devis : fabrication à la demande | Milimatiere" },
  description: "Décrivez votre produit, joignez vos fichiers et recevez une étude de faisabilité et un prix pour une fabrication à l'unité ou en série, en marque blanche.",
  alternates: { canonical: "/fabrication-a-la-demande/demande" },
};
export const generateMetadata = () => withSeo("/fabrication-a-la-demande/demande", baseMetadata);

export default function Page() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <nav aria-label="Fil d'Ariane" className="text-sm text-black/65"><Link href="/fabrication-a-la-demande" className="hover:text-orange">Fabrication à la demande</Link> / Demande de devis</nav>
      <h1 className="mt-4 text-4xl font-bold sm:text-5xl">Envoyer mon design</h1>
      <p className="mt-4 max-w-[60ch] text-black/70">L&apos;atelier étudie chaque demande avant de proposer un prix et un délai : rien n&apos;est engagé à l&apos;envoi de ce formulaire.</p>
      <p className="mt-3 max-w-[60ch] text-sm text-black/65">Avant de commencer : <Link href="/fabrication-a-la-demande/sous-traitance-decoupe-laser#preparer-mon-devis" className="font-semibold text-orange-dark underline">la liste des informations utiles</Link>.</p>
      <RequestForm available={hasDatabase()} />
    </div>
  );
}
