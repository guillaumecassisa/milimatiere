import type { Analysis } from "../geometry/types";
import { materialChecks } from "../geometry/core";
import type { Issue } from "../geometry/types";
import { nest } from "./nesting";
import type { LineOptions, Machine, Material, PriceBreakdown, PricingSettings, ThicknessSpec } from "./types";

const round2 = (v: number) => Math.round(v * 100) / 100;

/** Choisit la machine compatible la moins chère pour la matière, l'épaisseur et la taille. */
export function pickMachine(machines: Machine[], material: Material, t: ThicknessSpec, a: Analysis): Machine | null {
  const ok = machines.filter((m) => {
    if (!m.available || !material.technologies.includes(m.technology)) return false;
    // une matière de l'atelier va sur une machine de l'atelier, une matière sous-traitée chez un partenaire
    if ((material.sourcing === "sous-traitance") !== !!m.subcontracted) return false;
    const max = m.maxThickness[material.family];
    if (max !== undefined && t.thickness > max) return false;
    const fits = (a.width <= m.bedW && a.height <= m.bedH) || (a.width <= m.bedH && a.height <= m.bedW);
    return fits;
  });
  ok.sort((x, y) => x.hourlyRate + x.gasCostH + x.consumablesH - (y.hourlyRate + y.gasCostH + y.consumablesH));
  return ok[0] ?? null;
}

export type QuoteLineInput = {
  analysis: Analysis;
  material: Material;
  thickness: ThicknessSpec;
  machines: Machine[];
  settings: PricingSettings;
  quantity: number;
  options: LineOptions;
  discountPct?: number; // remise client (0..1)
  materialDiscountPct?: number; // tarif négocié sur la matière (0..1)
};

export type QuoteLineResult =
  | { ok: true; price: PriceBreakdown; issues: Issue[]; tiers: { qty: number; unitHT: number }[] }
  | { ok: false; reason: string; issues: Issue[]; manual: true };

/** Calcul complet d'une ligne de devis. Exécuté exclusivement côté serveur. */
export function quoteLine(input: QuoteLineInput): QuoteLineResult {
  const { analysis: a, material: mat, thickness: t, settings: s, options: o } = input;
  const qty = Math.max(1, Math.floor(input.quantity));
  const issues: Issue[] = [...a.issues];

  if (!mat.active || !t.active)
    return { ok: false, manual: true, reason: "Cette matière ou cette épaisseur n'est pas encore activée à la commande.", issues };
  const wantsCut = o.operation !== "engrave";
  const wantsEngrave = o.operation !== "cut";
  if (wantsCut && !mat.operations.includes("cut"))
    return { ok: false, manual: true, reason: "La découpe n'est pas proposée pour cette matière.", issues };
  if (wantsEngrave && !mat.operations.includes("engrave"))
    return { ok: false, manual: true, reason: "La gravure n'est pas proposée pour cette matière.", issues };
  if (a.format === "raster" && wantsCut)
    return { ok: false, manual: true, reason: "Une image ne peut servir qu'à la gravure. Pour découper, fournissez un DXF ou un SVG.", issues };

  // dimensions effectives (une image est mise à la taille demandée)
  let w = a.width, h = a.height, engraveArea = a.engraveArea;
  if (a.format === "raster" && o.rasterSize) {
    w = o.rasterSize.w;
    h = o.rasterSize.h;
    engraveArea = w * h;
  }
  const eff: Analysis = { ...a, width: w, height: h };

  const machine = pickMachine(input.machines, mat, t, eff);
  const bed = machine ?? input.machines.filter((m) => mat.technologies.includes(m.technology)).sort((x, y) => y.bedW * y.bedH - x.bedW * x.bedH)[0];
  issues.push(
    ...materialChecks(eff, {
      thickness: t.thickness,
      minHoleFactor: t.minHoleFactor,
      minHoleAbs: t.minHoleAbs,
      bedW: Math.min(bed?.bedW ?? t.sheetW, t.sheetW),
      bedH: Math.min(bed?.bedH ?? t.sheetH, t.sheetH),
    }),
  );
  if (mat.sourcing === "sous-traitance")
    return { ok: false, manual: true, reason: "Cette matière est chiffrée sur devis : envoyez votre demande, l'atelier vous répond avec un prix ferme.", issues };
  if (!machine) return { ok: false, manual: true, reason: "Cette pièce dépasse le format ou l'épaisseur traités en prix instantané : elle est chiffrée sur devis.", issues };
  if (!a.autoQuotable || issues.some((i) => i.severity === "error"))
    return { ok: false, manual: true, reason: "Le fichier doit être corrigé ou contrôlé par l'atelier avant chiffrage.", issues };

  const compute = (q: number): PriceBreakdown => {
    // 1. matière : surface réellement consommée sur plaque (nesting) + coefficient de perte
    const nr = nest([{ key: "p", w, h, qty: q, rotate: o.grain === "libre" }], t.sheetW, t.sheetH, s.partSpacing, s.sheetMargin);
    const consumedM2 = (nr.consumedArea / 1e6) * (1 + t.lossCoef);
    const matPriceM2 = t.salePriceM2 * (1 - (input.materialDiscountPct ?? 0));
    const materialCost = consumedM2 * matPriceM2;

    // 2. temps machine
    const cutMinPerPart = wantsCut ? a.cutLength / t.cutSpeed + (a.pierces * t.pierceTimeS) / 60 : 0;
    const vecMin = wantsEngrave ? a.engraveLength / t.engraveVectorSpeed : 0;
    const rasterMin = wantsEngrave && engraveArea > 0 ? engraveArea / t.engraveRasterRate : 0;
    const minPerPart = cutMinPerPart + vecMin + rasterMin;
    const machineMin = minPerPart * q + machine.setupMin;
    const machineCost = (machineMin / 60) * (machine.hourlyRate + machine.gasCostH + machine.consumablesH);
    const pierceCost = wantsCut ? a.pierces * t.pierceCost * q : 0;

    // 3. préparation (fichier + programme) et manutention
    const setupCost = (s.setupMinPerLine / 60) * s.labourRateH;
    const handlingCost = ((s.handlingSecPerPart * q) / 3600) * s.labourRateH;

    // 4. finitions
    const unitAreaM2 = (a.format === "raster" ? w * h : a.netArea) / 1e6;
    let finishCost = 0;
    if (o.deburr) finishCost += (a.cutLength / 1000) * s.deburrPerMeter * q;
    if (o.film && mat.protectiveFilm) finishCost += unitAreaM2 * s.filmPerM2 * q;

    const costTotal = materialCost + machineCost + pierceCost + setupCost + handlingCost + finishCost;
    const margin = costTotal * s.marginPct;
    const gross = costTotal + margin;
    const discount = gross * (input.discountPct ?? 0);
    const totalHT = gross - discount;

    const unitWeightKg = unitAreaM2 * (t.thickness / 1000) * mat.density;
    const sheetsNeeded = nr.sheets.length;
    const stockOk = t.stockSheets - sheetsNeeded >= 0;
    const subcontracted = !!machine.subcontracted;
    const leadDays = s.baseLeadDays + (subcontracted ? s.subcontractLeadDays ?? 5 : s.productionLoadDays + (stockOk ? 0 : t.leadDays)) + (o.deburr ? 1 : 0);

    return {
      quantity: q,
      materialCost: round2(materialCost),
      machineCost: round2(machineCost),
      pierceCost: round2(pierceCost),
      setupCost: round2(setupCost),
      handlingCost: round2(handlingCost),
      finishCost: round2(finishCost),
      costTotal: round2(costTotal),
      margin: round2(margin),
      discount: round2(discount),
      totalHT: round2(totalHT),
      unitHT: round2(totalHT / q),
      minimumApplied: false,
      cutTimeMin: Math.round(machineMin * 10) / 10,
      sheetsUsed: sheetsNeeded,
      sheetUtilization: Math.round(nr.utilization * 1000) / 1000,
      unitWeightKg: Math.round(unitWeightKg * 1000) / 1000,
      totalWeightKg: Math.round(unitWeightKg * q * 1000) / 1000,
      leadDays,
      stockOk,
      machineId: machine.id,
      subcontracted,
      pricingVersion: s.version,
    };
  };

  const price = compute(qty);
  const tiers = s.qtyTiers.filter((q) => q !== qty).concat(qty).sort((x, y) => x - y).map((q) => ({ qty: q, unitHT: compute(q).unitHT }));
  return { ok: true, price, issues, tiers };
}

