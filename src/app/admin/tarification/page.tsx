import { revalidatePath } from "next/cache";
import { adminContext } from "@/lib/admin/guard";
import { db, getPricingSettings } from "@/lib/data/repo";
import { audit, requireStaff } from "@/lib/auth/server";
import type { PricingSettings } from "@/lib/pricing/types";

const FIELDS: [keyof PricingSettings, string, string][] = [
  ["labourRateH", "Main-d'œuvre", "€/h"], ["setupMinPerLine", "Préparation par ligne", "min"], ["handlingSecPerPart", "Manutention par pièce", "s"],
  ["packagingBase", "Emballage fixe", "€"], ["packagingPerKg", "Emballage variable", "€/kg"], ["marginPct", "Marge commerciale", "ratio (0,35 = 35 %)"],
  ["minOrderHT", "Minimum de facturation", "€ HT"], ["vatRate", "TVA", "ratio"], ["partSpacing", "Espacement nesting", "mm"], ["sheetMargin", "Marge de plaque", "mm"],
  ["deburrPerMeter", "Ébavurage", "€/m"], ["filmPerM2", "Film de protection", "€/m²"], ["baseLeadDays", "Délai de base", "jours"],
  ["productionLoadDays", "Charge atelier actuelle", "jours"], ["subcontractLeadDays", "Délai ajouté en sous-traitance", "jours"], ["quoteValidityDays", "Validité des devis", "jours"],
];

async function saveSettings(fd: FormData) {
  "use server";
  const u = await requireStaff();
  const cur = await getPricingSettings();
  const next: PricingSettings = { ...cur, isDemo: false };
  for (const [k] of FIELDS) (next as Record<string, unknown>)[k] = Number(String(fd.get(k)).replace(",", "."));
  next.qtyTiers = String(fd.get("qtyTiers")).split(/[ ;,]+/).map(Number).filter((n) => n > 0);
  const version = `v${new Date().toISOString().replace(/[-:T]/g, "").slice(0, 12)}`;
  // nouvelle version : les devis existants conservent la version avec laquelle ils ont été calculés
  await db().from("pricing_settings").update({ active: false }).eq("active", true);
  await db().from("pricing_settings").insert({ version, settings: { ...next, version }, active: true, created_by: u.id });
  await audit(u.id, "new_version", "pricing_settings", version, next);
  revalidatePath("/admin/tarification");
}

export default async function TarificationAdmin() {
  const ctx = await adminContext();
  const s = await getPricingSettings();
  const live = ctx.mode === "live";
  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-bold">Tarification</h1>
      <p className="text-sm text-black/65">Version active : <b>{s.version}</b>{s.isDemo && " (démonstration)"}. Chaque enregistrement crée une nouvelle version ; les prix matière, vitesses et coûts d&apos;amorçage se règlent dans Matières, les coûts horaires dans Machines.</p>
      <form action={saveSettings} className="card grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-3">
        {FIELDS.map(([k, l, u]) => (
          <label key={k} className="text-sm"><span className="label">{l} <span className="font-normal text-black/65">({u})</span></span><input name={k} defaultValue={String(s[k])} disabled={!live} className="input" /></label>
        ))}
        <label className="text-sm sm:col-span-2 lg:col-span-3"><span className="label">Paliers de quantités affichés</span><input name="qtyTiers" defaultValue={s.qtyTiers.join(" ")} disabled={!live} className="input" /></label>
        <button className="btn btn-orange w-fit" disabled={!live}>Publier une nouvelle version</button>
      </form>
      <div className="card p-6 text-sm text-black/70">
        <h2 className="font-bold text-black">Formule appliquée (côté serveur)</h2>
        <p className="mt-2">Matière = surface consommée sur plaque (nesting) × (1 + perte) × prix/m² · Machine = (longueur ÷ vitesse + amorçages × temps) × quantité + préparation machine, × (coût horaire + gaz + consommables) · + coût d&apos;amorçage · + préparation et manutention × main-d&apos;œuvre · + finitions · × (1 + marge) − remise client · minimum de facturation sur la commande.</p>
      </div>
    </div>
  );
}
