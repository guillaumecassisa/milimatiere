// Bon de livraison en marque blanche (PDF sans prix), pour l'atelier et le partenaire concerné.
import { z } from "zod";
import { db } from "@/lib/data/repo";
import { route } from "@/lib/fulfillment/http";
import { partnerContext, HttpError } from "@/lib/fulfillment/server";
import { packingSlipPdf } from "@/lib/fulfillment/packing-slip";

export const runtime = "nodejs";

export const GET = route<{ params: Promise<{ id: string }> }>(async (_req, { params }) => {
  const id = z.string().uuid().parse((await params).id);
  const ctx = await partnerContext();
  if (!ctx) throw new HttpError(401, "Connexion requise.");
  const { data: o } = await db().from("fulfillment_orders").select("*, fulfillment_order_items(*)").eq("id", id).maybeSingle();
  if (!o) throw new HttpError(404, "Commande introuvable.");
  if (ctx.user.role === "client" && o.company_id !== ctx.company?.id) throw new HttpError(404, "Commande introuvable.");
  const { data: p } = await db().from("fulfillment_partners").select("brand_name, return_address, packing_slip").eq("company_id", o.company_id).maybeSingle();
  const mode = (o.packing_slip ?? p?.packing_slip) === "marque" && p?.brand_name ? "marque" : "neutre";
  const pdf = await packingSlipPdf({
    mode, brandName: p?.brand_name, returnAddress: p?.return_address ?? null,
    orderRef: o.external_ref ?? o.seller_ref ?? o.number, date: new Date().toLocaleDateString("fr-FR"),
    recipient: o.recipient ?? {},
    items: (o.fulfillment_order_items as { name: string | null; sku: string; quantity: number; variant: string | null; personalization: Record<string, string> }[]).map((i) => ({ name: i.name ?? i.sku, quantity: i.quantity, variant: i.variant, personalization: i.personalization })),
  });
  return new Response(Buffer.from(pdf), { headers: { "content-type": "application/pdf", "content-disposition": `attachment; filename="bon-de-livraison-${o.number}.pdf"`, "cache-control": "private, no-store" } });
});
