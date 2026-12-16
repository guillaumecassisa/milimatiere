import { NextResponse } from "next/server";
import { z } from "zod";
import { runAndLog, seoAgentEnabled } from "@/lib/seo/agent";
import { rateLimit } from "@/lib/security/rate-limit";
import { seoStaff } from "../guard";

export const runtime = "nodejs";
export const maxDuration = 300;

const Task = z.discriminatedUnion("type", [
  z.object({ type: z.literal("plan") }),
  z.object({ type: z.literal("landing"), keyword: z.string().min(3).max(120), materialId: z.string().max(80).optional() }),
  z.object({ type: z.literal("article"), keyword: z.string().min(3).max(160), angle: z.string().max(300).optional() }),
  z.object({ type: z.literal("meta"), path: z.string().regex(/^\/[\w\-/]*$/) }),
  z.object({ type: z.literal("audit-fix"), maxPages: z.number().int().min(1).max(15).optional() }),
]);

export async function POST(req: Request) {
  const s = await seoStaff();
  if (!s.ok) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  if (!seoAgentEnabled()) return NextResponse.json({ error: "Agent IA non configuré : ajoutez la variable ANTHROPIC_API_KEY sur l'hébergement." }, { status: 503 });
  if (!rateLimit("seo-agent", 20, 3600_000)) return NextResponse.json({ error: "Limite horaire d'exécutions atteinte." }, { status: 429 });
  const p = Task.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Tâche invalide." }, { status: 400 });
  try {
    return NextResponse.json(await runAndLog(p.data, "admin", s.userId ?? undefined));
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
