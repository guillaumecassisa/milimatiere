import type { MetadataRoute } from "next";
import { buildSeedCatalog } from "@/lib/catalog/seed";
import { SITE_URL } from "@/lib/data/mode";
import { publishedList } from "@/lib/seo/published";
import { LANDINGS } from "@/lib/seo/landings";
import { FAD_PAGES } from "@/lib/fulfillment/content";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = ["", "/devis", "/decoupe-laser", "/gravure-laser", "/matieres", "/boutique", "/realisations", "/professionnels", "/professionnels/ouverture", "/atelier", "/aide", "/contact", "/blog"];
  return [
    ...pages.map((p) => ({ url: `${SITE_URL}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.7 })),
    ...LANDINGS.map((l) => ({ url: `${SITE_URL}${l.slug}`, changeFrequency: "monthly" as const, priority: 0.9 })),
    { url: `${SITE_URL}/fabrication-a-la-demande`, changeFrequency: "monthly" as const, priority: 0.9 },
    ...["simulation", "tarifs", "idees-de-produits", "studio"].map((s) => ({ url: `${SITE_URL}/fabrication-a-la-demande/${s}`, changeFrequency: "monthly" as const, priority: 0.8 })),
    { url: `${SITE_URL}/fabrication-a-la-demande/demande`, changeFrequency: "yearly" as const, priority: 0.6 },
    ...FAD_PAGES.map((p) => ({ url: `${SITE_URL}/fabrication-a-la-demande/${p.slug}`, changeFrequency: "monthly" as const, priority: 0.8 })),
    ...[...(await publishedList("article")), ...(await publishedList("landing"))].filter((c) => !c.slug.startsWith("/matieres/")).map((c) => ({ url: `${SITE_URL}${c.slug}`, lastModified: c.updated_at, changeFrequency: "monthly" as const, priority: 0.6 })),
    ...buildSeedCatalog().map((m) => ({ url: `${SITE_URL}/matieres/${m.id}`, changeFrequency: "monthly" as const, priority: 0.5 })),
  ];
}
