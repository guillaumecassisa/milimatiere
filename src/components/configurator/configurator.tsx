"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, FileDown, Info, Loader2, Plus, Shapes, Trash2, Upload, XCircle } from "lucide-react";
import { DEFAULT_SHAPES, ShapeDims, ShapePicker, shapeIsComplete, type ShapeSpec } from "./shape-form";
import { Viewer } from "./viewer";
import { useQuote, quotePayload, type QuoteLineResult } from "./use-quote";
import { cart, useCart, type CartLine, type LineOptions } from "@/lib/client/cart";
import { eur, kg, num } from "@/lib/format";

type CatalogMaterial = {
  id: string; name: string; family: string; subfamily: string; grade: string | null; color: string | null; finish: string | null;
  description: string; operations: string[]; grainDirection: boolean; protectiveFilm: boolean; isDemo: boolean; instantQuote?: boolean;
  thicknesses: { id: string; thickness: number; tolerance: number; inStock: boolean }[];
};
type Catalog = { source: string; families: Record<string, string>; materials: CatalogMaterial[] };
type Draft = { key: string; fileName: string; status: "uploading" | "error"; error?: string };

// Pas de filtre « accept » sur le champ : iOS ne reconnaît pas .dxf/.dwg et les griserait.
const ACCEPTED = ["dxf", "svg", "dwg", "pdf", "ai", "png", "jpg", "jpeg"];
const files = new Map<string, File>(); // fichiers d'origine en mémoire (pour corriger les unités)
const previews = new Map<string, string>();
const uid = () => Math.random().toString(36).slice(2, 10);

async function analyze(file: File, unit?: string) {
  const fd = new FormData();
  fd.append("file", file);
  if (unit) fd.append("unit", unit);
  const r = await fetch("/api/analyze", { method: "POST", body: fd });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error ?? "Analyse impossible");
  return j;
}

