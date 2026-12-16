import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { buildSeedCatalog, SEED_MACHINES, SEED_SETTINGS } from "../catalog/seed";
import type { Machine, Material, PricingSettings, ThicknessSpec } from "../pricing/types";
import type { CarrierRate } from "../shipping";
import { appEnv, hasDatabase } from "./mode";

/* eslint-disable @typescript-eslint/no-explicit-any */

let admin: SupabaseClient | null = null;
/** Client « service » : uniquement côté serveur, jamais exposé au navigateur. */
export function db(): SupabaseClient {
  if (!hasDatabase()) throw new Error("Base de données non configurée");
  admin ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
  return admin;
}

export type DataSource = "demo" | "database";

const seedCache = buildSeedCatalog();

function mapThickness(t: any): ThicknessSpec {
  return {
    id: t.id, thickness: +t.thickness, sheetW: +t.sheet_w, sheetH: +t.sheet_h,
    purchasePriceM2: +(t.purchase_price_m2 ?? 0), salePriceM2: +t.sale_price_m2, lossCoef: +(t.loss_coef ?? 0.08),
    cutSpeed: +t.cut_speed, pierceTimeS: +(t.pierce_time_s ?? 0.5), pierceCost: +(t.pierce_cost ?? 0),
    engraveVectorSpeed: +(t.engrave_vector_speed ?? 6000), engraveRasterRate: +(t.engrave_raster_rate ?? 1500),
    tolerance: +(t.tolerance ?? 0.2), minHoleFactor: +(t.min_hole_factor ?? 1), minHoleAbs: +(t.min_hole_abs ?? 1),
    stockSheets: t.stock_sheets ?? 0, minStockSheets: t.min_stock_sheets ?? 0, leadDays: t.lead_days ?? 5, active: !!t.active,
  };
}

export async function getCatalog(): Promise<{ materials: Material[]; source: DataSource }> {
  if (!hasDatabase()) return { materials: seedCache, source: "demo" };
  const { data, error } = await db().from("materials").select("*, material_thicknesses(*)").order("family").order("name");
  if (error) throw error;
  return {
    source: "database",
    materials: (data ?? []).map((m: any) => ({
      id: m.id, sku: m.sku, supplierRef: m.supplier_ref, name: m.name, family: m.family, subfamily: m.subfamily ?? "",
      grade: m.grade, color: m.color, finish: m.finish, density: +m.density, description: m.description ?? "",
      photoUrl: m.photo_path, datasheetUrl: m.datasheet_path, technologies: m.technologies, operations: m.operations,
      grainDirection: m.grain_direction, protectiveFilm: m.protective_film, // en production, une matière doit être validée ; en test, les matières de démonstration actives suffisent
      active: m.active && (!!m.validated_at || (appEnv() === "test" && m.origin === "demo")),
      isDemo: m.origin === "demo",
      sourcing: m.sourcing ?? "interne", suppliers: m.suppliers ?? [],
      thicknesses: (m.material_thicknesses ?? []).map(mapThickness).sort((a: ThicknessSpec, b: ThicknessSpec) => a.thickness - b.thickness),
    })),
  };
}

export async function getMachines(): Promise<Machine[]> {
  if (!hasDatabase()) return SEED_MACHINES;
  const { data, error } = await db().from("machines").select("*");
  if (error) throw error;
  return (data ?? []).map((m: any) => ({
    id: m.id, name: m.name, technology: m.technology, powerW: m.power_w, bedW: +m.bed_w, bedH: +m.bed_h,
    hourlyRate: +m.hourly_rate, gasCostH: +m.gas_cost_h, consumablesH: +m.consumables_h, setupMin: +m.setup_min,
    maxThickness: m.max_thickness ?? {}, available: m.available, isDemo: m.origin === "demo", subcontracted: !!m.subcontracted,
  }));
}

export async function getPricingSettings(): Promise<PricingSettings> {
  if (!hasDatabase()) return SEED_SETTINGS;
  const { data, error } = await db().from("pricing_settings").select("*").eq("active", true).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("Aucune grille de paramètres tarifaires active.");
  return { ...(data.settings as PricingSettings), version: data.version };
}

export async function getCarrierRates(): Promise<CarrierRate[]> {
  if (!hasDatabase()) return []; // aucune grille transporteur en démonstration : pas de tarif inventé
  const { data } = await db().from("carrier_rates").select("*").eq("active", true);
  return (data ?? []).map((r: any) => ({
    id: r.id, carrier: r.carrier, service: r.service, label: r.label, zone: r.zone,
    maxKg: +r.max_kg, maxLengthMm: +r.max_length_mm, priceHT: +r.price_ht, transitDays: r.transit_days ?? 0, active: r.active,
  }));
}

/** Remises professionnelles de l'utilisateur connecté (0 si particulier). */
export async function getCustomerTerms(userId: string | null): Promise<{ discountPct: number; materialDiscounts: Record<string, number>; companyId: string | null; isPro: boolean }> {
  const none = { discountPct: 0, materialDiscounts: {}, companyId: null, isPro: false };
  if (!userId || !hasDatabase()) return none;
  const { data } = await db()
    .from("company_members")
    .select("company_id, can_see_prices, companies(status, discount_pct, price_grids(global_discount, material_discounts))")
    .eq("user_id", userId)
    .limit(1)
    .maybeSingle();
  const c: any = data?.companies;
  if (!c || c.status !== "valide") return none;
  return {
    discountPct: Math.max(+(c.discount_pct ?? 0), +(c.price_grids?.global_discount ?? 0)),
    materialDiscounts: c.price_grids?.material_discounts ?? {},
    companyId: data!.company_id,
    isPro: true,
  };
}
