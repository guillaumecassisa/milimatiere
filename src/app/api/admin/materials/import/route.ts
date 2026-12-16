import { NextResponse } from "next/server";
import { parseCsv } from "@/lib/admin/csv";
import { isForbiddenMaterial } from "@/lib/catalog/seed";
import { hasDatabase } from "@/lib/data/mode";
import { db } from "@/lib/data/repo";
import { audit, currentUser } from "@/lib/auth/server";

export const runtime = "nodejs";

const n = (v: string) => (v === "" ? null : Number(v.replace(",", ".")));
const b = (v: string) => /^(true|1|oui|vrai)$/i.test(v);

/** Import / mise à jour groupée des matières, tarifs, stocks et caractéristiques. ?dry=1 pour simuler. */
export async function POST(req: Request) {
  if (!hasDatabase()) return NextResponse.json({ error: "Import disponible avec la base de données." }, { status: 503 });
  const u = await currentUser();
  if (!u || u.role !== "admin") return NextResponse.json({ error: "Réservé aux administrateurs." }, { status: 403 });
  const dry = new URL(req.url).searchParams.get("dry") === "1";
  const rows = parseCsv(await req.text());
  const errors: string[] = [];
  const mats = new Map<string, Record<string, unknown>>();
  const ths: Record<string, unknown>[] = [];
  rows.forEach((r, i) => {
    const line = i + 2;
    if (!r.material_id || !r.name || !r.thickness_id) return errors.push(`Ligne ${line} : identifiants manquants.`);
    if (isForbiddenMaterial(r.name)) return errors.push(`Ligne ${line} : « ${r.name} » est une matière interdite (PVC / chlorée).`);
    const t = n(r.thickness), speed = n(r.cut_speed), sale = n(r.sale_price_m2), dens = n(r.density);
    if (!t || t <= 0 || !speed || speed <= 0 || sale == null || sale < 0 || !dens) return errors.push(`Ligne ${line} : épaisseur, vitesse, prix ou masse volumique invalide.`);
    mats.set(r.material_id, {
      id: r.material_id, sku: r.sku, supplier_ref: r.supplier_ref || null, name: r.name, family: r.family, subfamily: r.subfamily, grade: r.grade || null,
      color: r.color || null, finish: r.finish || null, density: dens, technologies: r.technologies.split("|"), operations: r.operations.split("|"), active: b(r.active), origin: "reel",
    });
    ths.push({
      id: r.thickness_id, material_id: r.material_id, thickness: t, sheet_w: n(r.sheet_w), sheet_h: n(r.sheet_h), purchase_price_m2: n(r.purchase_price_m2),
      sale_price_m2: sale, loss_coef: n(r.loss_coef), cut_speed: speed, pierce_time_s: n(r.pierce_time_s), pierce_cost: n(r.pierce_cost),
      engrave_vector_speed: n(r.engrave_vector_speed), engrave_raster_rate: n(r.engrave_raster_rate), tolerance: n(r.tolerance), min_hole_factor: n(r.min_hole_factor),
      min_hole_abs: n(r.min_hole_abs), stock_sheets: n(r.stock_sheets), min_stock_sheets: n(r.min_stock_sheets), lead_days: n(r.lead_days), active: b(r.thickness_active),
    });
  });
  if (errors.length || dry) return NextResponse.json({ dry, rows: rows.length, materials: mats.size, thicknesses: ths.length, errors }, { status: errors.length ? 422 : 200 });
  const m = await db().from("materials").upsert([...mats.values()]);
  if (m.error) return NextResponse.json({ error: m.error.message }, { status: 500 });
  const t = await db().from("material_thicknesses").upsert(ths);
  if (t.error) return NextResponse.json({ error: t.error.message }, { status: 500 });
  await audit(u.id, "import_csv", "materials", "*", { materials: mats.size, thicknesses: ths.length });
  return NextResponse.json({ ok: true, materials: mats.size, thicknesses: ths.length });
}
