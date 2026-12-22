/**
 * Webhook de réception des e-mails de commande (boîte commandes@… à configurer chez un fournisseur
 * qui sait transmettre les messages en JSON : Postmark Inbound, Cloudflare Email Workers, SendGrid…).
 * Authentifié par secret partagé ; aucune action n'est déclenchée par le contenu du message
 * au-delà de la création d'une commande « à valider ».
 */
import { NextResponse } from "next/server";
import { timingSafeEqual, randomUUID } from "node:crypto";
import { db } from "@/lib/data/repo";
import { route, ip } from "@/lib/fulfillment/http";
import { rateLimit } from "@/lib/security/rate-limit";
import { processInbound } from "@/lib/fulfillment/pipeline";
import { toMessage } from "@/lib/fulfillment/inbound-formats";
import { supabaseDeps, BUCKET, HttpError } from "@/lib/fulfillment/server";
import { sha256 } from "@/lib/fulfillment/files";

export const runtime = "nodejs";
export const maxDuration = 60;

function authorized(req: Request) {
  const secret = process.env.INBOUND_EMAIL_SECRET;
  if (!secret || secret.length < 24) return false; // inactif tant qu'un secret robuste n'est pas configuré
  const given = req.headers.get("x-inbound-secret") ?? new URL(req.url).searchParams.get("secret") ?? "";
  const a = Buffer.from(sha256(given)), b = Buffer.from(sha256(secret));
  return a.length === b.length && timingSafeEqual(a, b);
}

export const POST = route(async (req) => {
  if (!authorized(req)) throw new HttpError(401, "Non autorisé.");
  if (!rateLimit(`inbound:${ip(req)}`, 120, 60_000)) throw new HttpError(429, "Trop de messages.");
  const raw = await req.text();
  if (raw.length > 30_000_000) throw new HttpError(413, "Message trop volumineux.");
  const msg = toMessage(JSON.parse(raw));
  // copie privée du message original, conservée avant tout traitement
  const rawPath = `inbound-raw/${new Date().toISOString().slice(0, 10)}/${randomUUID()}.json`;
  await db().storage.from(BUCKET).upload(rawPath, Buffer.from(raw), { contentType: "application/json" });
  const deps = supabaseDeps();
  const save = deps.saveInbound;
  deps.saveInbound = (r) => save({ ...r, raw_path: rawPath });
  const out = await processInbound(msg, deps);
  // réponse minimale : le fournisseur de messagerie n'a pas à connaître le détail
  return NextResponse.json({ received: true, status: out.status });
});
