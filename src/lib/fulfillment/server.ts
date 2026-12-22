import "server-only";
/**
 * Accès serveur du module fabrication à la demande (clé service Supabase).
 * Toute requête « partenaire » est filtrée par l'entreprise de l'utilisateur connecté,
 * déterminée côté serveur — jamais par un identifiant envoyé par le navigateur.
 */
import { randomBytes, randomUUID } from "node:crypto";
import { hasDatabase } from "../data/mode";
import { db } from "../data/repo";
import { currentUser } from "../auth/server";
import { aiExtract } from "./ai-extract";
import type { Decision } from "./evaluate";
import { totals } from "./evaluate";
import type { Deps, InboundRecord, Partner } from "./pipeline";
import type { Extraction, PartnerProduct } from "./types";

export const BUCKET = "partner-files";
export const inboundDomain = () => process.env.INBOUND_EMAIL_DOMAIN ?? null; // ex. milimatiere.com (boîte à configurer)
export const inboundAddress = (token: string) => (inboundDomain() ? `commandes+${token}@${inboundDomain()}` : null);
export const newInboundToken = () => randomBytes(9).toString("base64url").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12).padEnd(12, "0");

export type PartnerCtx = {
  user: { id: string; email: string; role: string };
  company: { id: string; legal_name: string; trade_name: string | null; status: string } | null;
  partner: (Partner & { brand_name: string | null; shop_name: string | null; packing_slip: string; return_address: Record<string, string> | null; packing_instructions: string | null }) | null;
  memberRole: string | null;
};

/** Contexte de l'espace pro : utilisateur, entreprise (via appartenance) et fiche partenaire. */
export async function partnerContext(): Promise<PartnerCtx | null> {
  if (!hasDatabase()) return null;
  const user = await currentUser();
  if (!user) return null;
  const { data: m } = await db().from("company_members").select("company_id, role, companies(id, legal_name, trade_name, status)").eq("user_id", user.id).limit(1).maybeSingle();
  const company = (m?.companies as unknown as PartnerCtx["company"]) ?? null;
  let partner: PartnerCtx["partner"] = null;
  if (company) {
    const { data: p } = await db().from("fulfillment_partners").select("*").eq("company_id", company.id).maybeSingle();
    if (p) partner = { ...(p as PartnerCtx["partner"] & object), member_emails: [] };
  }
  return { user, company, partner, memberRole: (m?.role as string) ?? null };
}

export async function requirePartner(opts: { active?: boolean } = {}) {
  const ctx = await partnerContext();
  if (!ctx) throw new HttpError(401, "Connexion requise.");
  if (!ctx.company || !ctx.partner) throw new HttpError(403, "Aucun espace professionnel rattaché à ce compte.");
  if (opts.active && ctx.partner.status !== "actif") throw new HttpError(403, "Votre espace partenaire est en cours de validation par l'atelier.");
  return ctx as PartnerCtx & { company: NonNullable<PartnerCtx["company"]>; partner: NonNullable<PartnerCtx["partner"]> };
}

export class HttpError extends Error { constructor(public status: number, msg: string) { super(msg); } }

export async function uploadPartnerFile(companyId: string | null, folder: string, name: string, mime: string, bytes: Uint8Array) {
  const path = `${companyId ?? "sans-partenaire"}/${folder}/${randomUUID()}-${name}`;
  const { error } = await db().storage.from(BUCKET).upload(path, bytes, { contentType: mime, upsert: false });
  if (error) throw new Error(`Stockage du fichier impossible : ${error.message}`);
  return path;
}

/** URL signée de 5 minutes, téléchargement forcé (jamais d'affichage direct d'un SVG utilisateur). */
export async function signedUrl(path: string, companyId: string | null, staff: boolean) {
  if (!staff && (!companyId || !path.startsWith(`${companyId}/`))) throw new HttpError(403, "Fichier inaccessible.");
  const { data, error } = await db().storage.from(BUCKET).createSignedUrl(path, 300, { download: true });
  if (error || !data) throw new HttpError(404, "Fichier introuvable.");
  return data.signedUrl;
}

export async function loadCatalog(companyId: string): Promise<PartnerProduct[]> {
  const { data } = await db().from("partner_products").select("*").eq("company_id", companyId);
  return (data ?? []).map((p) => ({ ...p, price_tiers: p.price_tiers ?? [], personalization_fields: p.personalization_fields ?? [], personalization_ht: Number(p.personalization_ht ?? 0), preparation_ht: Number(p.preparation_ht ?? 0), packaging_ht: Number(p.packaging_ht ?? 0) })) as PartnerProduct[];
}
export async function loadSkuMap(companyId: string) {
  const { data } = await db().from("partner_sku_mappings").select("shop_sku, product_id").eq("company_id", companyId);
  return Object.fromEntries((data ?? []).map((r) => [r.shop_sku, r.product_id]));
}