export function Configurator() {
  const lines = useCart();
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [over, setOver] = useState(false);
  const [postal, setPostal] = useState("");
  const [country, setCountry] = useState("FR");
  const [shippingId, setShippingId] = useState<string | undefined>();
  const [pdfBusy, setPdfBusy] = useState(false);
  const [mode, setMode] = useState<"fichier" | "forme">("fichier");
  const [draftShape, setDraftShape] = useState<ShapeSpec>(DEFAULT_SHAPES.rectangle);
  const [shapeBusy, setShapeBusy] = useState(false);
  const [shapeErr, setShapeErr] = useState<string | null>(null);
  const reshapeTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/catalog").then((r) => r.json()).then(setCatalog).catch(() => null);
  }, []);
  useEffect(() => {
    if (!selected && lines.length) setSelected(lines[0].key);
  }, [lines, selected]);

  const dest = /^\d{4,5}$|^[A-Z0-9 -]{3,10}$/i.test(postal) ? { country, postalCode: postal } : undefined;
  const { data: quote, loading, error } = useQuote(lines, dest, shippingId);
  const byKey = useMemo(() => new Map((quote?.lines ?? []).map((l) => [l.key, l])), [quote]);

  const defaultMaterial = useCallback(
    (format: string) => {
      const m = catalog?.materials.find((x) => (format === "raster" ? x.operations.includes("engrave") : x.operations.includes("cut")));
      return { materialId: m?.id ?? "", thicknessId: m?.thicknesses[0]?.id ?? "" };
    },
    [catalog],
  );

  useEffect(() => {
    if (!catalog) return;
    const missing = cart.get().filter((l) => !l.materialId);
    if (missing.length) cart.set(cart.get().map((l) => (l.materialId ? l : { ...l, ...defaultMaterial(l.analysis.format) })));
  }, [catalog, defaultMaterial]);

  const addFiles = async (list: FileList | File[]) => {
    for (const f of Array.from(list)) {
      const key = uid();
      const ext = f.name.split(".").pop()?.toLowerCase() ?? "";
      if (!ACCEPTED.includes(ext)) {
        setDrafts((d) => [...d, { key, fileName: f.name, status: "error", error: "Format non accepté : DXF, DWG, SVG, PDF, AI, PNG ou JPG." }]);
        continue;
      }
      files.set(key, f);
      if (/\.(png|jpe?g)$/i.test(f.name)) previews.set(key, URL.createObjectURL(f));
      setDrafts((d) => [...d, { key, fileName: f.name, status: "uploading" }]);
      try {
        const j = await analyze(f);
        const isRaster = j.analysis.format === "raster";
        const line: CartLine = {
          key,
          fileName: f.name,
          token: j.token,
          analysis: j.analysis,
          geometry: j.geometry,
          ...defaultMaterial(j.analysis.format),
          quantity: 1,
          options: {
            operation: isRaster ? "engrave" : "cut",
            deburr: false,
            film: false,
            grain: "libre",
            rasterSize: isRaster ? { w: Math.round(j.analysis.width), h: Math.round(j.analysis.height) } : undefined,
          },
        };
        cart.set([...cart.get(), line]);
        setDrafts((d) => d.filter((x) => x.key !== key));
        setSelected(key);
      } catch (e) {
        setDrafts((d) => d.map((x) => (x.key === key ? { ...x, status: "error", error: (e as Error).message } : x)));
      }
    }
  };

  const genShape = async (spec: ShapeSpec) => {
    const r = await fetch("/api/shape", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(spec) });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error ?? "Forme invalide");
    return j as { token: string; analysis: CartLine["analysis"]; geometry: CartLine["geometry"] };
  };

  const addShape = async () => {
    setShapeBusy(true);
    setShapeErr(null);
    try {
      const j = await genShape(draftShape);
      const key = uid();
      cart.set([...cart.get(), { key, fileName: j.analysis.fileName, token: j.token, analysis: j.analysis, geometry: j.geometry, shape: draftShape, ...defaultMaterial("svg"), quantity: 1, options: { operation: "cut", deburr: false, film: false, grain: "libre" } }]);
      setSelected(key);
    } catch (e) {
      setShapeErr((e as Error).message);
    } finally {
      setShapeBusy(false);
    }
  };

  /** Modifie les dimensions d'une forme déjà ajoutée (recalcul différé pendant la saisie). */
  const reshape = (key: string, spec: ShapeSpec) => {
    update(key, { shape: spec });
    const timers = reshapeTimers.current;
    clearTimeout(timers.get(key));
    if (!shapeIsComplete(spec)) return;
    timers.set(key, setTimeout(async () => {
      try {
        const j = await genShape(spec);
        update(key, { token: j.token, analysis: j.analysis, geometry: j.geometry, fileName: j.analysis.fileName, shapeError: undefined });
      } catch (e) {
        update(key, { shapeError: (e as Error).message });
      }
    }, 350));
  };

  const update = (key: string, patch: Partial<CartLine>) => cart.set(cart.get().map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const remove = (key: string) => {
    cart.set(cart.get().filter((l) => l.key !== key));
    if (selected === key) setSelected(null);
  };
  const reUnit = async (l: CartLine, unit: string) => {
    const f = files.get(l.key);
    if (!f) return alert("Réimportez le fichier pour changer l'unité.");
    const j = await analyze(f, unit);
    update(l.key, { token: j.token, analysis: j.analysis, geometry: j.geometry });
  };

  const downloadPdf = async () => {
    setPdfBusy(true);
    try {
      const body = { ...quotePayload(lines, dest, shippingId), geometry: Object.fromEntries(lines.map((l) => [l.key, l.geometry])) };
      const r = await fetch("/api/quote/pdf", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!r.ok) throw new Error((await r.json()).error);
      const blob = await r.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `Devis-${r.headers.get("X-Quote-Number") ?? "Milimatiere"}.pdf`;
      a.click();
    } catch (e) {
      alert((e as Error).message);
    } finally {
      setPdfBusy(false);
    }
  };

  const sel = lines.find((l) => l.key === selected) ?? null;
  const selQ = sel ? byKey.get(sel.key) : undefined;

  return (
    <div className="mx-auto max-w-[1500px] px-4 pb-28 pt-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="mt-2 text-4xl font-bold sm:text-5xl">Devis instantané</h1>
        </div>
      </div>

      {/* deux façons de créer une pièce */}
      <div className="mt-6 inline-flex rounded-xl bg-white p-1 text-sm font-semibold shadow-sm ring-1 ring-black/5">
        <button onClick={() => setMode("fichier")} className={`flex items-center gap-2 rounded-lg px-4 py-2 ${mode === "fichier" ? "bg-kaki text-cream" : "text-black/65"}`}><Upload size={16} />Importer un fichier</button>
        <button onClick={() => setMode("forme")} className={`flex items-center gap-2 rounded-lg px-4 py-2 ${mode === "forme" ? "bg-kaki text-cream" : "text-black/65"}`}><Shapes size={16} />Dessiner une forme</button>
      </div>

      {mode === "forme" ? (
        <div className="mt-3 grid gap-5 rounded-3xl border-2 border-kaki/20 bg-white p-5 sm:p-6 lg:grid-cols-[1fr_1fr_auto] lg:items-end">
          <div>
            <p className="label">1. Choisissez une forme</p>
            <ShapePicker value={draftShape.shape} onPick={(k) => { setDraftShape(DEFAULT_SHAPES[k]); setShapeErr(null); }} />
          </div>
          <div>
            <p className="label">2. Indiquez les dimensions</p>
            <ShapeDims spec={draftShape} onChange={(s2) => { setDraftShape(s2); setShapeErr(null); }} />
          </div>
          <div className="flex flex-col gap-2">
            <button className="btn btn-orange" disabled={shapeBusy || !shapeIsComplete(draftShape)} onClick={addShape}>
              {shapeBusy ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}Ajouter cette pièce
            </button>
            {shapeErr && <p className="max-w-xs text-sm text-red-700">{shapeErr}</p>}
          </div>
        </div>
      ) : (
      <div
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); addFiles(e.dataTransfer.files); }}
        onClick={() => input.current?.click()}
        className={`mt-6 flex cursor-pointer flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed px-6 py-10 text-center transition ${over ? "border-orange bg-orange/5" : "border-kaki/30 bg-white hover:border-orange"} ${lines.length ? "py-6" : "py-16"}`}
      >
        
        <div className="grid h-14 w-14 place-items-center rounded-2xl bg-kaki text-cream"><Upload /></div>
        <p className="font-display text-xl font-bold">{lines.length ? "Ajouter d'autres fichiers" : "Glissez vos fichiers ici"}</p>
        <p className="text-sm text-black/65">Bois massifs jusqu’au format A3 (420 × 297 mm) en DXF ou SVG : prix instantané · plus grand, métaux, plexiglas, DWG, PDF, AI : sur devis · PNG, JPG : gravure · 25 Mo max</p>
      </div>
      )}

      <input ref={input} type="file" multiple className="hidden" onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ""; }} />
      {drafts.map((d) => (
        <div key={d.key} className={`mt-3 flex items-center gap-3 rounded-xl px-4 py-3 text-sm ${d.status === "error" ? "bg-red-50 text-red-700" : "bg-white"}`}>
          {d.status === "uploading" ? <Loader2 className="animate-spin text-orange" size={18} /> : <XCircle size={18} />}
          <span className="font-semibold">{d.fileName}</span>
          <span>{d.status === "uploading" ? "Analyse géométrique en cours…" : d.error}</span>
          {d.status === "error" && <button className="ml-auto" onClick={() => setDrafts((x) => x.filter((y) => y.key !== d.key))}><Trash2 size={16} /></button>}
        </div>
      ))}

      {lines.length > 0 && (
        <div className="mt-6 grid gap-6 xl:grid-cols-[260px_1fr_380px]">
          {/* liste des pièces */}
          <aside className="space-y-2">
            <p className="eyebrow text-black/65">{lines.length} pièce{lines.length > 1 ? "s" : ""}</p>
            {lines.map((l) => {
              const q = byKey.get(l.key);
              return (
                <button key={l.key} onClick={() => setSelected(l.key)} className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${selected === l.key ? "border-orange bg-white shadow" : "border-black/10 bg-white/60 hover:bg-white"}`}>
                  <StatusDot q={q} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{l.fileName}</p>
                    <p className="text-xs text-black/65">{num(l.analysis.width)} × {num(l.analysis.height)} mm · ×{l.quantity}</p>
                  </div>
                  <span className="text-sm font-bold">{q?.price ? eur(q.price.totalHT) : q && !q.ok ? "Manuel" : "…"}</span>
                </button>
              );
            })}
            <button onClick={() => input.current?.click()} className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-black/20 p-3 text-sm font-semibold hover:border-orange hover:text-orange"><Plus size={16} />Ajouter une pièce</button>
          </aside>

          {/* visualiseur + analyse */}
          {sel ? (
            <section className="min-w-0 space-y-4">
              <div className="h-[420px] lg:h-[520px]">
                <Viewer geometry={sel.geometry} issues={selQ?.issues ?? sel.analysis.issues} width={sel.options.rasterSize?.w ?? sel.analysis.width} height={sel.options.rasterSize?.h ?? sel.analysis.height} raster={previews.get(sel.key)} />
              </div>
              <AnalysisPanel line={sel} q={selQ} onUnit={(u) => reUnit(sel, u)} />
            </section>
          ) : <div />}

          {/* configuration + prix */}
          {sel && catalog ? (
            <aside className="space-y-4">
              <LineConfig line={sel} catalog={catalog} q={selQ} onChange={(p) => update(sel.key, p)} onRemove={() => remove(sel.key)} onReshape={(sp) => reshape(sel.key, sp)} />
              <Summary
                estimate={catalog.source !== "database"}
                quote={quote} loading={loading} error={error} postal={postal} setPostal={setPostal} country={country} setCountry={setCountry}
                shippingId={shippingId} setShippingId={setShippingId} onPdf={downloadPdf} pdfBusy={pdfBusy}
              />
            </aside>
          ) : <div className="card grid h-40 place-items-center text-sm text-black/65">Chargement du catalogue…</div>}
        </div>
      )}
    </div>
  );
}

function StatusDot({ q }: { q?: QuoteLineResult }) {
  if (!q) return <Loader2 size={16} className="animate-spin text-black/30" />;
  if (q.ok) return <CheckCircle2 size={18} className="shrink-0 text-kaki" />;
  return <AlertTriangle size={18} className="shrink-0 text-orange" />;
}

function AnalysisPanel({ line, q, onUnit }: { line: CartLine; q?: QuoteLineResult; onUnit: (u: string) => void }) {
  const a = line.analysis;
  const issues = q?.issues ?? a.issues;
  const stats: [string, string][] =
    a.format === "raster"
      ? [["Image", `${a.raster?.widthPx} × ${a.raster?.heightPx} px`], ["Résolution", a.raster?.dpi ? `${a.raster.dpi} dpi` : "non renseignée"]]
      : a.format === "other"
        ? []
        : [
            ["Dimensions hors tout", `${num(a.width, 2)} × ${num(a.height, 2)} mm`],
            ["Surface nette", `${num(a.netArea / 100, 2)} cm²`],
            ["Périmètre extérieur", `${num(a.outerPerimeter, 1)} mm`],
            ["Longueur de découpe", `${num(a.cutLength / 1000, 3)} m`],
            ["Contours", `${a.contourCount} (${a.closedContours} fermés, ${a.openContours} ouverts)`],
            ["Amorçages", String(a.pierces)],
            ["Trous et évidements", `${a.holes}${a.smallestHole ? ` · mini ${num(a.smallestHole, 2)} mm` : ""}`],
            ["Entités", `${a.counts.lines} lignes · ${a.counts.arcs} arcs · ${a.counts.circles} cercles · ${a.counts.polylines} polylignes · ${a.counts.splines + a.counts.curves} courbes${a.counts.ellipses ? ` · ${a.counts.ellipses} ellipses` : ""}`],
            ["Doublons / intersections", `${a.duplicates} / ${a.intersections}`],
          ];
  return (
    <div className="card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">{line.shape ? "Analyse de la pièce" : "Analyse du fichier"}</h2>
        {!line.shape && a.format !== "raster" && a.format !== "other" && (
          <label className="flex items-center gap-2 text-sm">
            Unité du fichier
            <select className="select !w-auto !py-1.5" value={a.appliedUnit} onChange={(e) => onUnit(e.target.value)}>
              {[["mm", "millimètres"], ["cm", "centimètres"], ["m", "mètres"], ["in", "pouces"], ["ft", "pieds"]].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            {a.unitConfidence === "header" ? <span className="text-xs text-kaki">lue dans le fichier</span> : <span className="text-xs text-orange">à confirmer</span>}
          </label>
        )}
      </div>
      {stats.length > 0 && (
        <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          {stats.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3 border-b border-black/5 py-1.5"><dt className="text-black/65">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>
          ))}
        </dl>
      )}
      {issues.length > 0 && (
        <ul className="mt-4 space-y-2">
          {issues.map((i, n) => (
            <li key={n} className={`flex gap-2 rounded-lg px-3 py-2 text-sm ${i.severity === "error" ? "bg-red-50 text-red-800" : i.severity === "warning" ? "bg-orange/10 text-orange-dark" : "bg-sand text-black/70"}`}>
              {i.severity === "error" ? <XCircle size={16} className="mt-0.5 shrink-0" /> : i.severity === "warning" ? <AlertTriangle size={16} className="mt-0.5 shrink-0" /> : <Info size={16} className="mt-0.5 shrink-0" />}
              {i.message}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function LineConfig({ line, catalog, q, onChange, onRemove, onReshape }: { line: CartLine; catalog: Catalog; q?: QuoteLineResult; onChange: (p: Partial<CartLine>) => void; onRemove: () => void; onReshape: (s: ShapeSpec) => void }) {
  const isRaster = line.analysis.format === "raster";
  const mats = catalog.materials.filter((m) => (line.options.operation === "engrave" ? m.operations.includes("engrave") : m.operations.includes("cut")));
  const mat = catalog.materials.find((m) => m.id === line.materialId);
  const fam = mat?.family ?? mats[0]?.family ?? "";
  const families = [...new Set(mats.map((m) => m.family))];
  const setOpt = (p: Partial<LineOptions>) => onChange({ options: { ...line.options, ...p } });
  const pickMaterial = (id: string) => {
    const m = catalog.materials.find((x) => x.id === id);
    onChange({ materialId: id, thicknessId: m?.thicknesses[0]?.id ?? "" });
  };
  const th = mat?.thicknesses.find((t) => t.id === line.thicknessId);
  return (
    <div className="card space-y-4 p-5">
      <div className="flex items-start justify-between gap-3">
        <h2 className="truncate text-lg font-bold">{line.fileName}</h2>
        <button onClick={onRemove} className="text-black/65 hover:text-red-600" aria-label="Supprimer"><Trash2 size={18} /></button>
      </div>
      {line.shape && (
        <div className="rounded-xl bg-sand/60 p-3">
          <p className="label">Dimensions de la forme</p>
          <ShapeDims spec={line.shape as ShapeSpec} onChange={onReshape} />
          {line.shapeError && <p className="mt-2 text-sm text-red-700">{line.shapeError}</p>}
        </div>
      )}
      <div>
        <label className="label">Type de prestation</label>
        <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-sand p-1 text-sm">
          {([["cut", "Découpe"], ["cut+engrave", "Découpe + gravure"], ["engrave", "Gravure"]] as const).map(([v, l]) => (
            <button key={v} disabled={isRaster && v !== "engrave"} onClick={() => setOpt({ operation: v })} className={`rounded-lg px-2 py-2 font-semibold ${line.options.operation === v ? "bg-white shadow" : "text-black/65"} disabled:opacity-30`}>{l}</button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Famille</label>
          <select className="select" value={fam} onChange={(e) => pickMaterial(mats.find((m) => m.family === e.target.value)?.id ?? "")}>
            {families.map((f) => <option key={f} value={f}>{catalog.families[f] ?? f}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Épaisseur</label>
          <select className="select" value={line.thicknessId} onChange={(e) => onChange({ thicknessId: e.target.value })}>
            {mat?.thicknesses.map((t) => <option key={t.id} value={t.id}>{num(t.thickness, 2)} mm{t.inStock ? "" : " (sur appro.)"}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label className="label">Matière et nuance</label>
        <select className="select" value={line.materialId} onChange={(e) => pickMaterial(e.target.value)}>
          {mats.filter((m) => m.family === fam).map((m) => <option key={m.id} value={m.id}>{m.name}{m.grade ? ` — ${m.grade}` : ""}{m.instantQuote === false ? " (sur devis)" : ""}</option>)}
        </select>
        {mat && <p className="mt-1.5 text-xs text-black/65">{mat.description}{mat.color ? ` · Couleur : ${mat.color}` : ""}{mat.finish ? ` · Finition : ${mat.finish}` : ""}</p>}
      </div>
      {isRaster && (
        <div className="grid grid-cols-2 gap-3">
          {(["w", "h"] as const).map((k) => (
            <div key={k}>
              <label className="label">{k === "w" ? "Largeur gravure (mm)" : "Hauteur gravure (mm)"}</label>
              <input type="number" min={5} className="input" value={line.options.rasterSize?.[k] ?? ""} onChange={(e) => {
                const v = Math.max(1, +e.target.value);
                const ratio = line.analysis.height / line.analysis.width;
                setOpt({ rasterSize: k === "w" ? { w: v, h: Math.round(v * ratio) } : { h: v, w: Math.round(v / ratio) } });
              }} />
            </div>
          ))}
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="label">Quantité</label>
          <QtyInput value={line.quantity} onCommit={(q) => onChange({ quantity: q })} />
        </div>
        <div>
          <label className="label">Tolérance proposée</label>
          <div className="input bg-sand/50">{th ? `± ${num(th.tolerance, 2)} mm` : "—"}</div>
        </div>
      </div>
      {mat?.grainDirection && (
        <div>
          <label className="label">{mat.family.includes("bois") || mat.family === "contreplaque" ? "Sens du fil du bois" : "Sens du brossage"}</label>
          <select className="select" value={line.options.grain} onChange={(e) => setOpt({ grain: e.target.value as LineOptions["grain"] })}>
            <option value="libre">Indifférent (optimise la matière)</option>
            <option value="horizontal">Parallèle à la largeur</option>
            <option value="vertical">Parallèle à la hauteur</option>
          </select>
        </div>
      )}
      {/* prix de la ligne */}
      <div className="rounded-2xl bg-kaki-dark p-4 text-cream">
        {!q ? (
          <p className="flex items-center gap-2 text-sm"><Loader2 size={16} className="animate-spin" />Calcul…</p>
        ) : q.ok && q.price ? (
          <>
            <div className="flex items-end justify-between">
              <div><p className="text-xs text-cream/75">Prix unitaire HT</p><p className="font-display text-3xl font-bold">{eur(q.price.unitHT)}</p></div>
              <div className="text-right"><p className="text-xs text-cream/75">Total HT</p><p className="font-display text-xl font-bold text-orange">{eur(q.price.totalHT)}</p></div>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 border-t border-cream/10 pt-3 text-xs text-cream/70">
              <span>Poids unitaire<br /><b className="text-cream">{kg(q.price.unitWeightKg)}</b></span>
              <span>Poids total<br /><b className="text-cream">{kg(q.price.totalWeightKg)}</b></span>
              <span>Délai estimatif<br /><b className="text-cream">{q.price.leadDays} j ouvrés</b></span>
            </div>
            {q.tiers && (
              <details className="mt-3 text-xs">
                <summary className="cursor-pointer text-cream/70">Prix selon la quantité (avant minimum de commande)</summary>
                <table className="mt-2 w-full">
                  <tbody>
                    {q.tiers.map((t) => (
                      <tr key={t.qty} className={t.qty === line.quantity ? "text-orange" : ""}>
                        <td className="py-0.5">{t.qty} pièce{t.qty > 1 ? "s" : ""}</td><td className="text-right">{eur(t.unitHT)} / pièce</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
            )}
          </>
        ) : (
          <div className="text-sm">
            <p className="font-bold text-orange">Sur devis</p>
            <p className="mt-1 text-cream/75">{q.manualReason}</p>
            <Link href={mat && ["inox", "acier", "aluminium"].includes(mat.family) ? `/devis-metal?matiere=${mat.family}` : `/contact?sujet=devis${mat ? `&matiere=${encodeURIComponent(`${mat.name}${th ? ` ${num(th.thickness)} mm` : ""} – ${line.quantity} pièce${line.quantity > 1 ? "s" : ""}`)}` : ""}`} className="btn btn-orange mt-3 !py-2 text-sm">Demander un devis</Link>
          </div>
        )}
      </div>
    </div>
  );
}

function Summary(props: {
  quote: ReturnType<typeof useQuote>["data"]; loading: boolean; error: string | null; postal: string; setPostal: (s: string) => void;
  country: string; setCountry: (s: string) => void; shippingId?: string; setShippingId: (s?: string) => void; onPdf: () => void; pdfBusy: boolean;
  estimate?: boolean;
}) {
  const { quote: q } = props;
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Récapitulatif</h2>
        {props.loading && <Loader2 size={16} className="animate-spin text-orange" />}
      </div>
      {props.error && <p className="mt-2 text-sm text-red-600">{props.error}</p>}
      <div className="mt-4 grid grid-cols-[90px_1fr] gap-2">
        <select className="select" value={props.country} onChange={(e) => props.setCountry(e.target.value)}>
          {["FR", "BE", "LU", "CH", "DE", "ES", "IT", "NL", "PT"].map((c) => <option key={c}>{c}</option>)}
        </select>
        <input className="input" placeholder="Code postal de livraison" value={props.postal} onChange={(e) => props.setPostal(e.target.value.trim())} />
      </div>
      {q?.shipping && q.shipping.length > 0 && (
        <div className="mt-3 space-y-1.5">
          {q.shipping.map((s) => (
            <label key={s.id} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm ${props.shippingId === s.id ? "border-orange bg-orange/5" : "border-black/10"}`}>
              <input type="radio" name="ship" className="accent-orange" checked={props.shippingId === s.id} onChange={() => props.setShippingId(s.id)} />
              <span className="flex-1">{s.label}{s.transitDays ? <span className="text-black/65"> · {s.transitDays} j</span> : null}</span>
              <b>{s.priceHT == null ? "Sur devis" : s.priceHT === 0 ? "Gratuit" : eur(s.priceHT)}</b>
            </label>
          ))}
          {q.shipping.length <= 2 && <p className="text-xs text-black/65">Les tarifs transporteurs s&apos;affichent dès que les grilles ou l&apos;API transporteur sont configurées par l&apos;atelier.</p>}
        </div>
      )}
      {q && (
        <dl className="mt-4 space-y-1.5 text-sm">
          <Row k="Pièces HT" v={eur(q.totals.partsHT)} />
          {q.totals.minimumSurcharge > 0 && <Row k="Complément minimum de commande" v={eur(q.totals.minimumSurcharge)} />}
          <Row k="Transport et emballage HT" v={q.chosenShipping ? (q.chosenShipping.priceHT == null ? "Sur devis" : eur(q.totals.shippingHT)) : "—"} />
          <Row k="Total HT" v={eur(q.totals.totalHT)} strong />
          <Row k={`TVA ${num(q.vatRate * 100)} %`} v={eur(q.totals.vat)} />
          <Row k="Total TTC" v={eur(q.totals.totalTTC)} strong />
          {props.estimate && <p className="rounded-lg bg-orange/10 px-3 py-2 text-xs text-orange-dark">Prix estimatif : la grille tarifaire est en cours de validation. Le prix est confirmé par l&apos;atelier avant tout paiement.</p>}
          {q.parcel && <p className="pt-2 text-xs text-black/65">Colis estimé : {q.parcel.lengthMm} × {q.parcel.widthMm} × {q.parcel.heightMm} mm · {kg(q.parcel.totalKg)}{q.parcel.oversize ? " · hors format" : ""}</p>}
          {q.leadDays && <p className="text-xs text-black/65">Délai de fabrication estimatif : {q.leadDays} jours ouvrés (indicatif).</p>}
        </dl>
      )}
      <div className="mt-5 grid gap-2">
        <button className="btn btn-ghost text-kaki-dark" onClick={props.onPdf} disabled={!q || props.pdfBusy}>
          {props.pdfBusy ? <Loader2 size={16} className="animate-spin" /> : <FileDown size={16} />}Télécharger le devis PDF
        </button>
        <Link href="/panier" className={`btn btn-orange ${!q || q.manual ? "pointer-events-none opacity-50" : ""}`}>Commander</Link>
        {q?.manual && <p className="text-xs text-orange-dark">Une ou plusieurs pièces sont chiffrées sur devis : envoyez votre demande, l&apos;atelier vous répond avec un prix ferme.</p>}
      </div>
    </div>
  );
}

