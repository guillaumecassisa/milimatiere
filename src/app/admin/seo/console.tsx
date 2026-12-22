"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Bot, CheckCircle2, Loader2, Search, Sparkles, XCircle } from "lucide-react";

export type DraftRow = {
  id: string; kind: string; slug: string; target_keyword: string | null; title: string; meta_description: string; h1: string; body_md: string;
  faq: { q: string; a: string }[]; rationale: string | null; claims: { level: string; match: string; reason: string }[]; status: string; created_at: string; auto_applied?: boolean; review_note?: string | null;
};
type PageAudit = { url: string; status: number; title: string | null; titleLength: number; descriptionLength: number; h1: string[]; wordCount: number; internalLinks: number; jsonLdTypes: string[]; score: number; issues: { severity: string; code: string; message: string }[] };
type Kw = { keyword: string; intent: string; target: string; volume: number | null; difficulty: number | null; cpc: number | null };

const TABS = [["agent", "Agent IA"], ["drafts", "Propositions"], ["audit", "Audit technique"], ["keywords", "Mots-clés"], ["runs", "Historique"]] as const;

export function SeoConsole({ drafts, runs, lastAudit, live, aiEnabled }: { drafts: DraftRow[]; runs: { id: number; created_at: string; trigger: string; ok: boolean; summary: string; drafts: number; applied?: number; task: { type: string } }[]; lastAudit: { score: number; run_at: string; pages: number } | null; live: boolean; aiEnabled: boolean }) {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("agent");
  const pending = drafts.filter((d) => d.status === "a_valider").length;
  return (
    <>
      <div className="flex flex-wrap gap-1 rounded-xl bg-white p-1 text-sm font-semibold">
        {TABS.map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`rounded-lg px-4 py-2 ${tab === k ? "bg-kaki text-cream" : "text-black/65 hover:bg-sand"}`}>
            {l}{k === "drafts" && pending > 0 && <span className="ml-1.5 rounded-full bg-orange px-1.5 text-xs text-anthracite">{pending}</span>}
          </button>
        ))}
      </div>
      {tab === "agent" && <AgentPanel aiEnabled={aiEnabled} live={live} />}
      {tab === "drafts" && <Drafts drafts={drafts} live={live} />}
      {tab === "audit" && <AuditPanel lastAudit={lastAudit} />}
      {tab === "keywords" && <Keywords />}
      {tab === "runs" && (
        <div className="card divide-y divide-black/5 text-sm">
          {runs.map((r) => <div key={r.id} className="p-4"><div className="flex justify-between"><b>{r.task.type} · {r.trigger}</b><span className="text-black/65">{new Date(r.created_at).toLocaleString("fr-FR")}</span></div><p className={`mt-1 whitespace-pre-line ${r.ok ? "text-black/70" : "text-red-700"}`}>{r.summary?.slice(0, 600)}</p><p className="text-xs text-black/65">{r.drafts} proposition(s){r.applied ? ` · ${r.applied} appliquée(s) automatiquement` : ""}</p></div>)}
          {!runs.length && <p className="p-6 text-black/65">Aucune exécution enregistrée.</p>}
        </div>
      )}
    </>
  );
}