/** Crée une commande de fabrication (toutes sources) avec ses lignes. */
export async function createFulfillmentOrder(o: {
  company_id: string; source: "email" | "manuel" | "csv" | "api"; external_ref: string | null; seller_ref?: string | null;
  status: "a_valider" | "informations_manquantes" | "acceptee"; status_reason: string | null;
  extraction: Extraction; decision: Decision; inbound_id?: string | null; created_by?: string | null; packing_slip?: string;
}) {
  const t = o.decision.parts_ht != null ? totals(o.decision.parts_ht, null) : null;
  const { data, error } = await db().from("fulfillment_orders").insert({
    company_id: o.company_id, source: o.source, external_ref: o.external_ref, seller_ref: o.seller_ref ?? null,
    status: o.status, status_reason: o.status_reason, recipient: o.extraction.recipient,
    shipping_method: o.extraction.shipping_method ?? null, desired_date: o.extraction.desired_date ?? null, instructions: o.extraction.notes ?? null,
    packing_slip: o.packing_slip ?? "neutre",
    parts_ht: o.decision.parts_ht ?? 0, total_ht: t?.total_ht ?? null, vat: t?.vat ?? null, total_ttc: t?.total_ttc ?? null, pricing_complete: false,
    inbound_email_id: o.inbound_id ?? null, created_by: o.created_by ?? null,
  }).select("id").single();
  if (error) throw new Error(error.code === "23505" ? "Cette commande boutique existe déjà." : `Création de la commande impossible : ${error.message}`);
  const lines = o.decision.lines.map((l) => ({ order_id: data.id, company_id: o.company_id, product_id: l.product_id, sku: l.sku, name: l.name, quantity: l.quantity || 1, variant: l.variant, personalization: l.personalization, unit_ht: l.unit_ht, line_ht: l.line_ht }));
  if (lines.length) { const { error: e2 } = await db().from("fulfillment_order_items").insert(lines); if (e2) throw new Error(e2.message); }
  return data.id as string;
}

/** Dépendances réelles du circuit e-mail. */
export function supabaseDeps(): Deps {
  const toPartner = async (p: Record<string, unknown> | null): Promise<Partner | null> => {
    if (!p) return null;
    const { data: members } = await db().from("company_members").select("profiles(email)").eq("company_id", p.company_id as string);
    const member_emails = (members ?? []).map((m) => (m.profiles as unknown as { email: string } | null)?.email).filter(Boolean) as string[];
    return { company_id: p.company_id as string, status: p.status as Partner["status"], inbound_token: p.inbound_token as string, authorized_senders: (p.authorized_senders as string[]) ?? [], member_emails, auto_validate: !!p.auto_validate, auto_max_amount: p.auto_max_amount == null ? null : Number(p.auto_max_amount), auto_max_qty: (p.auto_max_qty as number) ?? null };
  };
  return {
    findPartnerByToken: async (t) => toPartner((await db().from("fulfillment_partners").select("*").eq("inbound_token", t).maybeSingle()).data),
    findPartnersBySender: async (e) => {
      const { data } = await db().from("fulfillment_partners").select("*").contains("authorized_senders", [e]);
      return Promise.all((data ?? []).map(toPartner)).then((l) => l.filter(Boolean) as Partner[]);
    },
    inboundExists: async (m) => !!(await db().from("inbound_emails").select("id").eq("message_id", m).maybeSingle()).data,
    hashExists: async (c, h) => !!(await db().from("inbound_emails").select("id").eq("company_id", c).eq("content_hash", h).neq("status", "erreur").limit(1).maybeSingle()).data,
    externalRefExists: async (c, r) => !!(await db().from("fulfillment_orders").select("id").eq("company_id", c).eq("external_ref", r).neq("status", "annulee").limit(1).maybeSingle()).data,
    catalog: loadCatalog, skuMap: loadSkuMap,
    storeAttachment: (c, name, mime, bytes) => uploadPartnerFile(c, "inbound", name, mime, bytes),
    saveInbound: async (r: InboundRecord) => {
      const { data, error } = await db().from("inbound_emails").insert({ ...r, attempts: 1 }).select("id").single();
      if (error) throw new Error(error.message);
      return data.id;
    },
    updateInbound: async (id, patch) => { await db().from("inbound_emails").update(patch).eq("id", id); },
    createOrder: (o) => createFulfillmentOrder({ ...o, source: "email" }),
    aiExtract,
  };
}

export async function logEvent(orderId: string, companyId: string, note: string, actor: string | null, visible = true) {
  await db().from("fulfillment_events").insert({ order_id: orderId, company_id: companyId, note, actor, visible_to_partner: visible });
}

/** Personnel de l'atelier uniquement (vérifié côté serveur). */
export async function requireStaffHttp() {
  const u = await currentUser();
  if (!u) throw new HttpError(401, "Connexion requise.");
  if (u.role === "client") throw new HttpError(403, "Accès réservé à l'atelier.");
  return u;
}