const Row = ({ k, v, strong }: { k: string; v: string; strong?: boolean }) => (
  <div className={`flex justify-between ${strong ? "border-t border-black/10 pt-1.5 font-display text-base font-bold" : ""}`}><dt>{k}</dt><dd>{v}</dd></div>
);


function QtyInput({ value, onCommit }: { value: number; onCommit: (q: number) => void }) {
  const [txt, setTxt] = useState(String(value));
  useEffect(() => { setTxt(String(value)); }, [value]);
  const clamp = (n: number) => Math.min(100000, Math.max(1, Math.floor(n)));
  const commit = (raw: string) => {
    const n = parseInt(raw, 10);
    const q = Number.isFinite(n) && n > 0 ? clamp(n) : value;
    setTxt(String(q));
    if (q !== value) onCommit(q);
  };
  const step = (d: number) => onCommit(clamp(value + d));
  return (
    <div className="flex items-stretch gap-1">
      <button type="button" aria-label="Diminuer la quantité" className="btn btn-ghost px-3" onClick={() => step(-1)} disabled={value <= 1}>−</button>
      <input
        type="text" inputMode="numeric" pattern="[0-9]*" aria-label="Quantité"
        className="input text-center min-w-0" value={txt}
        onChange={(e) => {
          const v = e.target.value.replace(/[^0-9]/g, "");
          setTxt(v);
          const n = parseInt(v, 10);
          if (n > 0) onCommit(clamp(n));
        }}
        onBlur={(e) => commit(e.target.value)}
        onFocus={(e) => e.target.select()}
      />
      <button type="button" aria-label="Augmenter la quantité" className="btn btn-ghost px-3" onClick={() => step(1)}>+</button>
    </div>
  );
}
