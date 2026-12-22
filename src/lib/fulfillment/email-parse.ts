/**
 * Extraction déterministe des commandes transmises par e-mail (Etsy, Shopify, WooCommerce,
 * format Milimatiere ou e-mail libre structuré). Le contenu est une DONNÉE non fiable :
 * on n'exécute rien, on ne suit aucune instruction, et on n'invente aucun champ —
 * un champ introuvable reste null et devient une anomalie.
 */
import { EMPTY_RECIPIENT, type Anomaly, type Extraction, type ExtractedItem, type Recipient } from "./types";

export type ParseResult = { parser: string; extraction: Extraction; anomalies: Anomaly[]; confidence: number };

const strip = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export const slugKey = (s: string) => strip(s).replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");

export function htmlToText(html: string): string {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|div|tr|li|h\d|table)>/gi, "\n").replace(/<\/td>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

/** Retire les citations « > » et les en-têtes de transfert, garde le contenu utile. */
export function normalizeBody(text: string): string {
  const lines = text.replace(/\r\n?/g, "\n").split("\n").map((l) => l.replace(/^(\s*>)+\s?/, "").replace(/\s+$/, ""));
  const out: string[] = [];
  let inHeader = false;
  for (const l of lines) {
    if (/^-{2,}\s*(forwarded message|message transf[ée]r[ée]|message d'origine|original message)\s*-{2,}$/i.test(l.trim()) || /^d[ée]but du message r[ée]exp[ée]di[ée]/i.test(l.trim())) { inHeader = true; continue; }
    if (inHeader) {
      if (/^(de|from|envoy[ée]|sent|date|objet|subject|[àa]|to|cc)\s*:/i.test(l.trim())) continue;
      if (!l.trim()) { inHeader = false; continue; }
      inHeader = false;
    }
    out.push(l);
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

function detectParser(t: string): string {
  if (/etsy/i.test(t)) return "etsy";
  if (/shopify/i.test(t)) return "shopify";
  if (/woocommerce|nouvelle commande\s*\(#?\d+\)/i.test(t)) return "woocommerce";
  if (/^\s*(sku|r[ée]f[ée]rence produit)\s*:/im.test(t) && /^\s*destinataire\s*:/im.test(t)) return "milimatiere";
  return "generique";
}

const LABEL = {
  sku: /^(?:sku|r[ée]f(?:[ée]rence)?(?:\s+(?:produit|article))?|item sku|article)\s*[:：]\s*([A-Za-z0-9][A-Za-z0-9._\/-]*)\s*(?:[x×]\s*(\d+))?\s*$/i,
  qty: /^(?:quantit[ée]|qt[ée]|quantity|qty)\s*[:：]?\s*(\d+)\b/i,
  perso: /^(personnalisation|personalization|personalisation|gravure|texte(?:\s+[àa]\s+graver)?|pr[ée]nom|name to engrave|engraving|message)\s*[:：]\s*(.+)$/i,
  variant: /^(variante|variant|couleur|color|colour|taille|size|finition|options?)\s*[:：]\s*(.+)$/i,
  addrHead: /^(adresse de livraison|adresse d'exp[ée]dition|adresse du destinataire|shipping address|ship to|livrer [àa]|livraison [àa]|destinataire)\s*[:：]?\s*(.*)$/i,
  ref: /(?:r[ée]f[ée]rence(?:\s+de)?\s+commande|n[°o]\s*de\s+commande|commande|order(?:\s+number)?|order\s+id)\s*(?:n[°o]\.?|number|num[ée]ro)?\s*[(:：#]*\s*#?\s*((?=[A-Z-]*\d)[A-Z0-9][A-Z0-9-]{2,})/i,
  date: /(?:livraison souhait[ée]e|date souhait[ée]e|[àa] livrer avant|avant le|ship by|deliver by)\s*[:：]?\s*(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/i,
  shipping: /^(?:mode de livraison|m[ée]thode d'exp[ée]dition|shipping method|transporteur souhait[ée])\s*[:：]\s*(.+)$/i,
  notes: /^(?:note(?:s)? (?:de l'acheteur|du client|for seller)|consignes?|instructions?|message de l'acheteur)\s*[:：]\s*(.+)$/i,
};
const ANY_LABEL = /^[A-Za-zÀ-ÿ' ]{2,40}\s*[:：]/;

function parseAddressLines(lines: string[]): { recipient: Recipient; anomalies: Anomaly[] } {
  const r: Recipient = { ...EMPTY_RECIPIENT };
  const an: Anomaly[] = [];
  const rest: string[] = [];
  // format clé : valeur (modèle Milimatiere)
  for (const l of lines) {
    const kv = l.match(/^(nom|name|adresse|address|ligne 1|compl[ée]ment|ligne 2|code postal|postal code|zip|ville|city|pays|country|t[ée]l[ée]phone|t[ée]l|phone|e-?mail)\s*[:：]\s*(.*)$/i);
    if (kv) {
      const k = strip(kv[1]); const v = kv[2].trim() || null;
      if (/^(nom|name)$/.test(k)) r.name = v;
      else if (/^(adresse|address|ligne 1)$/.test(k)) r.line1 = v;
      else if (/^(complement|ligne 2)$/.test(k)) r.line2 = v;
      else if (/^(code postal|postal code|zip)$/.test(k)) r.postal_code = v;
      else if (/^(ville|city)$/.test(k)) r.city = v;
      else if (/^(pays|country)$/.test(k)) r.country = v;
      else if (/^(telephone|tel|phone)$/.test(k)) r.phone = v;
      else if (/e-?mail/.test(k)) r.email = v;
    } else rest.push(l);
  }
  if (rest.length) {
    const body = rest.filter((l) => {
      if (/^\+?[\d][\d .()-]{7,}$/.test(l.trim())) { r.phone ??= l.trim(); return false; }
      if (/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(l.trim())) { r.email ??= l.trim(); return false; }
      return true;
    });
    const postalIdx: number[] = [];
    body.forEach((l, i) => { if (/^(?:[A-Z]{1,2}-?)?\d{4,5}\s+\S/.test(l.trim()) || /\S\s+\d{5}$/.test(l.trim()) || /^[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}\b/i.test(l.trim())) postalIdx.push(i); });
    if (postalIdx.length > 1) an.push({ code: "adresse_ambigue", message: "Plusieurs lignes ressemblent à un code postal : adresse à vérifier.", field: "recipient" });
    const pi = postalIdx[postalIdx.length - 1];
    if (pi !== undefined) {
      const pl = body[pi].trim();
      const m = pl.match(/^((?:[A-Z]{1,2}-?)?\d{4,5})\s+(.+)$/) ?? pl.match(/^(.+?)\s+(\d{5})$/);
      if (m) {
        if (/^\d|^[A-Z]{1,2}-?\d/.test(m[1])) { r.postal_code ??= m[1]; r.city ??= m[2].trim(); } else { r.city ??= m[1].trim(); r.postal_code ??= m[2]; }
      } else {
        const uk = pl.match(/^(.*?)\s*([A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2})$/i);
        if (uk) { r.city ??= uk[1].replace(/,$/, "").trim() || null; r.postal_code ??= uk[2]; }
      }
      const before = body.slice(0, pi);
      if (!r.name && before.length) r.name = before[0].trim();
      const streets = r.name && before[0]?.trim() === r.name ? before.slice(1) : before;
      if (!r.line1 && streets[0]) r.line1 = streets[0].trim();
      if (!r.line2 && streets[1]) r.line2 = streets.slice(1).join(", ").trim();
      const after = body.slice(pi + 1).map((s) => s.trim()).filter(Boolean);
      if (!r.country && after[0] && /^[A-Za-zÀ-ÿ' -]{2,40}$/.test(after[0])) r.country = after[0];
    } else if (body.length) {
      r.name ??= body[0]?.trim() ?? null;
      an.push({ code: "adresse_ambigue", message: "Code postal et ville introuvables dans l'adresse.", field: "recipient" });
    }
  }
  return { recipient: r, anomalies: an };
}

export function parseOrderEmail(input: { subject?: string | null; text?: string | null; html?: string | null }): ParseResult {
  const raw = input.text?.trim() ? input.text : htmlToText(input.html ?? "");
  const body = normalizeBody(raw ?? "");
  const all = `${input.subject ?? ""}\n${body}`;
  const parser = detectParser(all);
  const lines = body.split("\n").map((l) => l.trim());
  const anomalies: Anomaly[] = [];

  const refM = (input.subject ?? "").match(LABEL.ref) ?? body.match(LABEL.ref);
  const external_ref = refM ? refM[1].replace(/^#/, "") : null;

  const items: ExtractedItem[] = [];
  const pendingPerso: Record<string, string> = {};
  let pendingQty: number | null = null;
  let pendingVariant: string | null = null;
  let addrStart = -1;
  const notes: string[] = [];
  let shipping_method: string | null = null;

  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (!l) continue;
    const ah = l.match(LABEL.addrHead);
    if (ah && !/^destinataire\s*[:：]\s*\S+@/i.test(l)) { addrStart = i; break; }
    const sm = l.match(LABEL.shipping); if (sm) { shipping_method = sm[1].trim(); continue; }
    const nm = l.match(LABEL.notes); if (nm) { notes.push(nm[1].trim()); continue; }
    const sk = l.match(LABEL.sku);
    if (sk) {
      const prev = lines[i - 1];
      const name = prev && !ANY_LABEL.test(prev) && !LABEL.ref.test(prev) ? prev : null;
      items.push({ sku: sk[1], name, quantity: sk[2] ? Number(sk[2]) : pendingQty, variant: pendingVariant, personalization: { ...pendingPerso } });
      for (const k of Object.keys(pendingPerso)) delete pendingPerso[k];
      pendingQty = null; pendingVariant = null;
      continue;
    }
    const cur = items[items.length - 1];
    const q = l.match(LABEL.qty) ?? l.match(/^[x×]\s*(\d+)$/i);
    if (q) { if (cur && cur.quantity == null) cur.quantity = Number(q[1]); else if (!cur) pendingQty = Number(q[1]); else pendingQty = Number(q[1]); continue; }
    const p = l.match(LABEL.perso);
    if (p) { const key = slugKey(p[1]); const v = p[2].trim(); if (cur) cur.personalization[key] = v; else pendingPerso[key] = v; continue; }
    const v = l.match(LABEL.variant);
    if (v) { const val = `${v[1].trim()} : ${v[2].trim()}`; if (cur) cur.variant = cur.variant ? `${cur.variant} · ${val}` : val; else pendingVariant = val; continue; }
  }
  // personnalisation/quantité placées après le dernier article sans nouvel SKU : rattachées au dernier article
  if (items.length && Object.keys(pendingPerso).length) Object.assign(items[items.length - 1].personalization, pendingPerso);
  if (items.length && pendingQty != null && items[items.length - 1].quantity == null) items[items.length - 1].quantity = pendingQty;

  let recipient: Recipient = { ...EMPTY_RECIPIENT };
  if (addrStart >= 0) {
    const head = lines[addrStart].match(LABEL.addrHead)!;
    const block: string[] = head[2]?.trim() ? [head[2].trim()] : [];
    for (let j = addrStart + 1; j < lines.length && block.length < 9; j++) {
      const l = lines[j];
      if (!l) { if (block.length) break; continue; }
      if (ANY_LABEL.test(l) && !/^(nom|name|adresse|address|ligne|compl[ée]ment|code postal|postal code|zip|ville|city|pays|country|t[ée]l|phone|e-?mail)/i.test(l)) break;
      block.push(l);
    }
    const res = parseAddressLines(block);
    recipient = res.recipient; anomalies.push(...res.anomalies);
  }

  const dm = body.match(LABEL.date);
  let desired_date: string | null = null;
  if (dm) { const y = dm[3].length === 2 ? `20${dm[3]}` : dm[3]; desired_date = `${y}-${dm[2].padStart(2, "0")}-${dm[1].padStart(2, "0")}`; }

  // anomalies de complétude (jamais comblées par supposition)
  if (!external_ref) anomalies.push({ code: "reference_absente", message: "Numéro de commande de la boutique introuvable.", field: "external_ref" });
  if (!items.length) anomalies.push({ code: "aucun_article", message: "Aucun article avec référence (SKU) trouvé.", field: "items" });
  items.forEach((it, i) => { if (!it.quantity) anomalies.push({ code: "quantite_absente", message: `Article ${i + 1} (${it.sku}) : quantité absente.`, field: `items.${i}.quantity` }); });
  const reqAddr: [keyof Recipient, string][] = [["name", "nom"], ["line1", "adresse"], ["postal_code", "code postal"], ["city", "ville"], ["country", "pays"]];
  const missing = reqAddr.filter(([k]) => !recipient[k]).map(([, l]) => l);
  if (missing.length) anomalies.push({ code: "adresse_incomplete", message: `Adresse de livraison incomplète : ${missing.join(", ")}.`, field: "recipient" });

  const checks = [!!external_ref, items.length > 0, items.every((i) => i.quantity), missing.length === 0, !anomalies.some((a) => a.code === "adresse_ambigue")];
  const confidence = Math.round((checks.filter(Boolean).length / checks.length) * (parser === "generique" ? 0.9 : 1) * 1000) / 1000;

  return { parser, extraction: { external_ref, items, recipient, desired_date, shipping_method, notes: notes.join(" ") || null }, anomalies, confidence };
}

/** Vérifie qu'une valeur extraite (par exemple par une IA) figure réellement dans le message. */
export function presentInSource(value: string, source: string): boolean {
  const norm = (s: string) => strip(s).replace(/\s+/g, " ").trim();
  return norm(source).includes(norm(value));
}
