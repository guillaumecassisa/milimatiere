import "server-only";
/**
 * Lectures pour les pages de l'espace pro et du back-office.
 * FULFILLMENT_LOCAL_DEMO=1 (uniquement hors Vercel) affiche des données fictives locales
 * pour vérifier les écrans sans base : jamais actif en production.
 */
import { db } from "../data/repo";
import { hasDatabase } from "../data/mode";
import type { FulfillmentStatus } from "./types";

export const localDemo = () => process.env.FULFILLMENT_LOCAL_DEMO === "1" && !process.env.VERCEL;
export const moduleAvailable = () => hasDatabase() || localDemo();

export type OrderRow = {
  id: string; number: string; company_id: string; source: string; external_ref: string | null; seller_ref: string | null; status: FulfillmentStatus; status_reason: string | null;
  recipient: Record<string, string | null> | null; shipping_method: string | null; desired_date: string | null; instructions: string | null;
  parts_ht: number; shipping_ht: number | null; total_ht: number | null; vat: number | null; total_ttc: number | null; pricing_complete: boolean;
  carrier: string | null; tracking_number: string | null; tracking_url: string | null; created_at: string; updated_at: string;
  items?: ItemRow[]; companies?: { legal_name: string; trade_name: string | null } | null;
};
export type ItemRow = { id: string; sku: string; name: string | null; quantity: number; variant: string | null; personalization: Record<string, string>; unit_ht: number | null; line_ht: number | null; product_id: string | null };
export type ProductRow = {
  id: string; company_id: string; sku: string; name: string; status: string; process: string | null; material: string | null; thickness: string | null; dimensions: string | null;
  variants: { name: string; values: string[] }[]; personalization_fields: { key: string; label: string; required: boolean; max?: number }[];
  assembly_instructions: string | null; packing_instructions: string | null; price_tiers: { min: number; unit_ht: number }[];
  personalization_ht: number; preparation_ht: number; packaging_ht: number; lead_days_estimate: number | null; updated_at: string;
  files?: { id: string; version: number; kind: string; name: string; path: string; validated: boolean; created_at: string }[];
};

