/**
 * Import CSV de commandes : détection du séparateur, correspondance des colonnes,
 * regroupement des lignes par référence de commande, validation et rapport d'erreurs.
 */
import { slugKey } from "./email-parse";
import { EMPTY_RECIPIENT, type Extraction, type ExtractedItem } from "./types";

export const CSV_FIELDS = {
  external_ref: { label: "Référence commande", required: true, synonyms: ["reference_commande", "commande", "order", "order_id", "order_number", "numero_commande", "ref_commande", "name"] },
  sku: { label: "SKU", required: true, synonyms: ["sku", "reference", "ref", "reference_produit", "lineitem_sku", "item_sku"] },
  quantity: { label: "Quantité", required: true, synonyms: ["quantite", "qte", "quantity", "qty", "lineitem_quantity"] },
  variant: { label: "Variante", required: false, synonyms: ["variante", "variant", "variation", "option"] },
  personalization: { label: "Personnalisation", required: false, synonyms: ["personnalisation", "personalization", "gravure", "texte", "prenom", "engraving"] },
  name: { label: "Nom destinataire", required: true, synonyms: ["nom", "destinataire", "nom_destinataire", "shipping_name", "ship_name", "recipient"] },
  line1: { label: "Adresse", required: true, synonyms: ["adresse", "adresse_1", "address", "address1", "shipping_address1", "ship_address1", "rue"] },
  line2: { label: "Complément", required: false, synonyms: ["complement", "adresse_2", "address2", "shipping_address2", "ship_address2"] },
  postal_code: { label: "Code postal", required: true, synonyms: ["code_postal", "cp", "postal_code", "zip", "shipping_zip", "ship_zipcode"] },
  city: { label: "Ville", required: true, synonyms: ["ville", "city", "shipping_city", "ship_city"] },
  country: { label: "Pays", required: true, synonyms: ["pays", "country", "shipping_country", "ship_country"] },
  phone: { label: "Téléphone", required: false, synonyms: ["telephone", "tel", "phone", "shipping_phone"] },
  shipping_method: { label: "Mode de livraison", required: false, synonyms: ["mode_de_livraison", "livraison", "shipping_method", "transporteur"] },
  notes: { label: "Consignes", required: false, synonyms: ["consignes", "notes", "instructions", "note"] },
} as const;
export type CsvField = keyof typeof CSV_FIELDS;

export const CSV_EXAMPLE = [
  "reference_commande;sku;quantite;variante;personnalisation;nom;adresse;complement;code_postal;ville;pays;telephone;mode_de_livraison;consignes",
  "1001;PLQ-001;1;Chêne;Thomas;Marie Durand;12 rue des Lilas;Bât. B;13370;Mallemort;France;;Colissimo;",
  "1002;PLQ-001;2;Noyer;Léa;Paul Martin;3 avenue de la Gare;;75011;Paris;France;0600000000;Colissimo;Emballage cadeau",
  "1002;PCL-010;1;;;Paul Martin;3 avenue de la Gare;;75011;Paris;France;0600000000;Colissimo;Emballage cadeau",
].join("\n");

export function parseCsv(text: string): string[][] {
  const src = text.replace(/^\uFEFF/, "");
  const first = src.split(/\r?\n/)[0] ?? "";
  const delim = [";", ",", "\t"].map((d) => [d, first.split(d).length] as const).sort((a, b) => b[1] - a[1])[0][0];
  const rows: string[][] = [];
  let row: string[] = []; let cell = ""; let q = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (q) {
      if (c === '"' && src[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c;
    } else if (c === '"') q = true;
    else if (c === delim) { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && src[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim()));
}

/** Proposition automatique de correspondance colonne CSV → champ. */
export function guessMapping(headers: string[]): Partial<Record<CsvField, number>> {
  const map: Partial<Record<CsvField, number>> = {};
  headers.forEach((h, i) => {
    const k = slugKey(h);
    for (const [f, def] of Object.entries(CSV_FIELDS) as [CsvField, (typeof CSV_FIELDS)[CsvField]][]) {
      if (map[f] === undefined && (def.synonyms as readonly string[]).includes(k)) { map[f] = i; break; }
    }
  });
  return map;
}

export type CsvRowError = { row: number; message: string };
export type CsvResult = { orders: Extraction[]; errors: CsvRowError[]; duplicates: string[]; rows: number };

export function buildOrdersFromCsv(rows: string[][], mapping: Partial<Record<CsvField, number>>, existingRefs: Set<string> = new Set()): CsvResult {
  const errors: CsvRowError[] = [];
  const missingCols = (Object.entries(CSV_FIELDS) as [CsvField, { label: string; required: boolean }][]).filter(([f, d]) => d.required && mapping[f] === undefined).map(([, d]) => d.label);
  if (missingCols.length) return { orders: [], errors: [{ row: 1, message: `Colonnes obligatoires non associées : ${missingCols.join(", ")}.` }], duplicates: [], rows: Math.max(0, rows.length - 1) };
  const get = (r: string[], f: CsvField) => { const i = mapping[f]; return i === undefined ? "" : (r[i] ?? "").trim(); };
  const byRef = new Map<string, Extraction>();
  const duplicates = new Set<string>();
  const seenLine = new Set<string>();
  rows.slice(1).forEach((r, idx) => {
    const n = idx + 2;
    const ref = get(r, "external_ref"); const sku = get(r, "sku"); const qtyS = get(r, "quantity");
    const qty = Number(qtyS);
    const errs: string[] = [];
    if (!ref) errs.push("référence de commande vide");
    if (!sku) errs.push("SKU vide");
    if (!Number.isInteger(qty) || qty <= 0) errs.push(`quantité invalide « ${qtyS} »`);
    for (const f of ["name", "line1", "postal_code", "city", "country"] as const) if (!get(r, f)) errs.push(`${CSV_FIELDS[f].label.toLowerCase()} vide`);
    if (errs.length) { errors.push({ row: n, message: errs.join(", ") }); return; }
    if (existingRefs.has(ref)) { duplicates.add(ref); return; }
    const lineKey = `${ref}|${sku}|${get(r, "variant")}|${get(r, "personalization")}`;
    if (seenLine.has(lineKey)) { errors.push({ row: n, message: `ligne en double dans le fichier (${ref} / ${sku})` }); return; }
    seenLine.add(lineKey);
    const recipient = { ...EMPTY_RECIPIENT, name: get(r, "name"), line1: get(r, "line1"), line2: get(r, "line2") || null, postal_code: get(r, "postal_code"), city: get(r, "city"), country: get(r, "country"), phone: get(r, "phone") || null };
    const ex = byRef.get(ref);
    if (ex) {
      const a = ex.recipient;
      if (a.name !== recipient.name || a.line1 !== recipient.line1 || a.postal_code !== recipient.postal_code) { errors.push({ row: n, message: `adresse différente pour la même commande ${ref} : utilisez une référence distincte par destinataire` }); return; }
    }
    const perso = get(r, "personalization");
    const item: ExtractedItem = { sku, quantity: qty, variant: get(r, "variant") || null, personalization: perso ? { personnalisation: perso } : {} };
    if (ex) ex.items.push(item);
    else byRef.set(ref, { external_ref: ref, items: [item], recipient, shipping_method: get(r, "shipping_method") || null, notes: get(r, "notes") || null });
  });
  return { orders: [...byRef.values()], errors, duplicates: [...duplicates], rows: rows.length - 1 };
}
