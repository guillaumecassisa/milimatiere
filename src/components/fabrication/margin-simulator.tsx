"use client";
/**
 * Simulateur de marge pour les vendeurs : prix de fabrication réel (moteur de devis, fichier ou forme)
 * + prix de vente, commission et frais d'envoi saisis par le vendeur → marge par vente et par mois.
 */
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Upload, Loader2 } from "lucide-react";
import { ShapePicker, ShapeDims, DEFAULT_SHAPES, shapeIsComplete, type ShapeSpec } from "@/components/configurator/shape-form";
import { eur } from "@/lib/format";

type Mat = { id: string; name: string; instantQuote?: boolean; thicknesses: { id: string; thickness: number }[] };
type Quote = { lines: { ok: boolean; manualReason?: string; price?: { unitHT: number; totalHT: number } }[]; totals: { partsHT: number; minimumSurcharge: number; totalHT: number } };
const ACCEPT = ["dxf", "svg"];

export function MarginSimulator({ initialShape, initialMaterial, initialThickness = 3 }: { initialShape?: ShapeSpec; initialMaterial?: string; initialThickness?: number }) {
  const [mode, setMode] = useState<"fichier" | "forme">(initialShape ? "forme" : "fichier");
  const [shape, setShape] = useState<ShapeSpec>(initialShape ?? DEFAULT_SHAPES.rectangle);
  const [token, setToken] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [dims, setDims] = useState<string | null>(null);
  const [mats, setMats] = useState<Mat[]>([]);
  const [estimate, setEstimate] = useState(false);
  const [matId, setMatId] = useState(""); const [thId, setThId] = useState("");
  const [engrave, setEngrave] = useState(false);
  const [qty, setQty] = useState(1); const [perMonth, setPerMonth] = useState(20);
  const [sale, setSale] = useState(19.9); const [shipCharged, setShipCharged] = useState(4.9);
  const [commission, setCommission] = useState(0); const [shipCost, setShipCost] = useState<number | "">("");
  const [vat, setVat] = useState(false);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [busy, setBusy] = useState(false); const [error, setError] = useState<string | null>(null);

  useEffect(() => { fetch("/api/catalog").then((r) => r.json()).then((c) => { setEstimate(c.source !== "database"); const w = (c.materials as Mat[]).filter((m) => m.instantQuote); setMats(w); const m0 = w.find((m) => m.id === initialMaterial) ?? w[0]; if (m0) { setMatId(m0.id); setThId(m0.thicknesses.find((t) => t.thickness === initialThickness)?.id ?? m0.thicknesses[0].id); } }).catch(() => setError("Catalogue indisponible.")); }, [initialMaterial, initialThickness]);
  const mat = mats.find((m) => m.id === matId);

  // forme : régénère le jeton à chaque changement de cote
  useEffect(() => {
    if (mode !== "forme" || !shapeIsComplete(shape)) return;
    const t = setTimeout(async () => {
      const r = await fetch("/api/shape", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(shape) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { setError(j.error ?? "Forme invalide."); setToken(null); return; }
      setError(null); setToken(j.token); setDims(`${Math.round(j.analysis.width)} × ${Math.round(j.analysis.height)} mm`);
    }, 300);
    return () => clearTimeout(t);
  }, [mode, shape]);

  async function upload(f: File) {
    const ext = f.name.split(".").pop()?.toLowerCase() ?? "";
    if (!ACCEPT.includes(ext)) { setError("Pour un prix immédiat : fichier DXF ou SVG. Les autres formats sont chiffrés sur devis."); return; }
    setBusy(true); setError(null);
    const fd = new FormData(); fd.append("file", f);
    const r = await fetch("/api/analyze", { method: "POST", body: fd });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setError(j.error ?? "Fichier refusé."); return; }
    setToken(j.token); setFileName(f.name); setDims(`${Math.round(j.analysis.width)} × ${Math.round(j.analysis.height)} mm`);
    setEngrave(j.analysis.engraveLength > 0);
  }

  useEffect(() => {
    if (!token || !matId || !thId) return;
    const t = setTimeout(async () => {
      setBusy(true);
      const r = await fetch("/api/quote", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lines: [{ key: "sim", token, materialId: matId, thicknessId: thId, quantity: qty, options: { operation: engrave ? "cut+engrave" : "cut", deburr: false, film: false, grain: "libre" } }] }) });
      const j = await r.json().catch(() => null);
      setBusy(false);
      if (!r.ok || !j) { setError(j?.error ?? "Calcul impossible."); setQuote(null); return; }
      setQuote(j);
    }, 250);
    return () => clearTimeout(t);
  }, [token, matId, thId, qty, engrave]);

  const line = quote?.lines[0];
  const res = useMemo(() => {
    if (!line?.ok || !quote) return null;
    const fabHT = quote.totals.totalHT; // par commande, minimum de commande inclus, hors livraison
    const k = vat ? 1.2 : 1; // assujetti : on raisonne HT ; sinon tout en TTC
    const revenue = (sale + shipCharged) / k;
    const fees = ((sale + shipCharged) * commission) / 100 / k;
    const cost = vat ? fabHT + (shipCost === "" ? 0 : Number(shipCost)) / 1.2 : fabHT * 1.2 + (shipCost === "" ? 0 : Number(shipCost));
    const margin = revenue - fees - cost;
    return { fabHT, fabTTC: fabHT * 1.2, min: quote.totals.minimumSurcharge, margin, monthly: margin * perMonth, rate: revenue > 0 ? margin / revenue : 0 };
  }, [line, quote, sale, shipCharged, commission, shipCost, vat, perMonth]);

  const num = (v: string) => Math.max(0, Number(v.replace(",", ".")) || 0);
  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
      <div className="card space-y-5 p-5 sm:p-6">
        <div role="tablist" aria-label="Source" className="grid grid-cols-2 gap-2 rounded-full bg-black/5 p-1 text-sm font-semibold">
          {(["fichier", "forme"] as const).map((m) => <button key={m} role="tab" aria-selected={mode === m} type="button" onClick={() => { setMode(m); setToken(null); setQuote(null); setDims(null); }} className={`rounded-full px-3 py-2 ${mode === m ? "bg-white shadow-sm" : ""}`}>{m === "fichier" ? "Mon fichier SVG / DXF" : "Une forme simple"}</button>)}
        </div>
        {mode === "fichier" ? (
          <label className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-black/15 bg-white px-4 py-8 text-center hover:border-anthracite">
            {busy ? <Loader2 className="animate-spin" /> : <Upload size={22} />}
            <span className="font-semibold">{fileName ?? "Déposer mon fichier"}</span>
            <span className="text-xs text-black/65">{dims ? `${dims} · ` : ""}SVG ou DXF, à l&apos;échelle 1, en millimètres</span>
            <input type="file" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ""; }} />
          </label>
        ) : (
          <div className="space-y-3"><ShapePicker value={shape.shape} onPick={(s) => setShape(DEFAULT_SHAPES[s])} /><ShapeDims spec={shape} onChange={setShape} />{dims && <p className="text-xs text-black/65">{dims}</p>}</div>
        )}
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="text-sm"><span className="label">Essence</span><select className="input" value={matId} onChange={(e) => { setMatId(e.target.value); const m = mats.find((x) => x.id === e.target.value); setThId(m?.thicknesses.find((t) => t.thickness === 3)?.id ?? m?.thicknesses[0]?.id ?? ""); }}>{mats.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
          <label className="text-sm"><span className="label">Épaisseur</span><select className="input" value={thId} onChange={(e) => setThId(e.target.value)}>{mat?.thicknesses.map((t) => <option key={t.id} value={t.id}>{String(t.thickness).replace(".", ",")} mm</option>)}</select></label>
          <label className="text-sm"><span className="label">Pièces par commande</span><input type="number" min={1} max={1000} className="input" value={qty} onChange={(e) => setQty(Math.max(1, Math.floor(num(e.target.value))) || 1)} /></label>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-orange" checked={engrave} onChange={(e) => setEngrave(e.target.checked)} /> Avec gravure (traits sur un calque « gravure » ou en bleu)</label>
        <hr className="border-black/10" />
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm"><span className="label">Votre prix de vente TTC</span><input inputMode="decimal" className="input" value={sale} onChange={(e) => setSale(num(e.target.value))} /></label>
          <label className="text-sm"><span className="label">Livraison facturée au client TTC</span><input inputMode="decimal" className="input" value={shipCharged} onChange={(e) => setShipCharged(num(e.target.value))} /></label>
          <label className="text-sm"><span className="label">Commission de la plateforme (%)</span><input inputMode="decimal" className="input" value={commission} onChange={(e) => setCommission(Math.min(100, num(e.target.value)))} /></label>
          <label className="text-sm"><span className="label">Frais d&apos;envoi TTC (estimation)</span><input inputMode="decimal" className="input" placeholder="à confirmer" value={shipCost} onChange={(e) => setShipCost(e.target.value === "" ? "" : num(e.target.value))} /></label>
          <label className="text-sm"><span className="label">Ventes par mois</span><input type="number" min={1} className="input" value={perMonth} onChange={(e) => setPerMonth(Math.max(1, Math.floor(num(e.target.value))) || 1)} /></label>
          <label className="flex items-center gap-2 self-end pb-3 text-sm"><input type="checkbox" className="accent-orange" checked={vat} onChange={(e) => setVat(e.target.checked)} /> Je récupère la TVA</label>
        </div>
      </div>

      <div className="space-y-4">
        <div className="rounded-3xl bg-kaki-dark p-6 text-cream" aria-live="polite">
          {error ? <p className="text-sm text-orange">{error}</p>
            : !token ? <p className="text-cream/80">Déposez un fichier ou choisissez une forme pour voir le prix de fabrication et votre marge.</p>
            : line && !line.ok ? <p className="text-cream/80">{line.manualReason} <Link href="/fabrication-a-la-demande/demande" className="font-semibold text-orange">Demander un devis</Link></p>
            : !res ? <p className="flex items-center gap-2 text-cream/80"><Loader2 className="animate-spin" size={18} /> Calcul…</p>
            : <>
              <p className="text-sm text-cream/75">Votre marge par vente</p>
              <p className={`tabular font-display text-5xl font-bold ${res.margin < 0 ? "text-orange" : ""}`}>{eur(res.margin)}</p>
              <p className="mt-1 text-sm text-cream/75">soit {Math.round(res.rate * 100)} % · {eur(res.monthly)} pour {perMonth} ventes par mois</p>
              <dl className="mt-5 space-y-1.5 border-t border-cream/20 pt-4 text-sm">
                <div className="flex justify-between"><dt>Fabrication et préparation par commande</dt><dd className="tabular">{eur(res.fabHT)} HT · {eur(res.fabTTC)} TTC</dd></div>
                {res.min > 0 && <div className="flex justify-between text-cream/75"><dt>dont complément au minimum de commande</dt><dd className="tabular">{eur(res.min)} HT</dd></div>}
                <div className="flex justify-between"><dt>Frais d&apos;envoi</dt><dd className="tabular">{shipCost === "" ? "à confirmer" : `${eur(Number(shipCost))} TTC`}</dd></div>
              </dl>
            </>}
        </div>
        {estimate && <p className="max-w-[62ch] rounded-lg bg-orange/10 px-3 py-2 text-xs text-orange-dark">Prix de fabrication estimatif : la grille tarifaire est en cours de validation et le prix est confirmé avant tout paiement.</p>}
        <p className="max-w-[62ch] text-xs text-black/65">Prix de fabrication calculé en direct par notre moteur de devis, au tarif public des bois découpés à l&apos;atelier (format A3 maximum). Les références validées d&apos;un partenaire régulier reçoivent un tarif par palier qui peut différer. Commission et frais d&apos;envoi sont vos propres estimations.</p>
        <div className="flex flex-wrap gap-3"><Link href="/fabrication-a-la-demande/demande" className="btn btn-orange">Lancer ma production</Link><Link href="/espace-pro" className="btn btn-ghost">Nous confier mes commandes</Link></div>
      </div>
    </div>
  );
}
