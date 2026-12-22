// Actions du back-office « Fabrication à la demande » (personnel de l'atelier uniquement).
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/data/repo";
import { audit } from "@/lib/auth/server";
import { sendEmail } from "@/lib/email";
import { route, RecipientSchema } from "@/lib/fulfillment/http";
import { requireStaffHttp, loadCatalog, loadSkuMap, createFulfillmentOrder, supabaseDeps, logEvent, BUCKET, HttpError } from "@/lib/fulfillment/server";
import { evaluate, totals } from "@/lib/fulfillment/evaluate";
import { processInbound, clarificationText } from "@/lib/fulfillment/pipeline";
import { toMessage } from "@/lib/fulfillment/inbound-formats";
import { canTransition, ORDER_STATUSES, PRODUCT_STATUSES, EMPTY_RECIPIENT, type FulfillmentStatus } from "@/lib/fulfillment/types";

export const runtime = "nodejs";

const ExtractionSchema = z.object({
  external_ref: z.string().trim().max(80).nullable(),
  items: z.array(z.object({ sku: z.string().trim().max(80), quantity: z.number().int().min(1), variant: z.string().max(200).nullish(), personalization: z.record(z.string(), z.string().max(300)).default({}) })).min(1),
  recipient: RecipientSchema,
  shipping_method: z.string().max(80).nullish(), desired_date: z.string().nullish(), notes: z.string().max(2000).nullish(),
});

const A = z.discriminatedUnion("action", [
  z.object({ action: z.literal("email_save"), id: z.string().uuid(), extraction: ExtractionSchema }),
  z.object({ action: z.literal("email_validate"), id: z.string().uuid(), extraction: ExtractionSchema }),
  z.object({ action: z.literal("email_reject"), id: z.string().uuid(), reason: z.string().trim().min(3).max(500) }),
  z.object({ action: z.literal("email_clarify"), id: z.string().uuid(), send: z.boolean().default(false) }),
  z.object({ action: z.literal("email_retry"), id: z.string().uuid() }),
  z.object({ action: z.literal("email_assign"), id: z.string().uuid(), company_id: z.string().uuid(), authorize_sender: z.boolean() }),
  z.object({ action: z.literal("order_status"), id: z.string().uuid(), status: z.enum(ORDER_STATUSES), note: z.string().max(1000).optional() }),
  z.object({ action: z.literal("order_shipping"), id: z.string().uuid(), carrier: z.string().trim().max(60), tracking_number: z.string().trim().max(80), tracking_url: z.string().trim().url().max(400).optional().or(z.literal("")), shipping_ht: z.number().min(0).max(10000).nullable() }),
  z.object({ action: z.literal("order_qc"), id: z.string().uuid(), dimensions_ok: z.boolean(), aspect_ok: z.boolean(), text_ok: z.boolean(), quantity_ok: z.boolean(), note: z.string().max(1000).optional() }),
  z.object({ action: z.literal("order_note"), id: z.string().uuid(), note: z.string().trim().min(1).max(1000), visible: z.boolean() }),
  z.object({ action: z.literal("partner_update"), company_id: z.string().uuid(), status: z.enum(["en_attente", "actif", "suspendu"]), auto_validate: z.boolean(), auto_max_amount: z.number().min(0).nullable(), auto_max_qty: z.number().int().min(1).nullable(), notes: z.string().max(3000).optional() }),
  z.object({ action: z.literal("product_update"), id: z.string().uuid(), status: z.enum(PRODUCT_STATUSES), price_tiers: z.array(z.object({ min: z.number().int().min(1), unit_ht: z.number().min(0) })).max(20), personalization_ht: z.number().min(0), preparation_ht: z.number().min(0), packaging_ht: z.number().min(0), lead_days_estimate: z.number().int().min(0).max(365).nullable() }),
  z.object({ action: z.literal("product_costs"), id: z.string().uuid(), material_cost: z.number().min(0).nullable(), machine_minutes: z.number().min(0).nullable(), labour_minutes: z.number().min(0).nullable(), packaging_cost: z.number().min(0).nullable(), loss_pct: z.number().min(0).max(1).nullable(), notes: z.string().max(2000).optional() }),
  z.object({ action: z.literal("request_update"), id: z.string().uuid(), status: z.enum(["nouvelle", "en_etude", "devis_envoye", "gagnee", "perdue"]), notes: z.string().max(3000).optional() }),
  z.object({ action: z.literal("sav_update"), id: z.string().uuid(), status: z.enum(["ouvert", "en_cours", "resolu", "refuse"]), resolution: z.string().max(2000).optional() }),
]);