// ---------------- données locales fictives ----------------
const now = new Date();
const d = (days: number) => new Date(now.getTime() - days * 86400000).toISOString();
const DEMO_CO = "demo-company";
const DEMO_PRODUCTS: ProductRow[] = [
  { id: "demo-p1", company_id: DEMO_CO, sku: "PLQ-001", name: "Plaque de porte gravée", status: "actif", process: "Découpe et gravure", material: "Chêne", thickness: "3 mm", dimensions: "150 × 60 mm", variants: [{ name: "Essence", values: ["Chêne", "Noyer"] }], personalization_fields: [{ key: "prenom", label: "Prénom", required: true, max: 20 }], assembly_instructions: null, packing_instructions: "Pochette kraft, sans carte.", price_tiers: [{ min: 1, unit_ht: 9 }, { min: 10, unit_ht: 7.5 }], personalization_ht: 1.5, preparation_ht: 0, packaging_ht: 1.2, lead_days_estimate: 5, updated_at: d(12), files: [{ id: "f1", version: 2, kind: "production", name: "plaque-v2.svg", path: `${DEMO_CO}/x`, validated: true, created_at: d(12) }, { id: "f2", version: 1, kind: "production", name: "plaque-v1.svg", path: `${DEMO_CO}/y`, validated: false, created_at: d(20) }] },
  { id: "demo-p2", company_id: DEMO_CO, sku: "PCL-010", name: "Porte-clés prénom", status: "devis", process: "Découpe et gravure", material: "Tilleul", thickness: "4 mm", dimensions: "60 × 25 mm", variants: [], personalization_fields: [{ key: "prenom", label: "Prénom", required: true, max: 12 }], assembly_instructions: "Anneau fourni par le partenaire.", packing_instructions: null, price_tiers: [], personalization_ht: 0, preparation_ht: 0, packaging_ht: 0, lead_days_estimate: null, updated_at: d(3), files: [] },
  { id: "demo-p3", company_id: DEMO_CO, sku: "DEC-050", name: "Suspension étoile", status: "brouillon", process: "Découpe", material: "Peuplier", thickness: "2 mm", dimensions: "Ø 90 mm", variants: [], personalization_fields: [], assembly_instructions: null, packing_instructions: null, price_tiers: [], personalization_ht: 0, preparation_ht: 0, packaging_ht: 0, lead_days_estimate: null, updated_at: d(1), files: [] },
];
const it = (sku: string, name: string, q: number, perso: Record<string, string>, unit: number | null): ItemRow => ({ id: `${sku}-${q}-${JSON.stringify(perso)}`, sku, name, quantity: q, variant: null, personalization: perso, unit_ht: unit, line_ht: unit == null ? null : unit * q, product_id: "demo-p1" });
const rc = (name: string, city: string, pc: string) => ({ name, line1: "12 rue des Lilas", line2: null, postal_code: pc, city, country: "France", phone: null, email: null });
const o = (n: number, status: FulfillmentStatus, source: string, ref: string | null, days: number, items: ItemRow[], extra: Partial<OrderRow> = {}): OrderRow => {
  const parts = items.reduce((s, i) => s + (i.line_ht ?? 0), 0) + 1.2;
  return { id: `demo-o${n}`, number: `FAB-2026-0000${n}`, company_id: DEMO_CO, source, external_ref: ref, seller_ref: null, status, status_reason: null, recipient: rc(["Marie Durand", "Paul Martin", "Léa Bernard", "Hugo Petit", "Chloé Roux", "Nina Faure"][n % 6], ["Mallemort", "Paris", "Lyon", "Nantes", "Lille", "Bordeaux"][n % 6], ["13370", "75011", "69003", "44000", "59000", "33000"][n % 6]), shipping_method: "Colissimo", desired_date: null, instructions: null, parts_ht: parts, shipping_ht: null, total_ht: parts, vat: +(parts * 0.2).toFixed(2), total_ttc: +(parts * 1.2).toFixed(2), pricing_complete: false, carrier: null, tracking_number: null, tracking_url: null, created_at: d(days), updated_at: d(days), items, companies: { legal_name: "Atelier Lumière", trade_name: null }, ...extra };
};
const DEMO_ORDERS: OrderRow[] = [
  o(1, "a_valider", "email", "3123456789", 0.1, [it("PLQ-001", "Plaque de porte gravée", 1, { prenom: "Thomas" }, 10.5)]),
  o(2, "informations_manquantes", "email", "3123456790", 0.3, [it("PLQ-001", "Plaque de porte gravée", 1, {}, 10.5)], { status_reason: "PLQ-001 : personnalisation manquante (Prénom)." }),
  o(3, "acceptee", "csv", "1002", 1, [it("PLQ-001", "Plaque de porte gravée", 2, { prenom: "Léa" }, 10.5)]),
  o(4, "en_production", "manuel", null, 2, [it("PLQ-001", "Plaque de porte gravée", 12, { prenom: "Équipe Sud" }, 9)], { seller_ref: "B2B-ACME" }),
  o(5, "controle_qualite", "email", "3123456701", 2, [it("PLQ-001", "Plaque de porte gravée", 1, { prenom: "Inès" }, 10.5)]),
  o(6, "expediee", "email", "3123456650", 5, [it("PLQ-001", "Plaque de porte gravée", 1, { prenom: "Jules" }, 10.5)], { carrier: "Colissimo", tracking_number: "6A00000000000", tracking_url: "https://www.laposte.fr/outils/suivre-vos-envois" }),
  o(7, "livree", "manuel", null, 9, [it("PLQ-001", "Plaque de porte gravée", 1, { prenom: "Rose" }, 10.5)], { carrier: "Colissimo", tracking_number: "6A00000000001" }),
];
const DEMO_INBOUND = [
  { id: "demo-i1", from_address: "vendeur@atelier-lumiere.fr", subject: "Fwd: Vous avez fait une vente ! Commande n° 3123456790", received_at: d(0.3), status: "informations_manquantes", parser: "etsy", confidence: 0.8, company_id: DEMO_CO, order_id: "demo-o2", anomalies: [{ code: "personnalisation_manquante", message: "PLQ-001 : personnalisation manquante (Prénom)." }], companies: { legal_name: "Atelier Lumière" }, text_body: "Vous avez fait une vente sur Etsy !\nCommande n° 3123456790\n\nPlaque de porte gravée\nSKU : PLQ-001\nQuantité : 1\n\nAdresse de livraison\nPaul Martin\n12 rue des Lilas\n75011 Paris\nFrance", attachments: [], extraction: { external_ref: "3123456790", items: [{ sku: "PLQ-001", quantity: 1, variant: null, personalization: {} }], recipient: rc("Paul Martin", "Paris", "75011"), shipping_method: null, notes: null } },
  { id: "demo-i2", from_address: "inconnu@exemple.com", subject: "Commande", received_at: d(0.5), status: "expediteur_inconnu", parser: null, confidence: null, company_id: null, order_id: null, anomalies: [{ code: "expediteur_inconnu", message: "Destinataire ou expéditeur non rattaché à un partenaire." }], companies: null, text_body: "Bonjour, voici une commande…", attachments: [], extraction: null },
  { id: "demo-i3", from_address: "vendeur@atelier-lumiere.fr", subject: "Fwd: Nouvelle commande #1088", received_at: d(1), status: "etude_sku", parser: "shopify", confidence: 1, company_id: DEMO_CO, order_id: null, anomalies: [{ code: "sku_inconnu", message: "Référence « LAMPE-01 » inconnue dans votre catalogue validé : une étude est nécessaire." }], companies: { legal_name: "Atelier Lumière" }, text_body: "Order #1088\nSKU: LAMPE-01\nQuantity: 1", attachments: [{ name: "photo.jpg", accepted: true, path: "x", size: 120000, mime: "image/jpeg" }], extraction: { external_ref: "1088", items: [{ sku: "LAMPE-01", quantity: 1, variant: null, personalization: {} }], recipient: rc("Hugo Petit", "Nantes", "44000"), shipping_method: null, notes: null } },
];

