// Audit SEO technique : analyse le HTML réellement servi par la plateforme.
// Aucune dépendance externe ; exécuté côté serveur (admin ou tâche planifiée).

export type SeoIssue = { severity: "error" | "warning" | "info"; code: string; message: string };
export type PageAudit = {
  url: string;
  status: number;
  title: string | null;
  titleLength: number;
  description: string | null;
  descriptionLength: number;
  h1: string[];
  h2Count: number;
  canonical: string | null;
  robots: string | null;
  ogTitle: boolean;
  jsonLdTypes: string[];
  wordCount: number;
  internalLinks: number;
  imagesWithoutAlt: number;
  lang: string | null;
  issues: SeoIssue[];
  score: number; // 0..100
};

const decode = (s: string) =>
  s.replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ");
const strip = (s: string) => decode(s.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
const meta = (html: string, attr: "name" | "property", key: string) => {
  const re = new RegExp(`<meta[^>]+${attr}=["']${key}["'][^>]*>`, "i");
  const tag = html.match(re)?.[0];
  return tag ? decode(tag.match(/content=["']([^"']*)["']/i)?.[1] ?? "") : null;
};

export function auditHtml(url: string, status: number, html: string, siteOrigin: string): PageAudit {
  const issues: SeoIssue[] = [];
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  const t = title ? strip(title) : null;
  const description = meta(html, "name", "description");
  const h1 = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) => strip(m[1]));
  const h2Count = (html.match(/<h2[\s>]/gi) ?? []).length;
  const canonical = html.match(/<link[^>]+rel=["']canonical["'][^>]*href=["']([^"']+)["']/i)?.[1] ?? null;
  const robots = meta(html, "name", "robots");
  const lang = html.match(/<html[^>]+lang=["']([^"']+)["']/i)?.[1] ?? null;
  const jsonLdTypes: string[] = [];
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const j = JSON.parse(m[1]);
      for (const it of Array.isArray(j) ? j : j["@graph"] ?? [j]) if (it["@type"]) jsonLdTypes.push(String(it["@type"]));
    } catch {
      issues.push({ severity: "error", code: "JSONLD_INVALID", message: "Bloc de données structurées JSON-LD invalide." });
    }
  }
  const main = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? html;
  const text = strip(main.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " "));
  const wordCount = text ? text.split(" ").length : 0;
  const links = [...main.matchAll(/<a[^>]+href=["']([^"']+)["']/gi)].map((m) => m[1]);
  const internalLinks = links.filter((h) => h.startsWith("/") || h.startsWith(siteOrigin)).length;
  const imagesWithoutAlt = [...html.matchAll(/<img\b[^>]*>/gi)].filter((m) => !/\balt=["'][^"']+["']/i.test(m[0])).length;

  if (status >= 400) issues.push({ severity: "error", code: "HTTP", message: `La page répond ${status}.` });
  if (!t) issues.push({ severity: "error", code: "TITLE_MISSING", message: "Balise <title> absente." });
  else if (t.length < 30) issues.push({ severity: "warning", code: "TITLE_SHORT", message: `Titre court (${t.length} caractères, viser 45–60).` });
  else if (t.length > 65) issues.push({ severity: "warning", code: "TITLE_LONG", message: `Titre long (${t.length} caractères), risque de troncature au-delà de ~60.` });
  if (!description) issues.push({ severity: "error", code: "DESC_MISSING", message: "Meta description absente." });
  else if (description.length < 110) issues.push({ severity: "warning", code: "DESC_SHORT", message: `Meta description courte (${description.length} caractères, viser 140–160).` });
  else if (description.length > 165) issues.push({ severity: "warning", code: "DESC_LONG", message: `Meta description longue (${description.length} caractères).` });
  if (h1.length === 0) issues.push({ severity: "error", code: "H1_MISSING", message: "Aucun titre H1." });
  if (h1.length > 1) issues.push({ severity: "warning", code: "H1_MULTIPLE", message: `${h1.length} titres H1 sur la page.` });
  if (!canonical) issues.push({ severity: "warning", code: "CANONICAL", message: "Pas d'URL canonique déclarée." });
  if (robots && /noindex/i.test(robots)) issues.push({ severity: "info", code: "NOINDEX", message: "Page exclue de l'indexation (noindex)." });
  if (!jsonLdTypes.length) issues.push({ severity: "info", code: "JSONLD_NONE", message: "Aucune donnée structurée (JSON-LD)." });
  if (wordCount < 250) issues.push({ severity: "warning", code: "THIN", message: `Contenu léger (${wordCount} mots) : viser 400+ mots utiles sur une page de service.` });
  if (internalLinks < 3) issues.push({ severity: "warning", code: "LINKS", message: `Peu de liens internes dans le contenu (${internalLinks}).` });
  if (imagesWithoutAlt) issues.push({ severity: "warning", code: "ALT", message: `${imagesWithoutAlt} image(s) sans texte alternatif.` });
  if (!lang) issues.push({ severity: "warning", code: "LANG", message: "Attribut lang absent." });
  if (!meta(html, "property", "og:title")) issues.push({ severity: "info", code: "OG", message: "Pas de balises Open Graph (partage réseaux sociaux)." });

  const penalty = issues.reduce((s, i) => s + (i.severity === "error" ? 18 : i.severity === "warning" ? 7 : 2), 0);
  return {
    url, status, title: t, titleLength: t?.length ?? 0, description, descriptionLength: description?.length ?? 0, h1, h2Count, canonical, robots,
    ogTitle: !!meta(html, "property", "og:title"), jsonLdTypes, wordCount, internalLinks, imagesWithoutAlt, lang, issues, score: Math.max(0, 100 - penalty),
  };
}

/** Audit de toutes les URL du sitemap (limite configurable). */
export async function auditSite(origin: string, limit = 40): Promise<{ pages: PageAudit[]; score: number; duplicates: { titles: string[][]; descriptions: string[][] } }> {
  const sm = await fetch(`${origin}/sitemap.xml`, { cache: "no-store" }).then((r) => r.text());
  const urls = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(/^https?:\/\/[^/]+/, origin)).slice(0, limit);
  const pages: PageAudit[] = [];
  for (let i = 0; i < urls.length; i += 6) {
    const batch = await Promise.all(
      urls.slice(i, i + 6).map(async (u) => {
        try {
          const r = await fetch(u, { cache: "no-store", headers: { "User-Agent": "Milimatiere-SEO-Agent" } });
          return auditHtml(u, r.status, await r.text(), origin);
        } catch {
          return auditHtml(u, 599, "", origin);
        }
      }),
    );
    pages.push(...batch);
  }
  const group = (key: (p: PageAudit) => string | null) => {
    const m = new Map<string, string[]>();
    for (const p of pages) {
      const k = key(p);
      if (k) m.set(k, [...(m.get(k) ?? []), p.url]);
    }
    return [...m.values()].filter((v) => v.length > 1);
  };
  const duplicates = { titles: group((p) => p.title), descriptions: group((p) => p.description) };
  for (const d of duplicates.titles) for (const p of pages) if (d.includes(p.url)) p.issues.push({ severity: "warning", code: "TITLE_DUP", message: `Titre identique à ${d.length - 1} autre(s) page(s).` });
  const score = pages.length ? Math.round(pages.reduce((s, p) => s + p.score, 0) / pages.length) : 0;
  return { pages, score, duplicates };
}
