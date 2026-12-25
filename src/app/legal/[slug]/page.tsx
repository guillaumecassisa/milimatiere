import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { hasDatabase } from "@/lib/data/mode";
import { db } from "@/lib/data/repo";
import { company } from "@/lib/format";

const PAGES: Record<string, string> = {
  "mentions-legales": "Mentions légales",
  "cgv-particuliers": "Conditions générales de vente — particuliers",
  "cgv-professionnels": "Conditions générales de vente — professionnels",
  confidentialite: "Politique de confidentialité",
  cookies: "Politique de cookies",
  retours: "Conditions de retour",
  livraison: "Conditions de livraison",
  configurateur: "Conditions d'utilisation du configurateur",
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return { title: PAGES[slug] ?? "Informations légales", robots: { index: false } };
}

export default async function LegalPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!PAGES[slug]) notFound();
  let body: string | null = null;
  if (hasDatabase()) {
    // seule une version validée et publiée par Milimatiere est affichée
    const { data } = await db().from("legal_pages").select("body").eq("slug", slug).eq("status", "publie").maybeSingle();
    body = data?.body ?? null;
  }
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <h1 className="mt-3 text-4xl font-bold">{PAGES[slug]}</h1>
      {!body && slug === "mentions-legales" ? <MentionsLegales /> : body ? (
        <article className="mt-8 whitespace-pre-line leading-relaxed text-black/80">{body}</article>
      ) : (
        <div className="card mt-8 p-6 text-black/65">Ce document est en cours de rédaction et de validation. Il sera publié depuis l&apos;administration après validation.</div>
      )}
    </div>
  );
}

/** Mentions légales à partir des seules informations vérifiées ; une version publiée depuis l'administration la remplace. */
function MentionsLegales() {
  const c = company();
  return (
    <div className="mt-8 space-y-6 leading-relaxed text-black/80">
      <section>
        <h2 className="text-xl font-bold">Éditeur du site</h2>
        <p className="mt-2">Le site milimatiere.com est édité par Guillaume Cassisa, entrepreneur individuel (micro-entreprise), sous le nom commercial Milimatiere.</p>
        <p>Mallemort (13370), Bouches-du-Rhône, France.</p>
        {c.siret && <p>SIRET : {c.siret}</p>}
        {c.vat && <p>N° de TVA intracommunautaire : {c.vat}</p>}
        <p>Contact : {c.email ? <>{c.email} ou </> : null}<Link href="/contact" className="underline">formulaire de contact</Link>.</p>
        <p>Directeur de la publication : Guillaume Cassisa.</p>
      </section>
      <section>
        <h2 className="text-xl font-bold">Hébergement</h2>
        <p className="mt-2">Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis — vercel.com.</p>
      </section>
      <section>
        <h2 className="text-xl font-bold">Propriété intellectuelle</h2>
        <p className="mt-2">Les textes, visuels et le logiciel de ce site sont la propriété de Milimatiere, sauf mention contraire. Les fichiers transmis par les clients restent leur propriété et ne servent qu&apos;à la fabrication de leurs commandes.</p>
      </section>
    </div>
  );
}
