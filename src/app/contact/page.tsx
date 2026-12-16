import type { Metadata } from "next";
import { ContactForm } from "./form";
import { company } from "@/lib/format";

export const metadata: Metadata = { title: "Contact", description: "Contactez l'atelier Milimatiere : devis sur mesure, question technique, suivi de commande." };

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ sujet?: string; matiere?: string }> }) {
  const sp = await searchParams;
  const c = company();
  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1fr_340px]">
      <div>
        <p className="eyebrow text-kaki">Contact</p>
        <h1 className="mt-3 text-4xl font-bold sm:text-5xl">Parlons de votre projet.</h1>
        <ContactForm defaultCategory={sp.sujet === "devis" ? "devis" : "technique"} material={sp.matiere} />
      </div>
      <aside className="card h-fit space-y-3 p-6 text-sm">
        <p className="font-display text-lg font-bold">MILIMATIERE</p>
        {c.address ? <p>{c.address}</p> : <p className="text-black/45">Adresse de l&apos;atelier : à renseigner.</p>}
        {c.email && <p>{c.email}</p>}
        {c.phone && <p>{c.phone}</p>}
      </aside>
    </div>
  );
}
