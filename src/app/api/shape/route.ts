import { NextResponse } from "next/server";
import { analyzeShape, ShapeSpec } from "@/lib/geometry/shapes";
import { pricingSummary, viewerGeometry } from "@/lib/geometry/simplify";
import { sign } from "@/lib/security/sign";
import { rateLimit } from "@/lib/security/rate-limit";

export const runtime = "nodejs";

// Génère une pièce à partir d'une forme simple et de ses dimensions (sans fichier).
export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (!rateLimit(`shape:${ip}`, 240, 60_000)) return NextResponse.json({ error: "Trop de requêtes." }, { status: 429 });
  const p = ShapeSpec.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Dimensions invalides (de 3 mm à 3 000 × 1 500 mm)." }, { status: 400 });
  const a = analyzeShape(p.data);
  if ("error" in a) return NextResponse.json({ error: a.error }, { status: 422 });
  const token = sign({ v: 1, sha256: "forme", fileId: null, a: pricingSummary(a), iat: Date.now() });
  const { contours, ...analysis } = a;
  void contours;
  return NextResponse.json({ token, analysis, geometry: viewerGeometry(a), shape: p.data });
}
