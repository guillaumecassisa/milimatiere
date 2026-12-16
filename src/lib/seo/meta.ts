import "server-only";
import type { Metadata } from "next";
import { hasDatabase } from "../data/mode";
import { db } from "../data/repo";

/**
 * Métadonnées d'une page : valeurs par défaut du code, remplacées par une proposition
 * de l'agent SEO uniquement si elle a été validée et publiée dans le back-office.
 */
export async function seoMeta(path: string, fallback: { title: string; description: string }): Promise<Metadata> {
  let { title, description } = fallback;
  if (hasDatabase()) {
    try {
      const { data } = await db().from("seo_drafts").select("title, meta_description").eq("kind", "meta").eq("slug", path).eq("status", "publie").order("published_at", { ascending: false }).limit(1).maybeSingle();
      if (data?.title) title = data.title;
      if (data?.meta_description) description = data.meta_description;
    } catch {
      /* table absente : valeurs par défaut */
    }
  }
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: "Milimatiere", locale: "fr_FR", type: "website" },
  };
}
