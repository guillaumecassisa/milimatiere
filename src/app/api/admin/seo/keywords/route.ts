import { NextResponse } from "next/server";
import { candidateKeywords, keywordMetrics } from "@/lib/seo/keywords";
import { getCatalog } from "@/lib/data/repo";
import { seoStaff } from "../guard";

export const runtime = "nodejs";

export async function GET() {
  if (!(await seoStaff()).ok) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  const { materials } = await getCatalog();
  const cands = candidateKeywords(materials);
  const m = await keywordMetrics(cands.map((c) => c.keyword));
  const byK = new Map(m.rows.map((r) => [r.keyword, r]));
  return NextResponse.json({ metricsAvailable: m.available, keywords: cands.map((c) => ({ ...c, ...byK.get(c.keyword), keyword: c.keyword })) });
}