/** Totaux de commande : minimum de facturation, TVA. */
export function orderTotals(linesHT: number[], shippingHT: number, s: PricingSettings, vatRate = s.vatRate) {
  const parts = round2(linesHT.reduce((x, y) => x + y, 0));
  const minimumSurcharge = parts > 0 && parts < s.minOrderHT ? round2(s.minOrderHT - parts) : 0;
  const totalHT = round2(parts + minimumSurcharge + shippingHT);
  const vat = round2(totalHT * vatRate);
  return { partsHT: parts, minimumSurcharge, shippingHT: round2(shippingHT), totalHT, vat, totalTTC: round2(totalHT + vat) };
}

/** Estimation du colis à partir des pièces. */
export function estimateParcel(items: { w: number; h: number; thickness: number; qty: number; weightKg: number }[], s: PricingSettings) {
  const pad = 30; // mm de calage par côté
  const L = Math.max(...items.map((i) => Math.max(i.w, i.h)), 0) + 2 * pad;
  const l = Math.max(...items.map((i) => Math.min(i.w, i.h)), 0) + 2 * pad;
  const stack = items.reduce((sum, i) => sum + i.thickness * i.qty * 1.15, 0) + 2 * pad;
  const partsKg = items.reduce((sum, i) => sum + i.weightKg, 0);
  const packagingKg = 0.3 + (L * l * 2 + L * stack * 2 + l * stack * 2) / 1e6 * 0.6; // carton double cannelure ≈ 0,6 kg/m²
  const totalKg = Math.round((partsKg + packagingKg) * 100) / 100;
  return {
    lengthMm: Math.round(L),
    widthMm: Math.round(l),
    heightMm: Math.round(stack),
    partsKg: Math.round(partsKg * 1000) / 1000,
    packagingKg: Math.round(packagingKg * 100) / 100,
    totalKg,
    volumetricKg: Math.round(((L * l * stack) / 1e9) * 200 * 100) / 100, // diviseur 5000 cm³/kg
    packagingCost: round2(s.packagingBase + s.packagingPerKg * totalKg),
    oversize: L > 1500 || L + 2 * (l + stack) > 3000 || totalKg > 30,
  };
}
