"use client";
import { useState } from "react";
import { eur } from "@/lib/format";

/** Simulateur interne : coût de revient estimé et prix conseillé. Jamais visible par les partenaires. */
export type SimInput = { material: number; machineMin: number; machineRate: number; labourMin: number; labourRate: number; prep: number; packaging: number; lossPct: number; transport: number; marginPct: number; qty: number };
export function simulate(i: SimInput) {
  const perPiece = i.material * (1 + i.lossPct) + (i.machineMin / 60) * i.machineRate + (i.labourMin / 60) * i.labourRate;
  const fixed = i.prep + i.packaging + i.transport;
  const cost = perPiece * i.qty + fixed;
  const price = cost / Math.max(0.01, 1 - i.marginPct);
  return { perPiece, cost, price, unitPrice: price / Math.max(1, i.qty), margin: price - cost };
}

export function Simulator({ init }: { init?: Partial<SimInput> }) {
  const [v, setV] = useState<SimInput>({ material: 0.8, machineMin: 3, machineRate: 35, labourMin: 2, labourRate: 30, prep: 0, packaging: 0.8, lossPct: 0.1, transport: 0, marginPct: 0.35, qty: 1, ...init });
  const r = simulate(v);
  const field = (k: keyof SimInput, label: string, step = 0.01, pct = false) => (
    <label key={k} className="text-xs"><span className="block text-black/65">{label}</span><input type="number" step={step} min={0} className="input mt-1 !py-1.5" value={pct ? Math.round(v[k] * 1000) / 10 : v[k]} onChange={(e) => setV({ ...v, [k]: (Number(e.target.value) || 0) / (pct ? 100 : 1) })} /></label>
  );
  return (
    <div className="rounded-2xl bg-sand/60 p-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {field("qty", "Quantité", 1)}{field("material", "Matière / pièce (€)")}{field("lossPct", "Pertes (%)", 0.01, true)}{field("machineMin", "Machine (min/pièce)", 0.1)}
        {field("machineRate", "Coût machine (€/h)", 1)}{field("labourMin", "Main-d'œuvre (min/pièce)", 0.1)}{field("labourRate", "Main-d'œuvre (€/h)", 1)}{field("prep", "Préparation (€/commande)")}
        {field("packaging", "Emballage (€)")}{field("transport", "Transport (€)")}{field("marginPct", "Marge (%)", 0.01, true)}
      </div>
      <p className="mt-3 text-sm">Coût estimé : <strong className="tabular">{eur(r.cost)}</strong> ({eur(r.perPiece)} / pièce hors frais fixes) · prix conseillé : <strong className="tabular">{eur(r.price)} HT</strong> soit {eur(r.unitPrice)} / pièce · marge {eur(r.margin)}</p>
      <p className="text-xs text-black/65">Estimation à partir des paramètres saisis, à confronter aux temps et coûts réels mesurés.</p>
    </div>
  );
}
