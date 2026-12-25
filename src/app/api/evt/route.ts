// Réception des événements de conversion : aucun cookie, aucune IP ni user-agent conservés.
import { NextResponse } from "next/server";
import { z } from "zod";
import { rateLimit } from "@/lib/security/rate-limit";
import { hasDatabase } from "@/lib/data/mode";
import { db } from "@/lib/data/repo";

export const runtime = "nodejs";
const Evt = z.object({
  name: z.enum(["cta_devis_click", "devis_form_start", "devis_form_sent"]),
  path: z.string().max(200).regex(/^\/[a-z0-9/_-]*$/i),
});

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!rateLimit(`evt:${ip}`, 60, 60_000)) return new NextResponse(null, { status: 204 });
  const p = Evt.safeParse(await req.json().catch(() => null));
  if (!p.success) return new NextResponse(null, { status: 204 });
  console.log(JSON.stringify({ evt: p.data.name, path: p.data.path }));
  if (hasDatabase()) await db().from("conversion_events").insert({ name: p.data.name, path: p.data.path }).then(() => null, () => null);
  return new NextResponse(null, { status: 204 });
}