// ---------------- espace partenaire ----------------
export async function partnerOrders(companyId: string, status?: string): Promise<OrderRow[]> {
  if (localDemo()) return DEMO_ORDERS.filter((x) => !status || x.status === status);
  let q = db().from("fulfillment_orders").select("*, items:fulfillment_order_items(*)").eq("company_id", companyId).order("created_at", { ascending: false }).limit(200);
  if (status) q = q.eq("status", status);
  return ((await q).data ?? []) as OrderRow[];
}
export async function partnerOrder(companyId: string | null, id: string, staff = false) {
  if (localDemo()) { const x = DEMO_ORDERS.find((y) => y.id === id); return x ? { order: x, events: [{ id: 1, status: x.status, note: x.status_reason, created_at: x.updated_at, visible_to_partner: true }], sav: [], qc: [] } : null; }
  let q = db().from("fulfillment_orders").select("*, items:fulfillment_order_items(*), companies(legal_name, trade_name)").eq("id", id);
  if (!staff) q = q.eq("company_id", companyId!);
  const { data: order } = await q.maybeSingle();
  if (!order) return null;
  let ev = db().from("fulfillment_events").select("*").eq("order_id", id).order("created_at", { ascending: true });
  if (!staff) ev = ev.eq("visible_to_partner", true);
  const [{ data: events }, { data: sav }, { data: qc }] = await Promise.all([ev, db().from("fulfillment_sav").select("*").eq("order_id", id).order("created_at"), staff ? db().from("fulfillment_quality_checks").select("*").eq("order_id", id).order("created_at") : Promise.resolve({ data: [] })]);
  return { order: order as OrderRow, events: events ?? [], sav: sav ?? [], qc: qc ?? [] };
}
export async function partnerProducts(companyId: string): Promise<ProductRow[]> {
  if (localDemo()) return DEMO_PRODUCTS;
  const { data } = await db().from("partner_products").select("*, files:partner_product_files(id, version, kind, name, path, validated, created_at)").eq("company_id", companyId).order("updated_at", { ascending: false });
  return (data ?? []) as ProductRow[];
}
export async function skuMappings(companyId: string) {
  if (localDemo()) return [{ shop_sku: "ETSY-PLAQUE-CHENE", product_id: "demo-p1", platform: "Etsy" }];
  return (await db().from("partner_sku_mappings").select("*").eq("company_id", companyId)).data ?? [];
}
export async function partnerRequests(companyId: string) {
  if (localDemo()) return [{ id: "r1", number: "FAD-2026-00012", status: "en_etude", project_type: "nouveau", created_at: d(4) }];
  return (await db().from("partner_requests").select("id, number, status, project_type, created_at").eq("company_id", companyId).order("created_at", { ascending: false }).limit(20)).data ?? [];
}