export const POST = route(async (req) => {
  const staff = await requireStaffHttp();
  const a = A.parse(await req.json());
  const now = new Date().toISOString();

  if (a.action.startsWith("email_")) {
    const { data: m } = await db().from("inbound_emails").select("*").eq("id", (a as { id: string }).id).maybeSingle();
    if (!m) throw new HttpError(404, "Message introuvable.");
    if (a.action === "email_save") { await db().from("inbound_emails").update({ extraction: a.extraction, reviewed_by: staff.id, reviewed_at: now }).eq("id", a.id); return NextResponse.json({ ok: true }); }
    if (a.action === "email_reject") { await db().from("inbound_emails").update({ status: "rejete", last_error: a.reason, reviewed_by: staff.id, reviewed_at: now }).eq("id", a.id); await audit(staff.id, "rejet", "inbound_emails", a.id, { reason: a.reason }); return NextResponse.json({ ok: true }); }
    if (a.action === "email_assign") {
      const { data: p } = await db().from("fulfillment_partners").select("authorized_senders").eq("company_id", a.company_id).maybeSingle();
      if (!p) throw new HttpError(404, "Partenaire introuvable.");
      if (a.authorize_sender && m.from_address) await db().from("fulfillment_partners").update({ authorized_senders: [...new Set([...(p.authorized_senders ?? []), m.from_address])] }).eq("company_id", a.company_id);
      await db().from("inbound_emails").update({ company_id: a.company_id, status: "recu" }).eq("id", a.id);
      await audit(staff.id, "rattachement", "inbound_emails", a.id, a);
      return NextResponse.json({ ok: true });
    }
    if (a.action === "email_clarify") {
      const text = clarificationText(m.extraction?.external_ref ?? null, m.anomalies ?? []);
      let sent = false;
      if (a.send && m.from_address) sent = (await sendEmail(m.from_address, `Informations manquantes — commande ${m.extraction?.external_ref ?? ""}`.trim(), `<pre style="font-family:Arial,sans-serif;white-space:pre-wrap">${text.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!)}</pre>`)).sent;
      return NextResponse.json({ ok: true, text, sent });
    }
    if (a.action === "email_retry") {
      if (!m.raw_path) throw new HttpError(400, "Message original indisponible pour la reprise.");
      const { data: blob, error } = await db().storage.from(BUCKET).download(m.raw_path);
      if (error || !blob) throw new HttpError(404, "Message original introuvable.");
      const deps = supabaseDeps();
      deps.inboundExists = async () => false;
      deps.hashExists = async () => false;
      deps.saveInbound = async (r) => { await db().from("inbound_emails").update({ ...r, message_id: m.message_id, raw_path: m.raw_path, attempts: (m.attempts ?? 0) + 1, last_error: null }).eq("id", m.id); return m.id; };
      const out = await processInbound(toMessage(JSON.parse(await blob.text())), deps);
      return NextResponse.json({ ok: true, status: out.status });
    }
    // email_validate : la commande entre dans la file comme les autres, après relecture humaine
    if (a.action !== "email_validate") throw new HttpError(400, "Action inconnue.");
    if (!m.company_id) throw new HttpError(400, "Rattachez d'abord ce message à un partenaire.");
    if (m.order_id) throw new HttpError(409, "Une commande existe déjà pour ce message.");
    const ex = { ...a.extraction, recipient: { ...EMPTY_RECIPIENT, ...a.extraction.recipient } };
    const decision = evaluate(ex, await loadCatalog(m.company_id), await loadSkuMap(m.company_id));
    if (decision.status === "etude_sku") throw new HttpError(400, decision.anomalies.map((x) => x.message).join(" "));
    const orderId = await createFulfillmentOrder({ company_id: m.company_id, source: "email", external_ref: ex.external_ref, status: decision.status, status_reason: decision.status === "informations_manquantes" ? decision.anomalies.map((x) => x.message).join(" ") : null, extraction: ex, decision, inbound_id: m.id, created_by: staff.id });
    await db().from("inbound_emails").update({ status: "commande_creee", extraction: ex, order_id: orderId, reviewed_by: staff.id, reviewed_at: now }).eq("id", m.id);
    return NextResponse.json({ ok: true, order_id: orderId, status: decision.status });
  }

  if (a.action.startsWith("order_")) {
    const { data: o } = await db().from("fulfillment_orders").select("*").eq("id", (a as { id: string }).id).maybeSingle();
    if (!o) throw new HttpError(404, "Commande introuvable.");
    if (a.action === "order_status") {
      if (!canTransition(o.status as FulfillmentStatus, a.status)) throw new HttpError(400, `Passage de « ${o.status} » à « ${a.status} » non autorisé.`);
      if (a.status === "emballee") {
        const { data: qc } = await db().from("fulfillment_quality_checks").select("dimensions_ok, aspect_ok, text_ok, quantity_ok").eq("order_id", o.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
        if (!qc || !(qc.dimensions_ok && qc.aspect_ok && qc.text_ok && qc.quantity_ok)) throw new HttpError(400, "Contrôle qualité conforme requis avant l'emballage.");
      }
      if (a.status === "expediee" && !o.tracking_number) throw new HttpError(400, "Renseignez le transporteur et le numéro de suivi avant l'expédition.");
      await db().from("fulfillment_orders").update({ status: a.status, status_reason: a.note ?? null }).eq("id", o.id);
      await audit(staff.id, "statut", "fulfillment_orders", o.id, { from: o.status, to: a.status });
      return NextResponse.json({ ok: true });
    }
    if (a.action === "order_shipping") {
      const t = a.shipping_ht != null ? totals(Number(o.parts_ht), a.shipping_ht, Number(o.vat_rate)) : null;
      await db().from("fulfillment_orders").update({ carrier: a.carrier, tracking_number: a.tracking_number, tracking_url: a.tracking_url || null, ...(t ? { shipping_ht: a.shipping_ht, total_ht: t.total_ht, vat: t.vat, total_ttc: t.total_ttc, pricing_complete: true } : {}) }).eq("id", o.id);
      await logEvent(o.id, o.company_id, `Expédition : ${a.carrier} ${a.tracking_number}`, staff.id);
      return NextResponse.json({ ok: true });
    }
    if (a.action === "order_qc") {
      await db().from("fulfillment_quality_checks").insert({ order_id: o.id, dimensions_ok: a.dimensions_ok, aspect_ok: a.aspect_ok, text_ok: a.text_ok, quantity_ok: a.quantity_ok, note: a.note ?? null, checked_by: staff.id });
      const pass = a.dimensions_ok && a.aspect_ok && a.text_ok && a.quantity_ok;
      await logEvent(o.id, o.company_id, pass ? "Contrôle qualité conforme." : "Contrôle qualité non conforme : reprise en production.", staff.id, false);
      return NextResponse.json({ ok: true, pass });
    }
    await logEvent(o.id, o.company_id, (a as { note: string }).note, staff.id, (a as { visible: boolean }).visible);
    return NextResponse.json({ ok: true });
  }

  if (a.action === "partner_update") {
    await db().from("fulfillment_partners").update({ status: a.status, auto_validate: a.auto_validate, auto_max_amount: a.auto_max_amount, auto_max_qty: a.auto_max_qty, notes: a.notes ?? null, ...(a.status === "actif" ? { activated_at: now, activated_by: staff.id } : {}) }).eq("company_id", a.company_id);
    if (a.status === "actif") await db().from("companies").update({ status: "valide", validated_at: now, validated_by: staff.id }).eq("id", a.company_id).neq("status", "valide");
    await audit(staff.id, "partenaire", "fulfillment_partners", a.company_id, a);
    return NextResponse.json({ ok: true });
  }
  if (a.action === "product_update") {
    const validated = ["valide", "actif"].includes(a.status);
    if (a.status === "actif" && !a.price_tiers.length) throw new HttpError(400, "Renseignez au moins un palier de prix avant d'activer la référence.");
    await db().from("partner_products").update({ status: a.status, price_tiers: a.price_tiers, personalization_ht: a.personalization_ht, preparation_ht: a.preparation_ht, packaging_ht: a.packaging_ht, lead_days_estimate: a.lead_days_estimate, updated_at: now, ...(validated ? { validated_at: now, validated_by: staff.id } : {}) }).eq("id", a.id);
    if (validated) await db().from("partner_product_files").update({ validated: true }).eq("product_id", a.id).eq("kind", "production");
    await audit(staff.id, "produit", "partner_products", a.id, a);
    return NextResponse.json({ ok: true });
  }
  if (a.action === "product_costs") {
    const { id, ...rest } = a;
    const c = Object.fromEntries(Object.entries(rest).filter(([k]) => k !== "action"));
    await db().from("partner_product_costs").upsert({ product_id: id, ...c, updated_at: now });
    return NextResponse.json({ ok: true });
  }
  if (a.action === "request_update") { await db().from("partner_requests").update({ status: a.status, notes: a.notes ?? null }).eq("id", a.id); return NextResponse.json({ ok: true }); }
  if (a.action !== "sav_update") throw new HttpError(400, "Action inconnue.");
  await db().from("fulfillment_sav").update({ status: a.status, resolution: a.resolution ?? null }).eq("id", a.id);
  return NextResponse.json({ ok: true });
});
