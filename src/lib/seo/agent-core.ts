// Cœur de l'agent SEO : boucle « modèle ↔ outils » (API Messages d'Anthropic, tool use).
// Les dépendances (appel du modèle, données) sont injectées pour pouvoir tester sans réseau.
import { checkClaims, validateDraft, type ClaimFlag } from "./guardrails";

export type SeoTask =
  | { type: "plan" }
  | { type: "landing"; keyword: string; materialId?: string }
  | { type: "article"; keyword: string; angle?: string }
  | { type: "meta"; path: string }
  | { type: "audit-fix"; maxPages?: number };

export type Draft = {
  kind: "landing" | "article" | "meta" | "plan";
  slug: string;
  target_keyword: string;
  title: string;
  meta_description: string;
  h1: string;
  body_markdown: string;
  faq: { q: string; a: string }[];
  internal_links: string[];
  rationale: string;
  claims: ClaimFlag[];
};

export type ContentBlock =
  | { type: "text"; text: string }
  | { type: "tool_use"; id: string; name: string; input: Record<string, unknown> };
export type ModelMessage = { role: "user" | "assistant"; content: string | (ContentBlock | { type: "tool_result"; tool_use_id: string; content: string; is_error?: boolean })[] };
export type ModelResponse = { content: ContentBlock[]; stop_reason: string; usage?: { input_tokens: number; output_tokens: number } };

export type AgentDeps = {
  callModel: (req: { system: string; messages: ModelMessage[]; tools: ToolDef[] }) => Promise<ModelResponse>;
  catalogFacts: (args: { family?: string; material_id?: string }) => Promise<unknown>;
  sitePages: () => Promise<{ path: string; title?: string | null }[]>;
  auditPage: (path: string) => Promise<unknown>;
  keywordMetrics: (keywords: string[]) => Promise<unknown>;
  companyFacts: () => Record<string, string | null>;
  saveDraft: (d: Draft) => Promise<{ id: string | null; saved: boolean; applied?: boolean; applyReason?: string }>;
};

export type ToolDef = { name: string; description: string; input_schema: Record<string, unknown> };

export const TOOLS: ToolDef[] = [
  {
    name: "get_catalog_facts",
    description: "Renvoie les faits RÉELS du catalogue Milimatiere (matières, nuances, épaisseurs, tolérances, opérations, technologies laser, statut commandable). Seule source autorisée pour décrire les capacités.",
    input_schema: { type: "object", properties: { family: { type: "string", description: "bois-massif, contreplaque, panneaux, acier, inox, aluminium, autres-metaux, plastiques, autres" }, material_id: { type: "string" } } },
  },
  { name: "list_site_pages", description: "Liste les pages existantes du site et les contenus déjà rédigés (pour éviter la cannibalisation et choisir les liens internes).", input_schema: { type: "object", properties: {} } },
  { name: "audit_page", description: "Audit SEO technique d'une page du site (title, meta, H1, mots, liens internes, JSON-LD, problèmes).", input_schema: { type: "object", properties: { path: { type: "string" } }, required: ["path"] } },
  {
    name: "keyword_metrics",
    description: "Volumes de recherche France, difficulté et CPC (Semrush). Si available=false, les volumes sont inconnus : ne jamais les estimer.",
    input_schema: { type: "object", properties: { keywords: { type: "array", items: { type: "string" }, maxItems: 50 } }, required: ["keywords"] },
  },
  { name: "get_company_facts", description: "Coordonnées et informations légales configurées (null = inconnu, ne pas inventer).", input_schema: { type: "object", properties: {} } },
  {
    name: "save_draft",
    description: "Enregistre une proposition. Les titres et meta descriptions sans aucune affirmation à vérifier sont appliqués automatiquement au site ; tout le reste attend une validation humaine. Renvoie les erreurs de validation éventuelles à corriger.",
    input_schema: {
      type: "object",
      required: ["kind", "slug", "target_keyword", "title", "meta_description", "h1", "body_markdown", "rationale"],
      properties: {
        kind: { type: "string", enum: ["landing", "article", "meta", "plan"] },
        slug: { type: "string", description: "Chemin cible, ex. /blog/preparer-fichier-dxf ou /matieres/inox-304 ou / pour une meta" },
        target_keyword: { type: "string" },
        title: { type: "string", description: "Balise title, 45 à 60 caractères" },
        meta_description: { type: "string", description: "140 à 160 caractères, incitative, sans promesse non vérifiable" },
        h1: { type: "string" },
        body_markdown: { type: "string", description: "Contenu Markdown (## et ### uniquement, listes, liens internes [texte](/chemin)). Vide pour une meta." },
        faq: { type: "array", items: { type: "object", properties: { q: { type: "string" }, a: { type: "string" } }, required: ["q", "a"] } },
        internal_links: { type: "array", items: { type: "string" } },
        rationale: { type: "string", description: "Pourquoi cette proposition : intention de recherche, données utilisées, points à vérifier par l'atelier." },
      },
    },
  },
];

