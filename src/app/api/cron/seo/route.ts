import { NextResponse } from "next/server";
import { auditSite } from "@/lib/seo/audit";
import { auditOrigin, runAndLog, seoAgentEnabled } from "@/lib/seo/agent";
import { hasDatabase } from "@/lib/data/mode";
import { db } from "@/lib/data/repo";
import { sendEmail } from "@/lib/email";

export const runtime = "nodejs";
export const maxDuration = 300;

// Tâche hebdomadaire (vercel.json) : audit complet puis propositions de corrections soumises à validation.
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return NextResponse.json({ error: "non autorisé" }, { status: 401 });
  const audit = await auditSite(auditOrigin(), 60);
  if (hasDatabase()) await db().from("seo_audits").insert({ score: audit.score, pages: audit.pages.length, results: audit });
  let drafts = 0, applied: string[] = [];
  if (seoAgentEnabled()) {
    const res = await runAndLog({ type: "audit-fix", maxPages: 12 }, "cron");
    drafts = res.drafts.length;
    applied = res.drafts.filter((d) => d.applied).map((d) => `${d.slug} → « ${d.title} »`);
  }
  const to = process.env.ADMIN_NOTIFICATION_EMAIL;
  if (to) await sendEmail(to, `Agent SEO : score ${audit.score}/100, ${applied.length} modification(s) appliquée(s)`, `<p>Audit de ${audit.pages.length} pages — score moyen <b>${audit.score}/100</b>.</p>${applied.length ? `<p>Appliqué automatiquement :</p><ul>${applied.map((a) => `<li>${a.replace(/[<>&]/g, "")}</li>`).join("")}</ul>` : ""}<p>${drafts - applied.length} proposition(s) en attente dans Administration → Agent SEO.</p>`);
  return NextResponse.json({ score: audit.score, pages: audit.pages.length, drafts, applied: applied.length });
}
