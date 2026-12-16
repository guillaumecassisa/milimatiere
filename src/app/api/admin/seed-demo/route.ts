import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { buildSeedCatalog, SEED_MACHINES, SEED_SETTINGS } from "@/lib/catalog/seed";
import { appEnv, hasDatabase } from "@/lib/data/mode";
import { db } from "@/lib/data/repo";

export const runtime = "nodejs";

/**
 * Chargement unique du catalogue de DÉMONSTRATION dans une base vide (environnement de test uniquement).
 * Protégé par SEED_TOKEN ; refuse d'agir si des matières existent déjà ou en production.
 */
export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("token") ?? "";
  const expected = process.env.SEED_TOKEN ?? "";
  if (!expected || token.length !== expected.length || !timingSafeEqual(Buffer.from(token), Buffer.from(expected)))
    return NextResponse.json({ error: "non autorisé" }, { status: 401 });
  if (!hasDatabase()) return NextResponse.json({ error: "Base non configurée" }, { status: 503 });
  if (appEnv() === "production") return NextResponse.json({ error: "Interdit en production" }, { status: 403 });
  const sb = db();
  const { count } = await sb.from("materials").select("id", { count: "exact", head: true });
  if ((count ?? 0) > 0) return NextResponse.json({ ok: true, skipped: "catalogue déjà présent", materials: count });

  const cat = buildSeedCatalog();
  const m = await sb.from("materials").insert(cat.map((x) => ({
    id: x.id, sku: x.sku, supplier_ref: x.supplierRef, name: x.name, family: x.family, subfamily: x.subfamily, grade: x.grade, color: x.color,
    finish: x.finish, density: x.density, description: x.description, technologies: x.technologies, operations: x.operations,
    grain_direction: x.grainDirection, protective_film: x.protectiveFilm, active: x.active, origin: "demo",
    sourcing: x.sourcing, suppliers: x.suppliers,
  })));
  if (m.error) return NextResponse.json({ error: m.error.message }, { status: 500 });
  const rows = cat.flatMap((x) => x.thicknesses.map((t) => ({
    id: t.id, material_id: x.id, thickness: t.thickness, sheet_w: t.sheetW, sheet_h: t.sheetH, purchase_price_m2: t.purchasePriceM2,
    sale_price_m2: t.salePriceM2, loss_coef: t.lossCoef, cut_speed: t.cutSpeed, pierce_time_s: t.pierceTimeS, pierce_cost: t.pierceCost,
    engrave_vector_speed: t.engraveVectorSpeed, engrave_raster_rate: t.engraveRasterRate, tolerance: t.tolerance, min_hole_factor: t.minHoleFactor,
    min_hole_abs: t.minHoleAbs, stock_sheets: t.stockSheets, min_stock_sheets: t.minStockSheets, lead_days: t.leadDays, active: t.active,
  })));
  for (let i = 0; i < rows.length; i += 200) {
    const r = await sb.from("material_thicknesses").insert(rows.slice(i, i + 200));
    if (r.error) return NextResponse.json({ error: r.error.message }, { status: 500 });
  }
  await sb.from("machines").upsert(SEED_MACHINES.map((x) => ({
    id: x.id, name: x.name, technology: x.technology, power_w: x.powerW, bed_w: x.bedW, bed_h: x.bedH, hourly_rate: x.hourlyRate,
    gas_cost_h: x.gasCostH, consumables_h: x.consumablesH, setup_min: x.setupMin, max_thickness: x.maxThickness, available: true, origin: "demo", subcontracted: x.subcontracted,
  })));
  await sb.from("pricing_settings").upsert({ version: SEED_SETTINGS.version, settings: SEED_SETTINGS, active: true });
  return NextResponse.json({ ok: true, materials: cat.length, thicknesses: rows.length, machines: SEED_MACHINES.length });
}
