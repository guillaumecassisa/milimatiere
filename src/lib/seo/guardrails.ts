// Garde-fous éditoriaux : l'agent ne doit rien affirmer qui ne soit pas vérifiable.
export type ClaimFlag = { level: "block" | "review"; match: string; reason: string };

const RULES: { re: RegExp; level: ClaimFlag["level"]; reason: string }[] = [
  { re: /\b(\d+(?:[.,]\d+)?\s?(?:\/\s?5|étoiles?|avis (?:clients?|positifs?)))/gi, level: "block", reason: "Note ou avis clients : interdit (aucun avis ne doit être inventé)." },
  { re: /\b(témoignage|nos clients (?:disent|adorent)|satisfaction client de)/gi, level: "block", reason: "Témoignage ou satisfaction client non sourcés." },
  { re: /\b(certifi(?:é|ée|cation)|ISO\s?\d{3,5}|label(?:lisé)?|agréé)/gi, level: "review", reason: "Certification ou label : à confirmer avec un justificatif." },
  { re: /\b(garanti(?:e|s)?|sans faute|zéro défaut)\b/gi, level: "review", reason: "Garantie : vérifier que l'engagement est réel et prévu aux CGV." },
  { re: /\b(?:en|sous|livré en)\s?\d+\s?(?:h|heures?|jours?)\b/gi, level: "review", reason: "Délai chiffré : les délais affichés doivent rester estimatifs." },
  { re: /\b(leader|n°\s?1|numéro un|le moins cher|meilleur prix|imbattable)\b/gi, level: "block", reason: "Superlatif commercial non démontrable." },
  { re: /\b\d[\d\s]*(?:[.,]\d+)?\s?€/g, level: "review", reason: "Prix chiffré : le prix réel dépend du configurateur, vérifier ou retirer." },
  { re: /\b\d[\d\s]{2,}\s?(?:clients|pièces (?:produites|livrées)|commandes)\b/gi, level: "block", reason: "Chiffre commercial inventé." },
];

export function checkClaims(text: string): ClaimFlag[] {
  const out: ClaimFlag[] = [];
  for (const r of RULES) for (const m of text.matchAll(r.re)) out.push({ level: r.level, match: m[0].trim(), reason: r.reason });
  return out;
}

export function validateDraft(d: { kind: string; title?: string; meta_description?: string; slug?: string; body_markdown?: string }): string[] {
  const errs: string[] = [];
  if (d.kind !== "plan") {
    if (!d.title || d.title.length < 20 || d.title.length > 65) errs.push("Le titre SEO doit faire entre 20 et 65 caractères.");
    if (!d.meta_description || d.meta_description.length < 110 || d.meta_description.length > 165) errs.push("La meta description doit faire entre 110 et 165 caractères.");
    if (!d.slug || !/^\/[a-z0-9/-]*$/.test(d.slug)) errs.push("Le slug doit être un chemin en minuscules sans accents, commençant par « / ».");
  }
  if ((d.kind === "article" || d.kind === "landing") && (d.body_markdown?.split(/\s+/).length ?? 0) < 350) errs.push("Le contenu doit dépasser 350 mots utiles.");
  return errs;
}

/**
 * Application automatique d'une proposition de l'agent.
 * - off  : tout passe par la validation humaine (par défaut).
 * - meta : seuls les titres et meta descriptions de pages existantes sont appliqués.
 * - all  : métas + nouveaux articles de blog et pages /decoupe-laser/.
 * Dans tous les cas, une proposition qui déclenche le moindre garde-fou (même « à vérifier ») attend un humain.
 */
export type AutoApplyMode = "off" | "meta" | "all";
export const autoApplyMode = (v = process.env.SEO_AUTO_APPLY): AutoApplyMode => (v === "meta" || v === "all" ? v : "off");

export function autoApplyDecision(
  d: { kind: string; slug: string; claims: ClaimFlag[] },
  ctx: { mode: AutoApplyMode; existingPaths: string[]; appliedThisRun: number; maxPerRun?: number },
): { apply: boolean; reason: string } {
  if (ctx.mode === "off") return { apply: false, reason: "Application automatique désactivée." };
  if (d.kind === "plan") return { apply: false, reason: "Un plan éditorial n'est jamais publié." };
  if (d.claims.length) return { apply: false, reason: "Affirmation à vérifier : validation humaine requise." };
  if (ctx.appliedThisRun >= (ctx.maxPerRun ?? 8)) return { apply: false, reason: "Plafond de modifications automatiques par exécution atteint." };
  if (d.kind === "meta") {
    if (!ctx.existingPaths.includes(d.slug)) return { apply: false, reason: "Page inexistante dans le plan du site." };
    if (d.slug.startsWith("/admin") || d.slug.startsWith("/espace-pro")) return { apply: false, reason: "Page privée." };
    return { apply: true, reason: "Titre et description sans affirmation à vérifier." };
  }
  if (ctx.mode !== "all") return { apply: false, reason: "Contenus longs : validation humaine (mode « meta »)." };
  const isNewContent = (d.kind === "article" && d.slug.startsWith("/blog/")) || (d.kind === "landing" && d.slug.startsWith("/decoupe-laser/"));
  if (!isNewContent || (d.kind === "landing" && ctx.existingPaths.includes(d.slug))) return { apply: false, reason: "Une page existante du site n'est jamais remplacée automatiquement." };
  return { apply: true, reason: "Contenu sans affirmation à vérifier." };
}
