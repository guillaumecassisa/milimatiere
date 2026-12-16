"use client";
import { Fragment, useMemo, useState } from "react";
import { Download, Upload } from "lucide-react";
import type { Material } from "@/lib/pricing/types";
import { eur, num } from "@/lib/format";

export function MaterialsAdmin({ materials, families, canEdit }: { materials: Material[]; families: Record<string, string>; canEdit: boolean }) {
  const [q, setQ] = useState("");
  const [fam, setFam] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [pct, setPct] = useState(0);
  const [report, setReport] = useState<string | null>(null);
  const list = useMemo(() => materials.filter((m) => (!fam || m.family === fam) && `${m.name} ${m.sku} ${m.grade ?? ""}`.toLowerCase().includes(q.toLowerCase())), [materials, q, fam]);
  const importCsv = async (file: File, dry: boolean) => {
    const r = await fetch(`/api/admin/materials/import${dry ? "?dry=1" : ""}`, { method: "POST", body: await file.text() });
    const j = await r.json();
    setReport(j.error ?? (j.errors?.length ? j.errors.join("\n") : `${dry ? "Simulation" : "Import"} : ${j.materials} matières, ${j.thicknesses} épaisseurs.`));
  };
  return (
    <>
      <div className="card flex flex-wrap items-center gap-3 p-4">
        <input className="input !w-64" placeholder="Rechercher" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="select !w-auto" value={fam} onChange={(e) => setFam(e.target.value)}><option value="">Toutes familles</option>{Object.entries(families).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <span className="text-sm text-black/50">{list.length} références</span>
        <a href="/api/admin/materials/export" className="btn btn-ghost ml-auto !py-2 text-sm"><Download size={15} />Exporter CSV</a>
        <label className={`btn btn-orange !py-2 text-sm ${canEdit ? "" : "pointer-events-none opacity-40"}`}><Upload size={15} />Importer CSV<input type="file" accept=".csv" className="hidden" onChange={(e) => e.target.files?.[0] && importCsv(e.target.files[0], false)} /></label>
      </div>
      <div className="card flex flex-wrap items-center gap-3 p-4 text-sm">
        <b>Mise à jour groupée des prix de vente</b>
        <input type="number" className="input !w-24" value={pct} onChange={(e) => setPct(+e.target.value)} /> %
        <span className="text-black/55">sur les {list.length} références filtrées — aperçu : {list[0]?.thicknesses[0] ? `${list[0].name} ${list[0].thicknesses[0].thickness} mm : ${eur(list[0].thicknesses[0].salePriceM2)} → ${eur(list[0].thicknesses[0].salePriceM2 * (1 + pct / 100))}/m²` : "—"}</span>
        <span className="text-xs text-black/45">Application : exportez, ajustez, puis réimportez (contrôle et journalisation).</span>
      </div>
      {report && <pre className="card whitespace-pre-wrap p-4 text-xs">{report}</pre>}
      {!canEdit && <p className="text-xs text-black/50">Modification réservée aux administrateurs, sur base de production.</p>}
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-sand text-left text-xs uppercase tracking-wide text-black/55"><tr><th className="p-3">SKU</th><th className="p-3">Nom</th><th className="p-3">Famille</th><th className="p-3">Nuance</th><th className="p-3">ρ kg/m³</th><th className="p-3">Épaisseurs</th><th className="p-3">Fabrication</th><th className="p-3">Stock</th><th className="p-3">Statut</th></tr></thead>
          <tbody>
            {list.map((m) => (
              <Fragment key={m.id}>
                <tr onClick={() => setOpen(open === m.id ? null : m.id)} className="cursor-pointer border-t border-black/5 hover:bg-sand/40">
                  <td className="p-3 font-mono text-xs">{m.sku}</td><td className="p-3 font-semibold">{m.name}</td><td className="p-3">{families[m.family]}</td><td className="p-3">{m.grade ?? "—"}</td>
                  <td className="p-3">{num(m.density, 0)}</td><td className="p-3">{m.thicknesses.length}</td><td className="p-3 text-xs">{m.sourcing === "interne" ? <b className="text-kaki-dark">Atelier</b> : <span title={m.suppliers.join(", ")}>Sous-traitée<br /><span className="text-black/45">{m.suppliers.slice(0, 3).join(", ")}{m.suppliers.length > 3 ? "…" : ""}</span></span>}</td><td className="p-3">{m.thicknesses.reduce((s, t) => s + t.stockSheets, 0)} pl.</td>
                  <td className="p-3"><span className={`rounded-full px-2 py-0.5 text-xs font-bold ${m.active ? "bg-kaki/15 text-kaki-dark" : "bg-black/5 text-black/50"}`}>{m.active ? "Actif" : "Inactif"}</span>{m.isDemo && <span className="ml-1 rounded-full bg-orange/15 px-2 py-0.5 text-xs font-bold text-orange-dark">démo</span>}</td>
                </tr>
                {open === m.id && (
                  <tr className="bg-cream"><td colSpan={9} className="p-3">
                    <table className="w-full text-xs"><thead className="text-left text-black/50"><tr><th>Ép.</th><th>Plaque</th><th>Achat €/m²</th><th>Vente €/m²</th><th>Perte</th><th>Vitesse mm/min</th><th>Amorçage s</th><th>Tol.</th><th>Stock / mini</th><th>Appro j</th></tr></thead>
                      <tbody>{m.thicknesses.map((t) => <tr key={t.id} className="border-t border-black/5"><td className="py-1">{t.thickness}</td><td>{t.sheetW}×{t.sheetH}</td><td>{eur(t.purchasePriceM2)}</td><td>{eur(t.salePriceM2)}</td><td>{num(t.lossCoef * 100)} %</td><td>{t.cutSpeed}</td><td>{t.pierceTimeS}</td><td>±{t.tolerance}</td><td className={t.stockSheets <= t.minStockSheets ? "text-orange-dark" : ""}>{t.stockSheets} / {t.minStockSheets}</td><td>{t.leadDays}</td></tr>)}</tbody>
                    </table>
                  </td></tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
