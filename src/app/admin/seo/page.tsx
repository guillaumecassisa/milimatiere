import { adminContext } from "@/lib/admin/guard";
import { db } from "@/lib/data/repo";
import { seoAgentEnabled } from "@/lib/seo/agent";
import { SeoConsole, type DraftRow } from "./console";

export default async function SeoAdmin() {
  const ctx = await adminContext();
  let drafts: DraftRow[] = [];
  let runs: { id: number; created_at: string; trigger: string; ok: boolean; summary: string; drafts: number; task: { type: string } }[] = [];
  let lastAudit: { score: number; run_at: string; pages: number } | null = null;
  if (ctx.mode === "live") {
    const [d, r, a] = await Promise.all([
      db().from("seo_drafts").select("*").in("status", ["a_valider", "publie"]).order("created_at", { ascending: false }).limit(100),
      db().from("seo_runs").select("id, created_at, trigger, ok, summary, drafts, task").order("created_at", { ascending: false }).limit(15),
      db().from("seo_audits").select("score, run_at, pages").order("run_at", { ascending: false }).limit(1).maybeSingle(),
    ]);
    drafts = (d.data ?? []) as DraftRow[];
    runs = r.data ?? [];
    lastAudit = a.data;
  }
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Agent SEO</h1>
          <p className="text-sm text-black/55">Audit, mots-clés et rédaction assistée par IA. Rien n&apos;est publié sans votre validation.</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${seoAgentEnabled() ? "bg-kaki/15 text-kaki-dark" : "bg-orange/15 text-orange-dark"}`}>{seoAgentEnabled() ? "IA connectée" : "IA non configurée (ANTHROPIC_API_KEY)"}</span>
      </div>
      <SeoConsole drafts={drafts} runs={runs} lastAudit={lastAudit} live={ctx.mode === "live"} aiEnabled={seoAgentEnabled()} />
    </div>
  );
}
