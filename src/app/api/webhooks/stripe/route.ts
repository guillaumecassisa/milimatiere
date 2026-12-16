import { NextResponse } from "next/server";
import Stripe from "stripe";
import { db } from "@/lib/data/repo";
import { hasDatabase, SITE_URL } from "@/lib/data/mode";
import { orderStatusEmail, sendEmail } from "@/lib/email";

export const runtime = "nodejs";

// Seule source de vérité pour confirmer un paiement : l'événement signé envoyé par Stripe.
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !process.env.STRIPE_SECRET_KEY || !hasDatabase()) return NextResponse.json({ error: "non configuré" }, { status: 503 });
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  const sig = req.headers.get("stripe-signature") ?? "";
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(await req.text(), sig, secret);
  } catch {
    return NextResponse.json({ error: "signature invalide" }, { status: 400 });
  }
  const sb = db();
  // idempotence : un événement n'est traité qu'une fois (transactions en double)
  const seen = await sb.from("stripe_events").insert({ id: event.id, type: event.type });
  if (seen.error) return NextResponse.json({ received: true, duplicate: true });

  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const s = event.data.object as Stripe.Checkout.Session;
      if (s.payment_status !== "paid") break;
      const orderId = s.metadata?.order_id;
      await sb.from("payments").update({ status: "reussi", stripe_payment_intent: String(s.payment_intent), method: s.payment_method_types?.[0], raw: s }).eq("stripe_session_id", s.id);
      if (orderId) {
        await sb.from("orders").update({ status: "paiement_confirme" }).eq("id", orderId).eq("status", "attente_paiement");
        // entrée en file de production + document commercial
        await sb.from("production_jobs").insert({ order_id: orderId, status: "a_planifier" });
        const o = await sb.from("orders").select("number").eq("id", orderId).single();
        const email = s.customer_details?.email ?? s.customer_email;
        if (email && o.data) {
          const m = orderStatusEmail(o.data.number, "paiement_confirme", `${SITE_URL}/compte/commandes/${orderId}`);
          await sendEmail(email, m.subject, m.html);
        }
      }
      break;
    }
    case "checkout.session.async_payment_failed":
    case "checkout.session.expired": {
      const s = event.data.object as Stripe.Checkout.Session;
      await sb.from("payments").update({ status: event.type.endsWith("expired") ? "annule" : "echoue" }).eq("stripe_session_id", s.id);
      break;
    }
    case "charge.refunded": {
      const c = event.data.object as Stripe.Charge;
      const full = c.amount_refunded >= c.amount;
      await sb.from("payments").update({ status: full ? "rembourse" : "rembourse_partiel" }).eq("stripe_payment_intent", String(c.payment_intent));
      break;
    }
  }
  return NextResponse.json({ received: true });
}
