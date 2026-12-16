import { runSeoAgent, type AgentDeps, type ModelResponse } from "../src/lib/seo/agent-core.ts";
import { auditHtml } from "../src/lib/seo/audit.ts";
import { checkClaims } from "../src/lib/seo/guardrails.ts";
let fail = 0;
const ok = (l: string, c: boolean, i = "") => { if (!c) fail++; console.log(`${c ? "OK " : "KO "} ${l} ${i}`); };
const long = Array(420).fill("matière").join(" ") + " [devis](/devis) [inox](/matieres/inox-304) [aide](/aide)";
const good = { kind: "article", slug: "/blog/preparer-fichier-dxf", target_keyword: "préparer fichier dxf découpe laser", title: "Préparer un fichier DXF pour la découpe laser : le guide", meta_description: "Échelle, unités, contours fermés, doublons, textes vectorisés : les règles pour un fichier DXF fabricable du premier coup, avec devis instantané en ligne.", h1: "Préparer son fichier DXF", body_markdown: long, faq: [{ q: "Quel format ?", a: "Le DXF." }], rationale: "test" };
// scénario : outils → brouillon refusé (avis inventé) → corrigé → fin
const script: ModelResponse[] = [
  { stop_reason: "tool_use", content: [{ type: "tool_use", id: "1", name: "get_catalog_facts", input: { family: "inox" } }, { type: "tool_use", id: "2", name: "keyword_metrics", input: { keywords: ["découpe laser inox"] } }] },
  { stop_reason: "tool_use", content: [{ type: "tool_use", id: "3", name: "save_draft", input: { ...good, body_markdown: long + " Nos clients nous donnent 4,9/5 étoiles." } }] },
  { stop_reason: "tool_use", content: [{ type: "tool_use", id: "4", name: "save_draft", input: good }] },
  { stop_reason: "end_turn", content: [{ type: "text", text: "Article proposé, à valider." }] },
];
const seen: string[] = [];
let i = 0;
const deps: AgentDeps = {
  callModel: async (req) => { if (i > 0) { const last = req.messages[req.messages.length - 1]; seen.push(JSON.stringify(last.content)); } return script[i++]; },
  catalogFacts: async () => ({ materials: [{ id: "inox-304", thicknesses_mm: [1, 2] }] }),
  sitePages: async () => [{ path: "/" }],
  auditPage: async () => ({}),
  keywordMetrics: async (k) => ({ available: false, rows: k.map((x) => ({ keyword: x, volume: null })) }),
  companyFacts: () => ({ legal: null }),
  saveDraft: async () => ({ id: "d1", saved: true }),
};
const r = await runSeoAgent({ type: "article", keyword: "préparer fichier dxf" }, deps);
ok("boucle complète", i === 4);
ok("brouillon avec faux avis refusé", seen[1].includes("Affirmation interdite"));
ok("brouillon conforme enregistré", r.drafts.length === 1 && r.drafts[0].id === "d1");
ok("résumé", r.summary === "Article proposé, à valider.");
ok("étapes tracées", r.steps.map((s) => s.ok).join() === "true,true,false,true");
ok("volumes non inventés transmis", seen[0].includes('volume') && seen[0].includes('null'));
ok("garde-fou délai", checkClaims("Livré en 48h garanti").some((c) => c.level === "review"));
ok("garde-fou leader", checkClaims("le leader de la découpe").some((c) => c.level === "block"));
const a = auditHtml("http://x/", 200, `<html lang="fr"><head><title>Court</title></head><body><main><h1>A</h1><h1>B</h1><p>peu</p></main></body></html>`, "http://x");
ok("audit détecte défauts", ["TITLE_SHORT", "DESC_MISSING", "H1_MULTIPLE", "THIN", "CANONICAL"].every((c) => a.issues.some((x) => x.code === c)), `score ${a.score}`);
console.log(fail ? `\n${fail} ÉCHEC(S)` : "\nTous les tests de l'agent SEO passent");
process.exit(fail ? 1 : 0);
