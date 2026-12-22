// Commandes du partenaire : saisie manuelle, duplication, ouverture d'un dossier SAV.
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/data/repo";
import { route, RecipientSchema } from "@/lib/fulfillment/http";
import { requirePartner, loadCatalog, createFulfillmentOrder, HttpError } from "@/lib/fulfillment/server";
import { evaluate } from "@/lib/fulfillment/evaluate";
import { EMPTY_RECIPIENT, type Extraction } from "@/lib/fulfillment/types";

export const runtime = "nodejs";

const Item = z.object({ product_id: z.string().uuid(), quantity: z.number().int().min(1).max(100000), variant: z.string().trim().max(200).optional(), personalization: z.record(z.string(), z.string().trim().max(300)).default({}) });
const Create = z.object({
  action: z.literal("create"),
  seller_ref: z.string().trim().max(80).optional(), external_ref: z.string().trim().max(80).optional(),
  items: z.array(Item).min(1).max(50), recipient: RecipientSchema,
  shipping_method: z.string().trim().max(80).optional(), desired_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
  instructions: z.string().trim().max(2000).optional(),
});
const Dup = z.object({ action: z.literal("duplicate"), order_id: z.string().uuid() });
const Sav = z.object({ action: z.literal("sav"), order_id: z.string().uuid(), kind: z.enum(["defaut_fabrication", "erreur", "dommage", "perte", "retour", "autre"]), description: z.string().trim().min(10).max(3000) });

export const POST = route(async (req) => {
  const body = await req.json();
  if (body?.action === "sav") {
    const ctx = await requirePartner();
    const d = Sav.parse(body);
    const { data: o } = await db().from("fulfillment_orders").select("id, status").eq("id", d.order_id).eq("company_id", ctx.company.id).maybeSingle();
    if (!o) throw new HttpError(404, "Commande introuvable.");
    if (!["expediee", "livree", "sav"].includes(o.status)) throw new HttpError(400, "Un dossier SAV s'ouvre après l'expédition.");
    await db().from("fulfillment_sav").insert({ order_id: o.id, company_id: ctx.company.id, kind: d.kind, description: d.description, created_by: ctx.user.id });
    return NextResponse.json({ ok: true });
  }
  const ctx = await requirePartner({ active: true });
  const cid = ctx.company.id;
  const catalog = await loadCatalog(cid);
  let ex: Extraction; let sellerRef: string | null = null;
  if (body?.action === "duplicate") {
    const d = Dup.parse(body);
    const { data: o } = await db().from("fulfillment_orders").select("*, fulfillment_order_items(*)").eq("id", d.order_id).eq("company_id", cid).maybeSingle();
    if (!o) throw new HttpError(404, "Commande introuvable.");
    ex = { external_ref: null, items: (o.fulfillment_order_items as { sku: string; quantity: number; variant: string | null; personalization: Record<string, string> }[]).map((i) => ({ sku: i.sku, quantity: i.quantity, variant: i.variant, personalization: i.personalization ?? {} })), recipient: o.recipient ?? EMPTY_RECIPIENT, shipping_method: o.shipping_method, notes: o.instructions };
    sellerRef = o.seller_ref;
  } else {
    const d = Create.parse(body);
    const items = d.items.map((it) => {
      const p = catalog.find((c) => c.id === it.product_id);
      if (!p) throw new HttpError(400, "Référence inconnue dans votre catalogue.");
      if (p.status !== "actif") throw new HttpError(400, `La référence ${p.sku} n'est pas encore validée pour la production.`);
      return { sku: p.sku, quantity: it.quantity, variant: it.variant || null, personalization: it.personalization };
    });
    ex = { external_ref: d.external_ref || null, items, recipient: { ...EMPTY_RECIPIENT, ...d.recipient, line2: d.recipient.line2 || null, phone: d.recipient.phone || null, email: d.recipient.email || null }, shipping_method: d.shipping_method || null, desired_date: d.desired_date || null, notes: d.instructions || null };
    sellerRef = d.seller_ref || null;
  }
  const decision = evaluate(ex, catalog);
  if (decision.status === "etude_sku") throw new HttpError(400, decision.anomalies.map((a) => a.message).join(" "));
  const id = await createFulfillmentOrder({
    company_id: cid, source: "manuel", external_ref: ex.external_ref, seller_ref: sellerRef,
    status: decision.status, status_reason: decision.status === "informations_manquantes" ? decision.anomalies.map((a) => a.message).join(" ") : null,
    extraction: ex, decision, created_by: ctx.user.id, packing_slip: ctx.partner.packing_slip,
  });
  return NextResponse.json({ ok: true, id, status: decision.status, anomalies: decision.anomalies, parts_ht: decision.parts_ht });
});