function AgentPanel({ aiEnabled, live }: { aiEnabled: boolean; live: boolean }) {
  const router = useRouter();
  const [type, setType] = useState("article");
  const [keyword, setKeyword] = useState("");
  const [angle, setAngle] = useState("");
  const [path, setPath] = useState("/");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<{ summary: string; drafts: (DraftRow & { body_markdown?: string; saved: boolean })[]; steps: { tool: string; ok: boolean }[]; usage: { input: number; output: number } } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const run = async () => {
    setBusy(true); setErr(null); setRes(null);
    const task = type === "plan" ? { type } : type === "audit-fix" ? { type, maxPages: 6 } : type === "meta" ? { type, path } : { type, keyword, ...(angle ? { angle } : {}) };
    const r = await fetch("/api/admin/seo/agent", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(task) });
    const j = await r.json();
    setBusy(false);
    if (!r.ok) return setErr(j.error);
    setRes(j);
    router.refresh();
  };
  const presets = ["comment préparer un fichier DXF pour la découpe laser", "laser CO2 ou laser fibre : quelle différence", "quel plexiglas choisir pour la découpe laser", "découpe laser inox sur mesure", "gravure laser sur bois personnalisée"];
  return (
    <div className="grid gap-5 lg:grid-cols-[380px_1fr]">
      <div className="card space-y-4 p-5">
        <h2 className="flex items-center gap-2 font-bold"><Bot size={18} className="text-orange" />Confier une tâche à l&apos;agent</h2>
        <div>
          <label className="label">Tâche</label>
          <select className="select" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="article">Rédiger un article de blog</option>
            <option value="landing">Créer une page d&apos;atterrissage (service / matière)</option>
            <option value="meta">Optimiser le title et la meta d&apos;une page</option>
            <option value="audit-fix">Auditer et corriger les pages principales</option>
            <option value="plan">Plan de mots-clés et calendrier éditorial</option>
          </select>
        </div>
        {(type === "article" || type === "landing") && (
          <>
            <div><label className="label">Requête cible</label><input className="input" value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="ex. découpe laser aluminium" /></div>
            <div className="flex flex-wrap gap-1.5">{presets.map((p) => <button key={p} onClick={() => setKeyword(p)} className="rounded-full bg-sand px-2.5 py-1 text-xs hover:bg-orange/15">{p}</button>)}</div>
            {type === "article" && <div><label className="label">Angle (facultatif)</label><input className="input" value={angle} onChange={(e) => setAngle(e.target.value)} placeholder="ex. pour les bureaux d'études" /></div>}
          </>
        )}
        {type === "meta" && <div><label className="label">Chemin de la page</label><input className="input" value={path} onChange={(e) => setPath(e.target.value)} /></div>}
        <button className="btn btn-orange w-full" disabled={!aiEnabled || busy || ((type === "article" || type === "landing") && keyword.length < 3)} onClick={run}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}{busy ? "L'agent travaille (1 à 3 min)…" : "Lancer l'agent"}
        </button>
        {!aiEnabled && <p className="text-xs text-orange-dark">Ajoutez la clé ANTHROPIC_API_KEY sur l&apos;hébergement pour activer la rédaction. L&apos;audit et les mots-clés fonctionnent déjà.</p>}
        {!live && aiEnabled && <p className="text-xs text-black/65">Sans base de données, les propositions s&apos;affichent ici mais ne sont pas enregistrées.</p>}
        <div className="rounded-xl bg-sand/60 p-3 text-xs text-black/65">
          <b>Garde-fous :</b> l&apos;agent ne décrit les capacités qu&apos;à partir du catalogue réel, n&apos;invente ni avis, ni note, ni chiffre, ni certification, ni délai garanti, et chaque proposition passe par votre validation.
        </div>
      </div>
      <div className="space-y-4">
        {err && <p className="card border-red-200 bg-red-50 p-4 text-sm text-red-700">{err}</p>}
        {res && (
          <>
            <div className="card p-5">
              <p className="font-bold">Compte rendu de l&apos;agent</p>
              <p className="mt-2 whitespace-pre-line text-sm text-black/75">{res.summary}</p>
              <p className="mt-3 text-xs text-black/65">Outils : {res.steps.map((s) => `${s.tool}${s.ok ? "" : " ✗"}`).join(" → ")} · {res.usage.input + res.usage.output} jetons</p>
            </div>
            {res.drafts.map((d, i) => <DraftCard key={i} d={{ ...d, body_md: d.body_markdown ?? d.body_md, status: "a_valider", created_at: new Date().toISOString(), id: d.id ?? "" } as DraftRow} live={live && !!d.id} />)}
          </>
        )}
        {!res && !err && <div className="card grid h-48 place-items-center p-6 text-center text-sm text-black/65">Les propositions de l&apos;agent apparaîtront ici, puis dans l&apos;onglet « Propositions ».</div>}
      </div>
    </div>
  );
}

function Drafts({ drafts, live }: { drafts: DraftRow[]; live: boolean }) {
  if (!live) return <p className="card p-6 text-sm text-black/65">Les propositions sont enregistrées dès que la base de données est reliée.</p>;
  if (!drafts.length) return <p className="card p-6 text-sm text-black/65">Aucune proposition en attente.</p>;
  return <div className="space-y-4">{drafts.map((d) => <DraftCard key={d.id} d={d} live />)}</div>;
}

