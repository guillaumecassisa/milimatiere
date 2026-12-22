import "server-only";
import { runSeoAgent, type AgentDeps, type SeoTask } from "./agent-core";
import { auditHtml } from "./audit";
import { keywordMetrics } from "./keywords";
import { getCatalog } from "../data/repo";
import { db } from "../data/repo";
import { hasDatabase, SITE_URL } from "../data/mode";
import { company } from "../format";
import { autoApplyDecision, autoApplyMode } from "./guardrails";
import { revalidatePath } from "next/cache";

export const seoAgentEnabled = () => !!process.env.ANTHROPIC_API_KEY;

/** Origine utilisée pour auditer le site depuis le serveur. */
export const auditOrigin = () => process.env.SEO_AUDIT_ORIGIN ?? SITE_URL;

async function sitemapPaths(): Promise<string[]> {
  const sm = await fetch(`${auditOrigin()}/sitemap.xml`, { cache: "no-store" }).then((r) => r.text()).catch(() => "");
  return [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(/^https?:\/\/[^/]+/, "") || "/");
}

export function realDeps(): AgentDeps {
  let applied = 0;
  let paths: string[] | null = null;
  return {
    callModel: async ({ system, messages, tools }) => {
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "x-api-key": process.env.ANTHROPIC_API_KEY!, "anthropic-version": "2023-06-01", "content-type": "application/json" },
        body: JSON.stringify({ model: process.env.SEO_AGENT_MODEL ?? "claude-sonnet-5-5", max_tokens: 8000, system, messages, tools }),
      });
      if (!r.ok) throw new Error(`API IA : ${r.status} ${(await r.text()).slice(0, 300)}`);
      return r.json();
    },
    catalogFacts: async ({ family, material_id }) => {
      const { materials, source } = await getCatalog();
      const list = materials.filter((m) => (!family || m.family === family) && (!material_id || m.id === material_id));
      return {
        source,
        note: source === "demo" ? "Catalogue de démonstration : paramètres à valider par l'atelier." : undefined,
        materials: list.slice(0, 60).map((m) => ({
          id: m.id, name: m.name, family: m.family, subfamily: m.subfamily, grade: m.grade, color: m.color, finish: m.finish, description: m.description,
          operations: m.operations, technologies: m.technologies, orderable_online: m.active, isDemo: m.isDemo,
          thicknesses_mm: m.thicknesses.map((t) => t.thickness), tolerances_mm: [...new Set(m.thicknesses.map((t) => t.tolerance))],
        })),
        forbidden: "PVC et plastiques chlorés refusés.",
      };
    },
    sitePages: async () => {
      paths = await sitemapPaths();
      const pages = paths.map((path) => ({ path, title: null as string | null }));
      if (hasDatabase()) {
        const { data } = await db().from("seo_drafts").select("slug, title, status, kind").in("status", ["a_valider", "publie"]);
        for (const d of data ?? []) pages.push({ path: d.slug, title: `${d.title} [${d.kind} — ${d.status}]` });
      }
      return pages;
    },
    auditPage: async (path) => {
      const url = `${auditOrigin()}${path.startsWith("/") ? path : "/" + path}`;
      const r = await fetch(url, { cache: "no-store" });
      const a = auditHtml(url, r.status, await r.text(), auditOrigin());
      return { ...a, h1: a.h1.slice(0, 3) };
    },
    keywordMetrics: (k) => keywordMetrics(k),
    companyFacts: () => company(),
    saveDraft: async (d) => {
      if (!hasDatabase()) return { id: null, saved: false };
      paths ??= await sitemapPaths();
      const decision = autoApplyDecision(d, { mode: autoApplyMode(), existingPaths: paths, appliedThisRun: applied });
      const now = new Date().toISOString();
      if (decision.apply) {
        // la version publiée précédente est archivée (restaurable depuis le back-office)
        await db().from("seo_drafts").update({ status: "archive" }).eq("kind", d.kind).eq("slug", d.slug).eq("status", "publie");
      }
      const { data, error } = await db()
        .from("seo_drafts")
        .insert({
          kind: d.kind, slug: d.slug, target_keyword: d.target_keyword, title: d.title, meta_description: d.meta_description, h1: d.h1,
          body_md: d.body_markdown, faq: d.faq, internal_links: d.internal_links, rationale: d.rationale, claims: d.claims,
          status: decision.apply ? "publie" : "a_valider", published_at: decision.apply ? now : null, auto_applied: decision.apply,
          review_note: decision.apply ? `Appliqué automatiquement : ${decision.reason}` : decision.reason,
          model: process.env.SEO_AGENT_MODEL ?? "claude-sonnet-5-5",
        })
        .select("id")
        .single();
      if (error) throw new Error(error.message);
      if (decision.apply) {
        applied++;
        try {
          revalidatePath(d.slug || "/");
          if (d.kind === "article") revalidatePath("/blog");
          revalidatePath("/sitemap.xml");
        } catch { /* hors contexte de requête : la page sera régénérée à sa prochaine revalidation */ }
      }
      return { id: data.id, saved: true, applied: decision.apply, applyReason: decision.reason };
    },
  };
}

export async function runAndLog(task: SeoTask, trigger: "admin" | "cron", actor?: string) {
  const started = Date.now();
  try {
    const res = await runSeoAgent(task, realDeps());
    if (hasDatabase())
      await db().from("seo_runs").insert({ task, trigger, actor: actor ?? null, ok: true, summary: res.summary, drafts: res.drafts.length, applied: res.drafts.filter((d) => d.applied).length, input_tokens: res.usage.input, output_tokens: res.usage.output, duration_ms: Date.now() - started });
    return res;
  } catch (e) {
    if (hasDatabase()) await db().from("seo_runs").insert({ task, trigger, actor: actor ?? null, ok: false, summary: (e as Error).message, duration_ms: Date.now() - started });
    throw e;
  }
}
