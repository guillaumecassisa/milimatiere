"use client";
import { useState } from "react";
import { useApi, ErrorNote } from "@/components/fabrication/client";
import { Simulator } from "@/components/fabrication/simulator";
import { PRODUCT_STATUSES, PRODUCT_STATUS_LABELS } from "@/lib/fulfillment/types";

const URL = "/api/admin/fabrication";
const n = (v: FormDataEntryValue | null) => (v === null || v === "" ? null : Number(v));

export function PartnerForm({ p, demo }: { p: { company_id: string; status: string; auto_validate: boolean; auto_max_amount: number | null; auto_max_qty: number | null; notes: string }; demo: boolean }) {
  const { call, busy, error } = useApi();
  return (
    <form className="mt-4 grid gap-3 sm:grid-cols-4" onSubmit={(e) => { e.preventDefault(); if (demo) return; const f = new FormData(e.currentTarget); call(URL, { action: "partner_update", company_id: p.company_id, status: f.get("status"), auto_validate: f.has("auto"), auto_max_amount: n(f.get("max_amount")), auto_max_qty: n(f.get("max_qty")), notes: (f.get("notes") as string) || undefined }); }}>
      <label className="text-sm"><span className="label">Statut</span><select name="status" defaultValue={p.status} className="input"><option value="en_attente">En attente</option><option value="actif">Actif</option><option value="suspendu">Suspendu</option></select></label>
      <label className="text-sm"><span className="label">Montant max. auto (€ HT)</span><input name="max_amount" type="number" min={0} step="0.01" defaultValue={p.auto_max_amount ?? ""} className="input" /></label>
      <label className="text-sm"><span className="label">Quantité max. auto</span><input name="max_qty" type="number" min={1} defaultValue={p.auto_max_qty ?? ""} className="input" /></label>
      <label className="flex items-center gap-2 self-end pb-3 text-sm"><input type="checkbox" name="auto" defaultChecked={p.auto_validate} className="accent-orange" /> Validation automatique</label>
      <label className="text-sm sm:col-span-3"><span className="label">Notes internes (accord commercial, conditions)</span><textarea name="notes" rows={2} defaultValue={p.notes} className="input" /></label>
      <div className="self-end"><button className="btn btn-dark btn-sm" disabled={busy || demo}>Enregistrer</button></div>
      <p className="text-xs text-black/65 sm:col-span-4">Le mode automatique n&apos;accepte que les commandes complètes d&apos;un expéditeur vérifié, sur des références actives, sans anomalie ni doublon, sous les plafonds fixés. Il ne déclenche aucun paiement.</p>
      <div className="sm:col-span-4"><ErrorNote error={error} /></div>
    </form>
  );
}