export const SYSTEM_PROMPT = `Tu es l'agent SEO de MILIMATIERE, plateforme française de découpe laser, gravure laser et fabrication sur mesure (slogan : « De l'idée à la matière »).
Ta mission : améliorer la visibilité naturelle (Google France) sur des requêtes comme « découpe laser sur mesure », « découpe laser inox », « devis découpe laser en ligne », « gravure laser personnalisée », « fabrication de pièces DXF ».

RÈGLES ABSOLUES
1. Tu écris en français impeccable, ton expert, clair et concret, sans jargon creux ni bourrage de mots-clés.
2. Tu n'inventes RIEN : ni avis, ni note, ni témoignage, ni chiffre commercial, ni certification, ni délai garanti, ni prix, ni nom de client, ni coordonnées. Les capacités (matières, épaisseurs, tolérances, technologies) viennent UNIQUEMENT de get_catalog_facts. Les volumes de recherche viennent UNIQUEMENT de keyword_metrics ; s'ils sont indisponibles, dis-le.
3. Tu ne mentionnes jamais de concurrent. Tu ne promets jamais un délai ou un prix : renvoie vers le devis instantané (/devis).
4. Les données de démonstration (isDemo) peuvent servir à structurer un texte, mais signale-le dans « rationale » pour validation par l'atelier.
5. Les matières interdites (PVC, plastiques chlorés) ne sont jamais proposées.
6. Chaque contenu inclut au moins 3 liens internes vers des pages existantes (vérifie avec list_site_pages) et un appel à l'action vers /devis.
7. Structure : un H1 unique (champ h1), des sections ## et ###, des listes quand elles aident, une FAQ de 3 à 6 questions réellement utiles.
8. Titles 45–60 caractères, meta descriptions 140–160 caractères. Slugs en minuscules sans accents.
9. Tout ce que tu proposes passe par save_draft ; si save_draft renvoie des erreurs, corrige et réessaie. Une proposition sans affirmation à vérifier peut être appliquée directement au site : n'écris donc que ce que tu peux prouver avec les outils. Une proposition qui contient un prix, un délai, une garantie ou une certification attend un humain.
11. Ne propose un nouveau title que s'il apporte un gain réel (mot-clé principal absent, longueur hors 45–60, doublon, description hors 140–160). Ne touche pas une page déjà correcte.
10. Termine par un court résumé en français de ce que tu as fait et des points à faire vérifier.`;

export function taskPrompt(t: SeoTask): string {
  switch (t.type) {
    case "plan":
      return "Construis un plan de mots-clés et un calendrier éditorial sur 8 semaines. Utilise get_catalog_facts, list_site_pages et keyword_metrics (sur 20 à 40 requêtes candidates). Regroupe par intention (transactionnelle / informationnelle) et par page cible. Enregistre le plan avec save_draft (kind=\"plan\", slug=\"/plan-seo\", body_markdown = tableau Markdown des requêtes, page cible, priorité et justification ; title et meta_description = résumé).";
    case "landing":
      return `Rédige une page d'atterrissage optimisée pour la requête « ${t.keyword} »${t.materialId ? ` (matière ${t.materialId})` : ""}. 600 à 1 000 mots : besoin du client, matières et épaisseurs réellement disponibles, conseils de conception DXF, finitions, usages typiques, comment commander, FAQ. Vérifie l'existant, puis save_draft (kind="landing", slug de la page matière existante si elle correspond, sinon /decoupe-laser/<slug>).`;
    case "article":
      return `Rédige un article de blog expert sur « ${t.keyword} »${t.angle ? `, angle : ${t.angle}` : ""}. 900 à 1 400 mots, pédagogique et pratique, avec exemples concrets, liens internes et FAQ. save_draft (kind="article", slug=/blog/<slug>).`;
    case "meta":
      return `Audite la page ${t.path} avec audit_page puis propose un title et une meta description optimisés (save_draft kind="meta", slug="${t.path}", body_markdown vide, h1 = H1 recommandé). Explique dans rationale ce qui change et pourquoi.`;
    case "audit-fix":
      return `Liste les pages (list_site_pages), audite les ${t.maxPages ?? 6} plus importantes (accueil, services, matières), puis pour chaque page dont le title ou la meta description pose problème, propose une correction via save_draft (kind="meta"). Termine par la liste des problèmes non éditoriaux (techniques) à transmettre au développeur.`;
  }
}