// ---------------- back-office ----------------
export async function adminOrders(): Promise<OrderRow[]> {
  if (localDemo()) return DEMO_ORDERS;
  return ((await db().from("fulfillment_orders").select("*, items:fulfillment_order_items(*), companies(legal_name, trade_name)").not("status", "in", "(livree,annulee)").order("created_at", { ascending: true }).limit(500)).data ?? []) as OrderRow[];
}
export async function adminInbound(status?: string) {
  if (localDemo()) return DEMO_INBOUND.filter((x) => !status || x.status === status);
  let q = db().from("inbound_emails").select("id, from_address, subject, received_at, status, parser, confidence, company_id, order_id, anomalies, companies(legal_name)").order("received_at", { ascending: false }).limit(200);
  if (status) q = q.eq("status", status);
  return (await q).data ?? [];
}
export async function adminInboundOne(id: string) {
  if (localDemo()) return DEMO_INBOUND.find((x) => x.id === id) ?? null;
  return (await db().from("inbound_emails").select("*, companies(legal_name)").eq("id", id).maybeSingle()).data;
}
export async function adminPartners() {
  if (localDemo()) return [{ company_id: DEMO_CO, status: "actif", shop_name: "Atelier Lumière", shop_url: "https://www.etsy.com/shop/exemple", platforms: ["Etsy"], inbound_token: "demo4token12", authorized_senders: ["vendeur@atelier-lumiere.fr"], auto_validate: false, auto_max_amount: null, auto_max_qty: null, notes: null, created_at: d(30), companies: { legal_name: "Atelier Lumière", siret: null } }];
  return (await db().from("fulfillment_partners").select("*, companies(legal_name, siret)").order("created_at", { ascending: false })).data ?? [];
}
export async function adminProductsToReview() {
  if (localDemo()) return DEMO_PRODUCTS.filter((p) => p.status !== "brouillon").map((p) => ({ ...p, companies: { legal_name: "Atelier Lumière" }, costs: p.id === "demo-p1" ? { material_cost: 0.6, machine_minutes: 3, labour_minutes: 2, packaging_cost: 0.4, loss_pct: 0.1 } : null }));
  const { data } = await db().from("partner_products").select("*, companies(legal_name), files:partner_product_files(id, version, kind, name, path, validated, created_at), costs:partner_product_costs(*)").neq("status", "brouillon").neq("status", "archive").order("updated_at", { ascending: false }).limit(200);
  return data ?? [];
}
export async function adminRequests() {
  if (localDemo()) return [{ id: "r1", number: "FAD-2026-00012", status: "en_etude", contact_name: "Camille Roy", company_name: "Bois & Mots", shop_name: "BoisEtMots", email: "camille@exemple.fr", phone: null, platform: "Etsy", project_type: "nouveau", process: "decoupe_gravure", material: "Noyer 3 mm", quantity: 40, monthly_volume: "40 pièces", prototype: true, message: "Plaques prénom pour chambres d'enfant.", files: [{ name: "plaque.svg", path: "x" }], notes: null, created_at: d(4) }];
  return (await db().from("partner_requests").select("*").order("created_at", { ascending: false }).limit(200)).data ?? [];
}
/** Indicateurs : le CA réel ne compte que les commandes expédiées ou livrées ; la marge est une estimation. */
export async function adminKpis() {
  const orders = localDemo() ? DEMO_ORDERS : ((await db().from("fulfillment_orders").select("status, total_ht, parts_ht, created_at, company_id").gte("created_at", new Date(now.getFullYear(), now.getMonth(), 1).toISOString())).data ?? []) as OrderRow[];
  const shipped = orders.filter((x) => ["expediee", "livree"].includes(x.status));
  const ca = shipped.reduce((s, x) => s + Number(x.total_ht ?? x.parts_ht ?? 0), 0);
  const partners = new Set(orders.map((x) => x.company_id)).size;
  const { count: sav } = localDemo() ? { count: 0 } : await db().from("fulfillment_sav").select("id", { count: "exact", head: true }).in("status", ["ouvert", "en_cours"]);
  return { caShippedMonth: ca, ordersMonth: orders.length, shippedMonth: shipped.length, activePartners: partners, openSav: sav ?? 0, pendingEmails: (await adminInbound()).filter((m) => ["expediteur_inconnu", "etude_sku", "informations_manquantes", "erreur"].includes(m.status as string)).length };
}

/** Contexte des pages de l'espace pro (partenaire réel, ou fictif en local). */
export async function espaceContext() {
  if (localDemo()) return { demo: true as const, companyId: DEMO_CO, companyName: "Atelier Lumière", userEmail: "vendeur@atelier-lumiere.fr", memberRole: "admin_entreprise", partner: { status: "actif", inbound_token: "demo4token12", brand_name: "Atelier Lumière", shop_name: "Atelier Lumière", packing_slip: "marque", return_address: null as Record<string, string> | null, packing_instructions: "Pochette kraft, sans carte.", authorized_senders: ["vendeur@atelier-lumiere.fr"] } };
  const { partnerContext } = await import("./server");
  const ctx = await partnerContext();
  if (!ctx) return null;
  return { demo: false as const, companyId: ctx.company?.id ?? null, companyName: ctx.company?.trade_name ?? ctx.company?.legal_name ?? null, userEmail: ctx.user.email, memberRole: ctx.memberRole, partner: ctx.partner };
}