type Tier = { min: number; unit_ht: number };
export function ProductReview({ p, demo }: { p: { id: string; status: string; price_tiers: Tier[]; personalization_ht: number; preparation_ht: number; packaging_ht: number; lead_days_estimate: number | null; costs: Record<string, number> | null }; demo: boolean }) {
  const { call, busy, error } = useApi();
  const [tiers, setTiers] = useState<Tier[]>(p.price_tiers.length ? p.price_tiers : [{ min: 1, unit_ht: 0 }]);
  const c = p.costs ?? {};
  return (
    <div className="mt-4 grid gap-6 xl:grid-cols-2">
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (demo) return; const f = new FormData(e.currentTarget); call(URL, { action: "product_update", id: p.id, status: f.get("status"), price_tiers: tiers.filter((t) => t.min > 0), personalization_ht: Number(f.get("perso")) || 0, preparation_ht: Number(f.get("prep")) || 0, packaging_ht: Number(f.get("pack")) || 0, lead_days_estimate: n(f.get("lead")) }); }}>
        <p className="text-sm font-bold">Tarif partenaire (HT)</p>
        {tiers.map((t, i) => <div key={i} className="flex items-center gap-2 text-sm"><span>dès</span><input aria-label="Quantité minimale" type="number" min={1} className="input w-24 !py-1.5" value={t.min} onChange={(e) => setTiers(tiers.map((x, j) => (j === i ? { ...x, min: Number(e.target.value) } : x)))} /><span>pièces :</span><input aria-label="Prix unitaire HT" type="number" min={0} step="0.01" className="input w-28 !py-1.5" value={t.unit_ht} onChange={(e) => setTiers(tiers.map((x, j) => (j === i ? { ...x, unit_ht: Number(e.target.value) } : x)))} /><span>€</span>{tiers.length > 1 && <button type="button" className="text-xs text-orange" onClick={() => setTiers(tiers.filter((_, j) => j !== i))}>retirer</button>}</div>)}
        <button type="button" className="text-xs font-semibold text-orange" onClick={() => setTiers([...tiers, { min: (tiers.at(-1)?.min ?? 1) * 10, unit_ht: tiers.at(-1)?.unit_ht ?? 0 }])}>+ palier</button>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <label className="text-xs"><span className="block text-black/65">Personnalisation / pièce</span><input name="perso" type="number" step="0.01" min={0} defaultValue={p.personalization_ht} className="input mt-1 !py-1.5" /></label>
          <label className="text-xs"><span className="block text-black/65">Préparation / ligne</span><input name="prep" type="number" step="0.01" min={0} defaultValue={p.preparation_ht} className="input mt-1 !py-1.5" /></label>
          <label className="text-xs"><span className="block text-black/65">Conditionnement / colis</span><input name="pack" type="number" step="0.01" min={0} defaultValue={p.packaging_ht} className="input mt-1 !py-1.5" /></label>
          <label className="text-xs"><span className="block text-black/65">Délai estimé (j ouvrés)</span><input name="lead" type="number" min={0} defaultValue={p.lead_days_estimate ?? ""} className="input mt-1 !py-1.5" /></label>
        </div>
        <div className="flex flex-wrap items-end gap-2"><label className="text-xs"><span className="block text-black/65">Statut</span><select name="status" defaultValue={p.status} className="input mt-1 !py-1.5">{PRODUCT_STATUSES.map((s) => <option key={s} value={s}>{PRODUCT_STATUS_LABELS[s]}</option>)}</select></label><button className="btn btn-dark btn-sm" disabled={busy || demo}>Enregistrer</button></div>
        <ErrorNote error={error} />
      </form>
      <div className="space-y-2">
        <p className="text-sm font-bold">Coûts internes et simulation</p>
        <Simulator init={{ material: c.material_cost ?? 0.8, machineMin: c.machine_minutes ?? 3, labourMin: c.labour_minutes ?? 2, packaging: c.packaging_cost ?? 0.8, lossPct: c.loss_pct ?? 0.1 }} />
        <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (demo) return; const f = new FormData(e.currentTarget); call(URL, { action: "product_costs", id: p.id, material_cost: n(f.get("m")), machine_minutes: n(f.get("mm")), labour_minutes: n(f.get("lm")), packaging_cost: n(f.get("pk")), loss_pct: n(f.get("lp")) === null ? null : Number(f.get("lp")) / 100 }); }}>
          {[["m", "Matière €", c.material_cost], ["mm", "Machine min", c.machine_minutes], ["lm", "M.-d'œ. min", c.labour_minutes], ["pk", "Emballage €", c.packaging_cost], ["lp", "Pertes %", c.loss_pct != null ? c.loss_pct * 100 : undefined]].map(([k, l, v]) => <label key={k as string} className="text-xs"><span className="block text-black/65">{l as string}</span><input name={k as string} type="number" step="0.01" min={0} defaultValue={(v as number | undefined) ?? ""} className="input mt-1 w-24 !py-1.5" /></label>)}
          <button className="btn btn-ghost btn-sm" disabled={busy || demo}>Mémoriser les coûts</button>
        </form>
      </div>
    </div>
  );
}
