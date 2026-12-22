// Inscription partenaire et paramètres de marque blanche.
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/data/repo";
import { route } from "@/lib/fulfillment/http";
import { partnerContext, requirePartner, newInboundToken, HttpError } from "@/lib/fulfillment/server";

export const runtime = "nodejs";

const Inscription = z.object({
  action: z.literal("inscription"),
  legal_name: z.string().trim().min(2).max(160), trade_name: z.string().trim().max(160).optional(),
  siret: z.string().trim().regex(/^\d{14}$/).optional().or(z.literal("")),
  shop_name: z.string().trim().min(2).max(160), shop_url: z.string().trim().url().max(300).optional().or(z.literal("")),
  platforms: z.array(z.string().max(40)).max(10).default([]),
});
const Address = z.object({ name: z.string().max(120), line1: z.string().max(200), line2: z.string().max(200).optional(), postal_code: z.string().max(12), city: z.string().max(100), country: z.string().max(60) });
const Parametres = z.object({
  action: z.literal("parametres"),
  brand_name: z.string().trim().max(120).optional(),
  return_address: Address.partial().optional(),
  packing_slip: z.enum(["neutre", "marque", "aucun"]),
  packing_instructions: z.string().trim().max(2000).optional(),
  authorized_senders: z.array(z.string().trim().toLowerCase().email()).max(20),
});

export const POST = route(async (req) => {
  const body = await req.json();
  if (body?.action === "inscription") {
    const ctx = await partnerContext();
    if (!ctx) throw new HttpError(401, "Connexion requise.");
    if (ctx.company) {
      // entreprise déjà existante : on lui ajoute la fiche partenaire si elle manque
      if (ctx.partner) throw new HttpError(409, "Votre espace professionnel existe déjà.");
      if (ctx.memberRole !== "admin_entreprise") throw new HttpError(403, "Seul l'administrateur de l'entreprise peut activer ce service.");
    }
    const d = Inscription.parse(body);
    let companyId = ctx.company?.id;
    if (!companyId) {
      const { data: c, error } = await db().from("companies").insert({ legal_name: d.legal_name, trade_name: d.trade_name || null, siret: d.siret || null, services: ["fabrication_a_la_demande"] }).select("id").single();
      if (error) throw new Error(error.message);
      companyId = c.id;
      await db().from("company_members").insert({ company_id: companyId, user_id: ctx.user.id, role: "admin_entreprise", can_validate_orders: true, can_pay: true, can_see_invoices: true, can_manage_members: true });
    }
    const { error } = await db().from("fulfillment_partners").insert({ company_id: companyId, shop_name: d.shop_name, shop_url: d.shop_url || null, platforms: d.platforms, inbound_token: newInboundToken(), authorized_senders: [ctx.user.email.toLowerCase()] });
    if (error) throw new Error(error.message);
    return NextResponse.json({ ok: true });
  }
  const ctx = await requirePartner();
  if (ctx.memberRole !== "admin_entreprise") throw new HttpError(403, "Seul l'administrateur de l'entreprise peut modifier ces paramètres.");
  const d = Parametres.parse(body);
  const { error } = await db().from("fulfillment_partners").update({
    brand_name: d.brand_name || null, return_address: d.return_address ?? null, packing_slip: d.packing_slip,
    packing_instructions: d.packing_instructions || null, authorized_senders: [...new Set(d.authorized_senders)],
  }).eq("company_id", ctx.company.id);
  if (error) throw new Error(error.message);
  return NextResponse.json({ ok: true });
});
