"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useQuote } from "@/components/configurator/use-quote";
import { cart, type CartLine } from "@/lib/client/cart";
import { eur, kg } from "@/lib/format";

type Cat = { materials: { id: string; name: string; family: string; operations: string[]; thicknesses: { id: string; thickness: number }[] }[] };
const FONTS = [["Space Grotesk Variable", "Moderne"], ["Georgia", "Classique"], ["Courier New", "Machine"]];

export function Personalizer() {
  const router = useRouter();
  const [cat, setCat] = useState<Cat | null>(null);
  const [cfg, setCfg] = useState({ w: 200, h: 80, radius: 6, holes: true, text: "Votre texte", textHeight: 22, font: FONTS[0][0], materialId: "", thicknessId: "", qty: 1 });
  const [line, setLine] = useState<CartLine | null>(null);
  useEffect(() => { fetch("/api/catalog").then((r) => r.json()).then((c: Cat) => {
    setCat(c);
    const m = c.materials.find((x) => x.operations.includes("cut") && x.operations.includes("engrave"));
    if (m) setCfg((s) => ({ ...s, materialId: m.id, thicknessId: m.thicknesses[0]?.id }));
  }); }, []);
  const geomKey = JSON.stringify([cfg.w, cfg.h, cfg.radius, cfg.holes, cfg.text, cfg.textHeight]);
  useEffect(() => {
    const t = setTimeout(async () => {
      const r = await fetch("/api/shop", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ w: cfg.w, h: cfg.h, radius: cfg.radius, holes: cfg.holes, text: cfg.text, textHeight: cfg.textHeight }) });
      if (!r.ok) return;
      const j = await r.json();
      setLine({ key: "shop-" + Date.now().toString(36), fileName: `Plaque « ${cfg.text.slice(0, 24)} »`, token: j.token, analysis: j.analysis, geometry: j.geometry, materialId: "", thicknessId: "", quantity: 1, options: { operation: "cut+engrave", deburr: false, film: false, grain: "libre" } });
    }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geomKey]);
  const current = line ? { ...line, materialId: cfg.materialId, thicknessId: cfg.thicknessId, quantity: cfg.qty } : null;
  const { data, loading } = useQuote(current && cfg.materialId ? [current] : []);
  const q = data?.lines[0];
  const mats = cat?.materials.filter((m) => m.operations.includes("cut") && m.operations.includes("engrave")) ?? [];
  const mat = mats.find((m) => m.id === cfg.materialId);
  const set = (p: Partial<typeof cfg>) => setCfg((s) => ({ ...s, ...p }));
  const S = 1.6;
  return (
    <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr]">
      <div className="tex-grid grid min-h-[360px] place-items-center rounded-3xl border border-black/10 bg-white p-6">
        <svg viewBox={`-10 -10 ${cfg.w + 20} ${cfg.h + 20}`} style={{ width: "100%", maxWidth: cfg.w * S, maxHeight: 420 }}>
          <rect x="0" y="0" width={cfg.w} height={cfg.h} rx={cfg.radius} fill={mat?.family === "plastiques" ? "#e6eef0" : mat?.family?.match(/acier|inox|alu|metaux/) ? "#9aa0a0" : "#cfae7f"} stroke="#30392A" strokeWidth="0.8" />
          {cfg.holes && [Math.max(8, cfg.radius + 2), cfg.w - Math.max(8, cfg.radius + 2)].map((x) => <circle key={x} cx={x} cy={cfg.h / 2} r="2.25" fill="#FAF9F5" stroke="#30392A" strokeWidth="0.6" />)}
          <text x={cfg.w / 2} y={cfg.h / 2} dominantBaseline="central" textAnchor="middle" fontFamily={cfg.font} fontWeight="700" fontSize={cfg.textHeight} fill="#30392A" opacity="0.85" textLength={Math.min(cfg.w - 24, cfg.text.length * cfg.textHeight * 0.62) || undefined} lengthAdjust="spacingAndGlyphs">{cfg.text}</text>
        </svg>
      </div>
      <div className="card space-y-4 p-6">
        <p className="eyebrow text-kaki">Exemple de produit personnalisable</p>
        <h2 className="text-2xl font-bold">Plaque gravée personnalisée</h2>
        <div><label className="label">Texte gravé</label><input className="input" maxLength={60} value={cfg.text} onChange={(e) => set({ text: e.target.value })} /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">Police</label><select className="select" value={cfg.font} onChange={(e) => set({ font: e.target.value })}>{FONTS.map(([f, l]) => <option key={f} value={f}>{l}</option>)}</select></div>
          <div><label className="label">Hauteur du texte (mm)</label><input type="number" className="input" min={4} max={120} value={cfg.textHeight} onChange={(e) => set({ textHeight: +e.target.value || 10 })} /></div>
          <div><label className="label">Largeur (mm)</label><input type="number" className="input" min={30} max={600} value={cfg.w} onChange={(e) => set({ w: Math.min(600, Math.max(30, +e.target.value)) })} /></div>
          <div><label className="label">Hauteur (mm)</label><input type="number" className="input" min={20} max={400} value={cfg.h} onChange={(e) => set({ h: Math.min(400, Math.max(20, +e.target.value)) })} /></div>
          <div><label className="label">Matière</label><select className="select" value={cfg.materialId} onChange={(e) => { const m = mats.find((x) => x.id === e.target.value); set({ materialId: e.target.value, thicknessId: m?.thicknesses[0]?.id ?? "" }); }}>{mats.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
          <div><label className="label">Épaisseur</label><select className="select" value={cfg.thicknessId} onChange={(e) => set({ thicknessId: e.target.value })}>{mat?.thicknesses.map((t) => <option key={t.id} value={t.id}>{t.thickness} mm</option>)}</select></div>
          <div><label className="label">Quantité</label><input type="number" className="input" min={1} value={cfg.qty} onChange={(e) => set({ qty: Math.max(1, +e.target.value | 0) })} /></div>
          <label className="flex items-end gap-2 pb-3 text-sm"><input type="checkbox" className="accent-orange" checked={cfg.holes} onChange={(e) => set({ holes: e.target.checked })} />Trous de fixation</label>
        </div>
        <div className="flex items-end justify-between rounded-2xl bg-kaki-dark p-4 text-cream">
          {loading || !q ? <Loader2 className="animate-spin" /> : q.ok && q.price ? (
            <><div><p className="text-xs text-cream/60">Prix unitaire HT</p><p className="font-display text-3xl font-bold">{eur(q.price.unitHT)}</p></div><p className="text-sm text-cream/70">{kg(q.price.unitWeightKg)} · {q.price.leadDays} j</p></>
          ) : <p className="text-sm text-orange">{q.manualReason}</p>}
        </div>
        <button className="btn btn-orange w-full" disabled={!q?.ok || !current} onClick={() => { if (current) { cart.set([...cart.get(), { ...current, key: "shop-" + Math.random().toString(36).slice(2) }]); router.push("/panier"); } }}>Ajouter au panier</button>
      </div>
    </div>
  );
}