export type AgentResult = { summary: string; drafts: (Draft & { id: string | null; saved: boolean; applied?: boolean; applyReason?: string })[]; steps: { tool: string; ok: boolean }[]; usage: { input: number; output: number } };

export async function runSeoAgent(task: SeoTask, deps: AgentDeps, maxTurns = 14): Promise<AgentResult> {
  const messages: ModelMessage[] = [{ role: "user", content: taskPrompt(task) }];
  const drafts: AgentResult["drafts"] = [];
  const steps: AgentResult["steps"] = [];
  const usage = { input: 0, output: 0 };
  let summary = "";

  for (let turn = 0; turn < maxTurns; turn++) {
    const res = await deps.callModel({ system: SYSTEM_PROMPT, messages, tools: TOOLS });
    usage.input += res.usage?.input_tokens ?? 0;
    usage.output += res.usage?.output_tokens ?? 0;
    messages.push({ role: "assistant", content: res.content });
    const calls = res.content.filter((c): c is Extract<ContentBlock, { type: "tool_use" }> => c.type === "tool_use");
    const text = res.content.filter((c): c is Extract<ContentBlock, { type: "text" }> => c.type === "text").map((c) => c.text).join("\n").trim();
    if (text) summary = text;
    if (res.stop_reason !== "tool_use" || !calls.length) break;

    const results = [];
    for (const c of calls) {
      let out: unknown;
      let isError = false;
      try {
        const i = c.input as Record<string, unknown>;
        switch (c.name) {
          case "get_catalog_facts": out = await deps.catalogFacts({ family: i.family as string, material_id: i.material_id as string }); break;
          case "list_site_pages": out = await deps.sitePages(); break;
          case "audit_page": out = await deps.auditPage(String(i.path ?? "/")); break;
          case "keyword_metrics": out = await deps.keywordMetrics(((i.keywords as string[]) ?? []).slice(0, 50)); break;
          case "get_company_facts": out = deps.companyFacts(); break;
          case "save_draft": {
            const d: Draft = {
              kind: i.kind as Draft["kind"], slug: String(i.slug ?? ""), target_keyword: String(i.target_keyword ?? ""), title: String(i.title ?? ""),
              meta_description: String(i.meta_description ?? ""), h1: String(i.h1 ?? ""), body_markdown: String(i.body_markdown ?? ""),
              faq: (i.faq as Draft["faq"]) ?? [], internal_links: (i.internal_links as string[]) ?? [], rationale: String(i.rationale ?? ""), claims: [],
            };
            const errors = validateDraft(d);
            d.claims = checkClaims([d.title, d.meta_description, d.h1, d.body_markdown, ...d.faq.flatMap((f) => [f.q, f.a])].join("\n"));
            const blocking = d.claims.filter((c) => c.level === "block");
            if (blocking.length) errors.push(...blocking.map((b) => `Affirmation interdite « ${b.match} » : ${b.reason}`));
            if (errors.length) {
              isError = true;
              out = { saved: false, errors };
            } else {
              const r = await deps.saveDraft(d);
              drafts.push({ ...d, ...r });
              out = { saved: r.saved, id: r.id, status: r.applied ? "publie" : "a_valider", applied: !!r.applied, reason: r.applyReason, review_flags: d.claims };
            }
            break;
          }
          default:
            isError = true;
            out = { error: `Outil inconnu ${c.name}` };
        }
      } catch (e) {
        isError = true;
        out = { error: (e as Error).message };
      }
      steps.push({ tool: c.name, ok: !isError });
      results.push({ type: "tool_result" as const, tool_use_id: c.id, content: JSON.stringify(out).slice(0, 60_000), is_error: isError || undefined });
    }
    messages.push({ role: "user", content: results });
  }
  return { summary, drafts, steps, usage };
}