function DraftCard({ d, live }: { d: DraftRow; live: boolean }) {
  const router = useRouter();
  const [edit, setEdit] = useState({ title: d.title, meta_description: d.meta_description, h1: d.h1, body_md: d.body_md, slug: d.slug });
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const act = async (action: string) => {
    setBusy(action); setMsg(null);
    const r = await fetch(`/api/admin/seo/drafts/${d.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, edits: edit }) });
    const j = await r.json();
    setBusy(null);
    if (!r.ok) return setMsg(j.error);
    setMsg(action === "publish" ? "Publié." : action === "reject" ? "Rejeté." : action === "archive" ? "Retiré." : "Enregistré.");
    router.refresh();
  };
  const words = edit.body_md.split(/\s+/).filter(Boolean).length;
  const label: Record<string, string> = { article: "Article", landing: "Page d'atterrissage", meta: "Métadonnées", plan: "Plan éditorial" };
  return (
    <div className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-orange">{label[d.kind]} · {d.status === "publie" ? (d.auto_applied ? "appliqué automatiquement" : "publié") : "à valider"}</p>
          <p className="mt-1 font-display text-lg font-bold">{edit.title}</p>
          <p className="text-xs text-black/65">{edit.slug} · requête « {d.target_keyword} » · {words} mots</p>
        </div>
        <button onClick={() => setOpen(!open)} className="text-sm font-semibold text-orange">{open ? "Réduire" : "Relire et modifier"}</button>
      </div>
      {/* aperçu Google */}
      <div className="mt-3 rounded-xl border border-black/10 bg-white p-3">
        <p className="text-xs text-black/65">milimatiere.fr{edit.slug}</p>
        <p className="text-[17px] text-[#1a0dab]">{edit.title.slice(0, 62)}{edit.title.length > 62 ? "…" : ""}</p>
        <p className="text-sm text-black/70">{edit.meta_description.slice(0, 160)}</p>
        <p className="mt-1 text-[11px] text-black/65">Title {edit.title.length}/60 · Meta {edit.meta_description.length}/160</p>
      </div>
      {d.claims?.length > 0 && (
        <ul className="mt-3 space-y-1">
          {d.claims.map((c, i) => <li key={i} className="flex gap-2 rounded-lg bg-orange/10 px-3 py-1.5 text-xs text-orange-dark"><AlertTriangle size={14} className="shrink-0" />« {c.match} » — {c.reason}</li>)}
        </ul>
      )}
      {d.rationale && <p className="mt-3 rounded-lg bg-sand/60 p-3 text-xs text-black/65"><b>Justification de l&apos;agent :</b> {d.rationale}</p>}
      {open && (
        <div className="mt-4 grid gap-3">
          <label className="text-xs"><span className="label">Title</span><input className="input" value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} /></label>
          <label className="text-xs"><span className="label">Meta description</span><textarea rows={2} className="input" value={edit.meta_description} onChange={(e) => setEdit({ ...edit, meta_description: e.target.value })} /></label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs"><span className="label">H1</span><input className="input" value={edit.h1} onChange={(e) => setEdit({ ...edit, h1: e.target.value })} /></label>
            <label className="text-xs"><span className="label">Chemin</span><input className="input" value={edit.slug} onChange={(e) => setEdit({ ...edit, slug: e.target.value })} /></label>
          </div>
          {d.kind !== "meta" && <label className="text-xs"><span className="label">Contenu (Markdown)</span><textarea rows={16} className="input font-mono text-xs" value={edit.body_md} onChange={(e) => setEdit({ ...edit, body_md: e.target.value })} /></label>}
          {d.faq?.length > 0 && <div className="text-xs"><span className="label">FAQ</span>{d.faq.map((f, i) => <p key={i} className="mt-1"><b>{f.q}</b> {f.a}</p>)}</div>}
        </div>
      )}
      {live && d.id && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {d.status === "publie" && <button onClick={() => act("archive")} disabled={!!busy} className="rounded-full border border-black/15 px-4 py-2 text-sm font-semibold">Retirer (revenir à la version précédente du site)</button>}
          {d.kind !== "plan" && d.status !== "publie" && <button onClick={() => act("publish")} disabled={!!busy} className="btn btn-orange !py-2 text-sm">{busy === "publish" ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}Valider et publier</button>}
          <button onClick={() => act("save")} disabled={!!busy} className="rounded-full border border-black/15 px-4 py-2 text-sm font-semibold">Enregistrer</button>
          <button onClick={() => act("reject")} disabled={!!busy} className="flex items-center gap-1 rounded-full px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50"><XCircle size={14} />Rejeter</button>
          {msg && <span className="text-sm text-black/65">{msg}</span>}
        </div>
      )}
    </div>
  );
}

function AuditPanel({ lastAudit }: { lastAudit: { score: number; run_at: string; pages: number } | null }) {
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<{ score: number; pages: PageAudit[]; duplicates: { titles: string[][] } } | null>(null);
  const run = async () => {
    setBusy(true);
    const r = await fetch("/api/admin/seo/audit", { method: "POST" });
    setRes(await r.json());
    setBusy(false);
  };
  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center gap-4 p-5">
        <button className="btn btn-orange" onClick={run} disabled={busy}>{busy ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}Lancer l&apos;audit du site</button>
        {lastAudit && !res && <p className="text-sm text-black/65">Dernier audit : {lastAudit.score}/100 sur {lastAudit.pages} pages ({new Date(lastAudit.run_at).toLocaleDateString("fr-FR")}).</p>}
        {res && <p className="font-display text-2xl font-bold">Score moyen : <span className={res.score >= 80 ? "text-kaki" : "text-orange"}>{res.score}/100</span> <span className="text-sm font-normal text-black/65">· {res.pages.length} pages</span></p>}
      </div>
      {res && (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-sand text-left text-xs uppercase tracking-wide text-black/65"><tr><th className="p-3">Page</th><th className="p-3">Score</th><th className="p-3">Title</th><th className="p-3">Meta</th><th className="p-3">Mots</th><th className="p-3">Liens</th><th className="p-3">JSON-LD</th><th className="p-3">Problèmes</th></tr></thead>
            <tbody>
              {[...res.pages].sort((a, b) => a.score - b.score).map((p) => (
                <tr key={p.url} className="border-t border-black/5 align-top">
                  <td className="p-3 font-mono text-xs">{p.url.replace(/^https?:\/\/[^/]+/, "") || "/"}</td>
                  <td className={`p-3 font-bold ${p.score >= 80 ? "text-kaki" : p.score >= 60 ? "text-orange" : "text-red-600"}`}>{p.score}</td>
                  <td className="p-3">{p.titleLength}</td><td className="p-3">{p.descriptionLength}</td><td className="p-3">{p.wordCount}</td><td className="p-3">{p.internalLinks}</td>
                  <td className="p-3 text-xs">{p.jsonLdTypes.join(", ") || "—"}</td>
                  <td className="p-3 text-xs">{p.issues.filter((i) => i.severity !== "info").map((i) => <p key={i.code + i.message} className={i.severity === "error" ? "text-red-700" : "text-orange-dark"}>{i.message}</p>)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Keywords() {
  const [data, setData] = useState<{ metricsAvailable: boolean; keywords: Kw[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const load = async () => { setBusy(true); setData(await fetch("/api/admin/seo/keywords").then((r) => r.json())); setBusy(false); };
  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center gap-4 p-5">
        <button className="btn btn-orange" onClick={load} disabled={busy}>{busy ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}Générer la matrice de mots-clés</button>
        <p className="text-sm text-black/65">Construite à partir du catalogue réel. Volumes : Semrush (variable SEMRUSH_API_KEY) — jamais estimés.</p>
      </div>
      {data && (
        <div className="card overflow-x-auto">
          {!data.metricsAvailable && <p className="bg-orange/10 px-4 py-2 text-xs text-orange-dark">Volumes indisponibles : clé Semrush non configurée.</p>}
          <table className="w-full text-sm">
            <thead className="bg-sand text-left text-xs uppercase tracking-wide text-black/65"><tr><th className="p-3">Requête</th><th className="p-3">Intention</th><th className="p-3">Page cible</th><th className="p-3">Volume/mois</th><th className="p-3">Difficulté</th><th className="p-3">CPC</th></tr></thead>
            <tbody>{data.keywords.sort((a, b) => (b.volume ?? -1) - (a.volume ?? -1)).map((k) => (
              <tr key={k.keyword} className="border-t border-black/5"><td className="p-3 font-semibold">{k.keyword}</td><td className="p-3">{k.intent}</td><td className="p-3 font-mono text-xs">{k.target}</td><td className="p-3">{k.volume ?? "—"}</td><td className="p-3">{k.difficulty ?? "—"}</td><td className="p-3">{k.cpc != null ? `${k.cpc} €` : "—"}</td></tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}
