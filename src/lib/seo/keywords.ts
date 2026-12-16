import type { Material } from "../pricing/types";

// Matrice de mots-clés candidats construite à partir du catalogue réel.
// Les volumes ne sont JAMAIS estimés : ils viennent de Semrush si la clé est configurée.

export type KeywordCandidate = { keyword: string; intent: "transactionnel" | "informationnel"; target: string; volume: number | null; difficulty: number | null; cpc: number | null };

const FAMILY_TERMS: Record<string, string[]> = {
  "bois-massif": ["bois"], contreplaque: ["contreplaqué"], panneaux: ["mdf"], acier: ["acier", "tôle acier"], inox: ["inox"],
  aluminium: ["aluminium", "alu"], "autres-metaux": ["laiton", "cuivre"], plastiques: ["plexiglas", "pmma", "acrylique"], autres: ["cuir", "carton"],
};

export function candidateKeywords(materials: Material[]): KeywordCandidate[] {
  const out = new Map<string, KeywordCandidate>();
  const add = (keyword: string, intent: KeywordCandidate["intent"], target: string) => out.set(keyword, { keyword, intent, target, volume: null, difficulty: null, cpc: null });
  ["découpe laser sur mesure", "découpe laser en ligne", "devis découpe laser en ligne", "fabrication de pièces dxf", "découpe laser professionnelle", "découpe laser tôle"].forEach((k) => add(k, "transactionnel", "/decoupe-laser"));
  ["gravure laser personnalisée", "gravure laser sur bois", "gravure laser métal", "plaque gravée personnalisée"].forEach((k) => add(k, "transactionnel", "/gravure-laser"));
  for (const [fam, terms] of Object.entries(FAMILY_TERMS)) {
    if (!materials.some((m) => m.family === fam)) continue;
    for (const t of terms) add(`découpe laser ${t}`, "transactionnel", `/matieres#${fam}`);
  }
  for (const m of materials.filter((x) => x.operations.includes("cut"))) {
    const n = m.name.toLowerCase();
    if (/inox \d|aluminium \d|acier s\d|contreplaqué (peuplier|bouleau)|pmma|mdf standard|laiton|corten/.test(n)) add(`découpe laser ${n.replace(" standard", "")}`, "transactionnel", `/matieres/${m.id}`);
  }
  ["comment préparer un fichier dxf pour la découpe laser", "épaisseur maximale découpe laser", "différence laser co2 et laser fibre", "tolérance découpe laser", "quel bois pour la découpe laser", "plexiglas coulé ou extrudé"].forEach((k) => add(k, "informationnel", "/blog"));
  return [...out.values()];
}

/** Enrichissement par l'API Semrush (phrase_these) si SEMRUSH_API_KEY est défini. */
export async function keywordMetrics(keywords: string[], database = "fr"): Promise<{ available: boolean; rows: { keyword: string; volume: number | null; difficulty: number | null; cpc: number | null }[] }> {
  const key = process.env.SEMRUSH_API_KEY;
  if (!key || !keywords.length) return { available: false, rows: keywords.map((k) => ({ keyword: k, volume: null, difficulty: null, cpc: null })) };
  const url = `https://api.semrush.com/?type=phrase_these&key=${key}&database=${database}&phrase=${encodeURIComponent(keywords.slice(0, 100).join(";"))}&export_columns=Ph,Nq,Cp,Kd`;
  const r = await fetch(url, { cache: "no-store" });
  const text = await r.text();
  if (!r.ok || text.startsWith("ERROR")) return { available: false, rows: keywords.map((k) => ({ keyword: k, volume: null, difficulty: null, cpc: null })) };
  const lines = text.trim().split("\n").slice(1);
  const map = new Map(lines.map((l) => { const [ph, nq, cp, kd] = l.split(";"); return [ph.toLowerCase(), { volume: +nq, cpc: +cp, difficulty: +kd }]; }));
  return { available: true, rows: keywords.map((k) => ({ keyword: k, ...(map.get(k.toLowerCase()) ?? { volume: null, cpc: null, difficulty: null }) })) };
}
