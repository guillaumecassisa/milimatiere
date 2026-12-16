import { NextResponse } from "next/server";
import { auditSite } from "@/lib/seo/audit";
import { auditOrigin } from "@/lib/seo/agent";
import { hasDatabase } from "@/lib/data/mode";
import { db } from "@/lib/data/repo";
import { seoStaff } from "../guard";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST() {
  if (!(await seoStaff()).ok) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  const r = await auditSite(auditOrigin(), 60);
  if (hasDatabase()) await db().from("seo_audits").insert({ score: r.score, pages: r.pages.length, results: r });
  return NextResponse.json(r);
}
