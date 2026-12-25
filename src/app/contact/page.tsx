import type { Metadata } from "next";
import { withSeo } from "@/lib/seo/meta";
import { ContactForm } from "./form";
import { company } from "@/lib/format";
import { hasDatabase } from "@/lib/data/mode";

const baseMetadata: Metadata = { title: { absolute: "Contact et devis sur mesure en découpe laser | Milimatiere" }, description: "Contactez l'atelier Milimatiere pour un devis de découpe laser sur mesure, une question technique sur votre fichier DXF ou le suivi de votre commande.", alternates: { canonical: "/contact" } };
export const generateMetadata = () => withSeo("/contact", baseMetadata);

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ sujet?: string; matiere?: string }> }) {
  const sp = await searchParams;
  const c = company();
  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1fr_340px]">
      <div>
        <p className="eyebrow text-kaki">Contact</p>
        <h1 className="mt-3 text-4xl font-bold sm:text-5xl">Parlons de votre projet.</h1>
        {!hasDatabase() && <p role="status" className="mt-6 rounded-xl bg-orange/10 px-4 py-3 text-sm text-orange-dark">La messagerie en ligne n&apos;est pas encore ouverte : la mise en service est en cours.</p>}
        <ContactForm available={hasDatabase()} defaultCategory={sp.sujet === "devis" ? "devis" : "technique"} material={sp.matiere} />
      </div>
      <aside className="card h-fit space-y-3 p-6 text-sm">
        <p className="font-display text-lg font-bold">MILIMATIERE</p>
        {c.address ? <p>{c.address}</p> : <p>Atelier à Mallemort (13370), Bouches-du-Rhône.</p>}
        {c.email && <p>{c.email}</p>}
        {c.phone && <p>{c.phone}</p>}
      </aside>
    </div>
  );
}
