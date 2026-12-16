// Génère supabase/seed.sql à partir du catalogue de démonstration (origin = 'demo', aucune matière active).
import { writeFileSync } from "node:fs";
import { buildSeedCatalog, SEED_MACHINES, SEED_SETTINGS } from "../src/lib/catalog/seed";
const q = (v: unknown) => (v == null ? "null" : typeof v === "number" || typeof v === "boolean" ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
const arr = (a: string[], t: string) => `array[${a.map(q).join(",")}]::${t}[]`;
const out: string[] = ["-- Données de DÉMONSTRATION : à valider/remplacer depuis le back-office avant toute activation.", "begin;"];
for (const m of buildSeedCatalog()) {
  out.push(`insert into materials (id,sku,supplier_ref,name,family,subfamily,grade,color,finish,density,description,technologies,operations,grain_direction,protective_film,active,origin) values (${[m.id, m.sku, m.supplierRef, m.name, m.family, m.subfamily, m.grade, m.color, m.finish, m.density, m.description].map(q).join(",")},${arr(m.technologies, "technology")},${arr(m.operations, "text")},${m.grainDirection},${m.protectiveFilm},false,'demo') on conflict (id) do nothing;`);
  for (const t of m.thicknesses)
    out.push(`insert into material_thicknesses (id,material_id,thickness,sheet_w,sheet_h,purchase_price_m2,sale_price_m2,loss_coef,cut_speed,pierce_time_s,pierce_cost,engrave_vector_speed,engrave_raster_rate,tolerance,min_hole_factor,min_hole_abs,stock_sheets,min_stock_sheets,lead_days,active) values (${[t.id, m.id, t.thickness, t.sheetW, t.sheetH, t.purchasePriceM2, t.salePriceM2, t.lossCoef, t.cutSpeed, t.pierceTimeS, t.pierceCost, t.engraveVectorSpeed, t.engraveRasterRate, t.tolerance, t.minHoleFactor, t.minHoleAbs, 0, t.minStockSheets, t.leadDays, true].map(q).join(",")}) on conflict (id) do nothing;`);
}
for (const m of SEED_MACHINES)
  out.push(`insert into machines (id,name,technology,power_w,bed_w,bed_h,hourly_rate,gas_cost_h,consumables_h,setup_min,max_thickness,available,origin) values (${[m.id, m.name, m.technology, m.powerW, m.bedW, m.bedH, m.hourlyRate, m.gasCostH, m.consumablesH, m.setupMin].map(q).join(",")},${q(JSON.stringify(m.maxThickness))}::jsonb,false,'demo') on conflict (id) do nothing;`);
out.push(`insert into pricing_settings (version,settings,active) values (${q(SEED_SETTINGS.version)},${q(JSON.stringify(SEED_SETTINGS))}::jsonb,true) on conflict do nothing;`);
out.push("commit;");
writeFileSync("supabase/seed.sql", out.join("\n") + "\n");
console.log(`seed.sql : ${out.length} instructions`);
