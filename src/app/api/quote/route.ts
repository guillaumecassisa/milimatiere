import { NextResponse } from "next/server";
import { computeQuote, QuoteRequest } from "@/lib/quote/compute";
import { currentUser } from "@/lib/auth/server";
import { rateLimit } from "@/lib/security/rate-limit";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (!rateLimit(`quote:${ip}`, 240, 60_000)) return NextResponse.json({ error: "Trop de requêtes." }, { status: 429 });
  const parsed = QuoteRequest.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  const user = await currentUser();
  const q = await computeQuote(parsed.data, user?.id ?? null);
  const { internalLines, ...pub } = q;
  void internalLines;
  return NextResponse.json(pub);
}
