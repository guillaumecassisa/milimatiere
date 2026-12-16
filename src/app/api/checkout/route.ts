import { NextResponse } from "next/server";
import Stripe from "stripe";
import { z } from "zod";
import { computeQuote, QuoteRequest } from "@/lib/quote/compute";
import { currentUser } from "@/lib/auth/server";
import { hasDatabase, hasStripe, SITE_URL } from "@/lib/data/mode";
import { db } from "@/lib/data/repo";

export const runtime = "nodejs";

const Body = QuoteRequest.extend({
  shippingAddress: z.object({ name: z.string().min(2).max(120), line1: z.string().min(3).max(200), postalCode: z.string().max(12), city: z.string().max(80), country: z.string().length(2) }),
});

export async function POST(req: Request) {
  if (!hasStripe() || !hasDatabase())
    return NextResponse.json({ error: "Le paiement en ligne n'est pas encore activé sur cet environnement." }, { status: 503 });
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Connectez-vous pour commander." }, { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Requête invalide." }, { status: 400 });

  // recalcul intégral côté serveur : aucun prix envoyé par le navigateur n'est utilisé
  const q = await computeQuote(parsed.data, user.id);
  if (q.demoPricing) return NextResponse.json({ error: "Tarifs de démonstration : paiement impossible." }, { status: 409 });
  if (q.manual || !q.chosenShipping) return NextResponse.json({ error: "Ce projet nécessite une validation de l'atelier avant paiement." }, { status: 409 });

  const sb = db();
  const quote = await sb
    .from("quotes")
    .insert({
      owner_id: user.id, status: "accepte", pricing_version: q.pricingVersion, shipping: q.chosenShipping,
      parts_ht: q.totals.partsHT, minimum_surcharge: q.totals.minimumSurcharge, shipping_ht: q.totals.shippingHT,
      total_ht: q.totals.totalHT, vat: q.totals.vat, total_ttc: q.totals.totalTTC, vat_rate: q.vatRate, lead_days: q.leadDays,
      valid_until: new Date(Date.now() + q.validityDays * 86400_000).toISOString().slice(0, 10),
    })
    .select("id, number")
    .single();
  if (quote.error) return NextResponse.json({ error: "Enregistrement impossible." }, { status: 500 });
  await sb.from("quote_lines").insert(
    q.internalLines.map((l) => ({
      quote_id: quote.data.id, file_id: l.fileId, material_id: l.materialId, thickness_id: l.thicknessId, quantity: l.quantity,
      options: parsed.data.lines.find((x) => x.key === l.key)?.options, width_mm: l.width, height_mm: l.height,
      unit_ht: l.price!.unitHT, total_ht: l.price!.totalHT, unit_weight_kg: l.price!.unitWeightKg, breakdown: l.price,
    })),
  );
  const order = await sb
    .from("orders")
    .insert({ quote_id: quote.data.id, owner_id: user.id, status: "attente_paiement", shipping_address: parsed.data.shippingAddress, total_ht: q.totals.totalHT, total_ttc: q.totals.totalTTC })
    .select("id, number")
    .single();
  if (order.error) return NextResponse.json({ error: "Création de commande impossible." }, { status: 500 });

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
  const session = await stripe.checkout.sessions.create(
    {
      mode: "payment",
      customer_email: user.email,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "eur",
            unit_amount: Math.round(q.totals.totalTTC * 100),
            product_data: { name: `Commande ${order.data.number}`, description: `Devis ${quote.data.number} — ${q.lines.length} pièce(s)` },
          },
        },
      ],
      // moyens de paiement dynamiques (carte, Apple Pay, Google Pay…) activés depuis le tableau de bord Stripe
      metadata: { order_id: order.data.id, quote_id: quote.data.id },
      payment_intent_data: { metadata: { order_id: order.data.id } },
      success_url: `${SITE_URL}/compte/commandes/${order.data.id}?retour=paiement`,
      cancel_url: `${SITE_URL}/panier?annule=1`,
    },
    { idempotencyKey: `checkout-${order.data.id}` },
  );
  await sb.from("payments").insert({ order_id: order.data.id, quote_id: quote.data.id, stripe_session_id: session.id, amount: q.totals.totalTTC, status: "en_attente" });
  return NextResponse.json({ url: session.url });
}
