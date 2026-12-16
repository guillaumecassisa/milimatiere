import { revalidatePath } from "next/cache";
import { adminContext } from "@/lib/admin/guard";
import { db, getMachines } from "@/lib/data/repo";
import { audit, requireStaff } from "@/lib/auth/server";
import { eur } from "@/lib/format";

async function saveMachine(fd: FormData) {
  "use server";
  const u = await requireStaff();
  const id = String(fd.get("id"));
  const row = {
    id, name: String(fd.get("name")), technology: String(fd.get("technology")), power_w: +String(fd.get("power_w")),
    bed_w: +String(fd.get("bed_w")), bed_h: +String(fd.get("bed_h")), hourly_rate: +String(fd.get("hourly_rate")),
    gas_cost_h: +String(fd.get("gas_cost_h")), consumables_h: +String(fd.get("consumables_h")), setup_min: +String(fd.get("setup_min")),
    available: fd.get("available") === "on", maintenance_note: String(fd.get("maintenance_note") ?? ""), origin: "reel",
  };
  await db().from("machines").upsert(row);
  await audit(u.id, "upsert", "machines", id, row);
  revalidatePath("/admin/machines");
}

export default async function MachinesAdmin() {
  const ctx = await adminContext();
  const machines = await getMachines();
  const live = ctx.mode === "live";
  const F = (n: string, l: string, v: string | number, t = "number") => <label className="text-xs"><span className="text-black/65">{l}</span><input name={n} type={t} step="any" defaultValue={v} disabled={!live} className="input mt-1" /></label>;
  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-bold">Machines</h1>
      <p className="text-sm text-black/65">Chaque projet n&apos;est attribué qu&apos;à une machine techniquement compatible (technologie, épaisseur maximale par famille, zone utile).</p>
      {[...machines, { id: "nouvelle", name: "", technology: "co2", powerW: 0, bedW: 0, bedH: 0, hourlyRate: 0, gasCostH: 0, consumablesH: 0, setupMin: 5, available: true, isDemo: false, maxThickness: {}, subcontracted: false }].map((m) => (
        <form key={m.id} action={saveMachine} className="card grid gap-3 p-5 sm:grid-cols-4 lg:grid-cols-6">
          <input type="hidden" name="id" value={m.id === "nouvelle" ? `m-${Date.now().toString(36)}` : m.id} />
          <div className="sm:col-span-4 lg:col-span-6 flex items-center justify-between"><h2 className="font-bold">{m.name || "Nouvelle machine"}</h2>{m.subcontracted && <span className="rounded-full bg-sand px-2 py-0.5 text-xs font-bold">capacité sous-traitant</span>}{m.isDemo && <span className="rounded-full bg-orange/15 px-2 py-0.5 text-xs font-bold text-orange-dark">démo</span>}<span className="text-xs text-black/65">Coût horaire complet : {eur(m.hourlyRate + m.gasCostH + m.consumablesH)}</span></div>
          {F("name", "Nom", m.name, "text")}
          <label className="text-xs"><span className="text-black/65">Technologie</span><select name="technology" defaultValue={m.technology} disabled={!live} className="select mt-1"><option value="co2">Laser CO2</option><option value="fiber">Laser fibre</option></select></label>
          {F("power_w", "Puissance (W)", m.powerW)}{F("bed_w", "Zone utile X (mm)", m.bedW)}{F("bed_h", "Zone utile Y (mm)", m.bedH)}{F("setup_min", "Préparation (min)", m.setupMin)}
          {F("hourly_rate", "Coût horaire (€)", m.hourlyRate)}{F("gas_cost_h", "Gaz (€/h)", m.gasCostH)}{F("consumables_h", "Consommables (€/h)", m.consumablesH)}
          {F("maintenance_note", "Maintenance", "", "text")}
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="available" defaultChecked={m.available} disabled={!live} className="accent-orange" />Disponible</label>
          <button className="btn btn-orange !py-2 text-sm" disabled={!live}>Enregistrer</button>
        </form>
      ))}
    </div>
  );
}
