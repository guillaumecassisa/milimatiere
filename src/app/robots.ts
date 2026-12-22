import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { SITE_URL } from "@/lib/data/mode";

export const dynamic = "force-dynamic";

/** Indexation : en production, ou si ALLOW_INDEXING=1, et seulement sur le domaine officiel (NEXT_PUBLIC_SITE_URL). */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const host = (await headers()).get("host") ?? "";
  let canonicalHost = "";
  try { canonicalHost = new URL(SITE_URL).host; } catch {}
  const enabled = process.env.APP_ENV === "production" || process.env.ALLOW_INDEXING === "1";
  const open = enabled && !!canonicalHost && host === canonicalHost;
  return {
    rules: open ? { userAgent: "*", allow: "/", disallow: ["/admin", "/compte", "/espace-pro", "/api", "/panier", "/paiement"] } : { userAgent: "*", disallow: "/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
