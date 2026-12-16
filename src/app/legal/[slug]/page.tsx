import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasDatabase } from "@/lib/data/mode";
import { db } from "@/lib/data/repo";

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
      <p className="eyebrow text-kaki">Informations</p>
      <h1 className="mt-3 text-4xl font-bold">{PAGES[slug]}</h1>
      {body ? (
        <article className="mt-8 whitespace-pre-line leading-relaxed text-black/80">{body}</article>
      ) : (
        <div className="card mt-8 p-6 text-black/65">Ce document est en cours de rédaction et de validation. Il sera publié depuis l&apos;administration après validation.</div>
      )}
    </div>
  );
}
