// Téléchargement d'un fichier privé par URL signée courte (propriétaire ou atelier uniquement).
import { NextResponse } from "next/server";
import { route } from "@/lib/fulfillment/http";
import { partnerContext, signedUrl, HttpError } from "@/lib/fulfillment/server";

export const runtime = "nodejs";

export const GET = route(async (req) => {
  const path = new URL(req.url).searchParams.get("path") ?? "";
  if (!path || path.includes("..")) throw new HttpError(400, "Chemin invalide.");
  const ctx = await partnerContext();
  if (!ctx) throw new HttpError(401, "Connexion requise.");
  const staff = ctx.user.role !== "client";
  return NextResponse.redirect(await signedUrl(path, ctx.company?.id ?? null, staff), 302);
});
