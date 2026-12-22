/**
 * Transforme une extraction (e-mail, CSV ou saisie) en décision de commande :
 * correspondance des SKU, contrôle de la personnalisation, calcul du prix convenu.
 * Aucun débit ni lancement de production : le meilleur statut atteignable est « à valider ».
 */
import { slugKey } from "./email-parse";
import type { Anomaly, Extraction, PartnerProduct, PriceTier } from "./types";

export type PricedLine = {
  sku: string; product_id: string | null; name: string | null; quantity: number; variant: string | null;
  personalization: Record<string, string>; unit_ht: number | null; line_ht: number | null;
};
export type Decision = {
  status: "a_valider" | "informations_manquantes" | "etude_sku";
  lines: PricedLine[];
  anomalies: Anomaly[];
  parts_ht: number | null; // null si un prix manque
  packaging_ht: number;
};

const r2 = (n: number) => Math.round(n * 100) / 100;

export function unitPrice(tiers: PriceTier[], qty: number): number | null {
  const sorted = [...tiers].filter((t) => t.min > 0 && t.unit_ht >= 0).sort((a, b) => a.min - b.min);
  let price: number | null = null;
  for (const t of sorted) if (qty >= t.min) price = t.unit_ht;
  return price;
}

/** Associe les valeurs extraites aux champs de personnalisation attendus par la référence. */
export function matchPersonalization(product: PartnerProduct, given: Record<string, string>): { values: Record<string, string>; missing: string[]; tooLong: string[] } {
  const values: Record<string, string> = {};
  const fields = product.personalization_fields ?? [];
  const entries = Object.entries(given).filter(([, v]) => v && v.trim());
  const used = new Set<string>();
  for (const f of fields) {
    const keys = [slugKey(f.key), slugKey(f.label)];
    const hit = entries.find(([k]) => !used.has(k) && keys.includes(slugKey(k)));
    if (hit) { values[f.key] = hit[1].trim(); used.add(hit[0]); }
  }
  // un seul champ attendu et une seule valeur générique (« Personnalisation : Thomas ») : correspondance évidente
  const free = entries.filter(([k]) => !used.has(k));
  const unfilled = fields.filter((f) => !(f.key in values));
  if (unfilled.length === 1 && free.length === 1 && ["personnalisation", "personalization", "personalisation", "gravure", "texte", "message", "engraving"].includes(slugKey(free[0][0]))) {
    values[unfilled[0].key] = free[0][1].trim(); used.add(free[0][0]);
  }
  for (const [k, v] of entries) if (!used.has(k)) values[k] = v.trim(); // conservé tel quel pour l'opérateur
  const missing = fields.filter((f) => f.required && !values[f.key]).map((f) => f.label);
  const tooLong = fields.filter((f) => f.max && values[f.key] && values[f.key].length > f.max!).map((f) => `${f.label} (${f.max} caractères max)`);
  return { values, missing, tooLong };
}

export function evaluate(ex: Extraction, catalog: PartnerProduct[], skuMap: Record<string, string> = {}): Decision {
  const anomalies: Anomaly[] = [];
  const lines: PricedLine[] = [];
  let unknown = false;
  let missingInfo = false;
  let priceMissing = false;
  let packaging = 0;

  ex.items.forEach((it, i) => {
    const sku = (it.sku ?? "").trim();
    const mappedId = skuMap[sku] ?? skuMap[sku.toUpperCase()];
    const product = catalog.find((p) => (mappedId ? p.id === mappedId : p.sku.toLowerCase() === sku.toLowerCase()));
    if (!sku || !product) {
      unknown = true; priceMissing = true;
      anomalies.push({ code: "sku_inconnu", message: `Référence « ${sku || "?"} » inconnue dans votre catalogue validé : une étude est nécessaire.`, field: `items.${i}.sku` });
      lines.push({ sku: sku || "?", product_id: null, name: it.name ?? null, quantity: it.quantity ?? 0, variant: it.variant ?? null, personalization: it.personalization, unit_ht: null, line_ht: null });
      return;
    }
    if (product.status !== "actif") {
      unknown = true;
      anomalies.push({ code: "sku_non_valide", message: `La référence ${product.sku} n'est pas encore validée pour la production (statut : ${product.status}).`, field: `items.${i}.sku` });
    }
    const qty = it.quantity ?? 0;
    if (!qty) { missingInfo = true; anomalies.push({ code: "quantite_absente", message: `${product.sku} : quantité absente.`, field: `items.${i}.quantity` }); }
    const p = matchPersonalization(product, it.personalization ?? {});
    if (p.missing.length) { missingInfo = true; anomalies.push({ code: "personnalisation_manquante", message: `${product.sku} : personnalisation manquante (${p.missing.join(", ")}).`, field: `items.${i}.personalization` }); }
    if (p.tooLong.length) { missingInfo = true; anomalies.push({ code: "personnalisation_trop_longue", message: `${product.sku} : ${p.tooLong.join(", ")}.`, field: `items.${i}.personalization` }); }
    const base = qty ? unitPrice(product.price_tiers ?? [], qty) : null;
    if (base == null) { priceMissing = true; anomalies.push({ code: "tarif_absent", message: `${product.sku} : aucun tarif convenu pour ${qty || "cette"} quantité.`, field: `items.${i}.unit_ht` }); }
    const persoCost = Object.keys(p.values).length && (product.personalization_fields ?? []).length ? product.personalization_ht : 0;
    const unit = base == null ? null : r2(base + persoCost);
    const line = unit == null ? null : r2(unit * qty + (product.preparation_ht ?? 0));
    packaging = Math.max(packaging, product.packaging_ht ?? 0);
    lines.push({ sku: product.sku, product_id: product.id, name: product.name, quantity: qty, variant: it.variant ?? null, personalization: p.values, unit_ht: unit, line_ht: line });
  });

  if (!ex.items.length) { missingInfo = true; anomalies.push({ code: "aucun_article", message: "Aucun article identifiable." }); }
  const rc = ex.recipient;
  const missingAddr = (["name", "line1", "postal_code", "city", "country"] as const).filter((k) => !rc?.[k]);
  if (missingAddr.length) { missingInfo = true; anomalies.push({ code: "adresse_incomplete", message: `Adresse incomplète (${missingAddr.join(", ")}).`, field: "recipient" }); }

  const parts = priceMissing ? null : r2(lines.reduce((s, l) => s + (l.line_ht ?? 0), 0) + packaging);
  return { status: unknown ? "etude_sku" : missingInfo || priceMissing ? "informations_manquantes" : "a_valider", lines, anomalies, parts_ht: parts, packaging_ht: packaging };
}

/** Totaux affichés : la livraison n'est ajoutée que si un tarif réel est connu. */
export function totals(partsHT: number, shippingHT: number | null, vatRate = 0.2) {
  const ht = r2(partsHT + (shippingHT ?? 0));
  const vat = r2(ht * vatRate);
  return { total_ht: ht, vat, total_ttc: r2(ht + vat), shipping_known: shippingHT != null };
}
