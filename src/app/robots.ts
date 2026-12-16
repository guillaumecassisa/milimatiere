import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/data/mode";

export default function robots(): MetadataRoute.Robots {
  const prod = process.env.APP_ENV === "production";
  return { rules: prod ? { userAgent: "*", allow: "/", disallow: ["/admin", "/compte", "/api", "/panier", "/paiement"] } : { userAgent: "*", disallow: "/" }, sitemap: `${SITE_URL}/sitemap.xml` };
}
