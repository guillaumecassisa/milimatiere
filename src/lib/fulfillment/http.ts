import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import { hasDatabase } from "../data/mode";
import { HttpError } from "./server";

/** Enveloppe commune des routes du module : base requise, erreurs lisibles, jamais de pile technique. */
export function route<T>(fn: (req: Request, ctx: T) => Promise<Response>) {
  return async (req: Request, ctx: T) => {
    if (!hasDatabase()) return NextResponse.json({ error: "Base de données non reliée : enregistrement impossible pour le moment." }, { status: 503 });
    try {
      return await fn(req, ctx);
    } catch (e) {
      if (e instanceof HttpError) return NextResponse.json({ error: e.message }, { status: e.status });
      if (e instanceof z.ZodError) return NextResponse.json({ error: "Données invalides.", details: e.issues.map((i) => `${i.path.join(".")} : ${i.message}`) }, { status: 400 });
      console.error("[fabrication]", e);
      return NextResponse.json({ error: e instanceof Error ? e.message : "Erreur interne." }, { status: 500 });
    }
  };
}

export const ip = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";

export const RecipientSchema = z.object({
  name: z.string().trim().min(2).max(120), line1: z.string().trim().min(3).max(200), line2: z.string().trim().max(200).nullish(),
  postal_code: z.string().trim().min(3).max(12), city: z.string().trim().min(2).max(100), country: z.string().trim().min(2).max(60),
  phone: z.string().trim().max(30).nullish(), email: z.string().trim().email().max(160).nullish().or(z.literal("")),
});
