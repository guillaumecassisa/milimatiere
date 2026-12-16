import type { Material } from "../pricing/types";

export const CSV_COLUMNS = ["material_id", "sku", "supplier_ref", "name", "family", "subfamily", "grade", "color", "finish", "density", "technologies", "operations", "active", "thickness_id", "thickness", "sheet_w", "sheet_h", "purchase_price_m2", "sale_price_m2", "loss_coef", "cut_speed", "pierce_time_s", "pierce_cost", "engrave_vector_speed", "engrave_raster_rate", "tolerance", "min_hole_factor", "min_hole_abs", "stock_sheets", "min_stock_sheets", "lead_days", "thickness_active"] as const;

const esc = (v: unknown) => {
  const s = v == null ? "" : String(v);
  return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Export CSV (séparateur « ; » pour Excel FR), une ligne par épaisseur. */
export function materialsToCsv(ms: Material[]): string {
  const rows = [CSV_COLUMNS.join(";")];
  for (const m of ms)
    for (const t of m.thicknesses)
      rows.push([
        m.id, m.sku, m.supplierRef, m.name, m.family, m.subfamily, m.grade, m.color, m.finish, m.density, m.technologies.join("|"), m.operations.join("|"), m.active,
        t.id, t.thickness, t.sheetW, t.sheetH, t.purchasePriceM2, t.salePriceM2, t.lossCoef, t.cutSpeed, t.pierceTimeS, t.pierceCost, t.engraveVectorSpeed,
        t.engraveRasterRate, t.tolerance, t.minHoleFactor, t.minHoleAbs, t.stockSheets, t.minStockSheets, t.leadDays, t.active,
      ].map(esc).join(";"));
  return "﻿" + rows.join("\n");
}

export function parseCsv(text: string): Record<string, string>[] {
  const clean = text.replace(/^﻿/, "");
  const sep = clean.split("\n")[0].includes(";") ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [], cell = "", q = false;
  for (let i = 0; i < clean.length; i++) {
    const c = clean[i];
    if (q) {
      if (c === '"' && clean[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === sep) { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && clean[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows.filter((r) => r.some((x) => x.trim()));
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] ?? "").trim()])));
}
