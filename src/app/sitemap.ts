import type { MetadataRoute } from "next";
import { buildSeedCatalog } from "@/lib/catalog/seed";
import { SITE_URL } from "@/lib/data/mode";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/devis", "/decoupe-laser", "/gravure-laser", "/matieres", "/boutique", "/realisations", "/professionnels", "/professionnels/ouverture", "/atelier", "/aide", "/contact"];
  return [
    ...pages.map((p) => ({ url: `${SITE_URL}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.7 })),
    ...buildSeedCatalog().map((m) => ({ url: `${SITE_URL}/matieres/${m.id}`, changeFrequency: "monthly" as const, priority: 0.5 })),
  ];
}
