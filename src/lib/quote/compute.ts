import "server-only";
import { z } from "zod";
import { verify } from "../security/sign";
import { getCarrierRates, getCatalog, getCustomerTerms, getMachines, getPricingSettings } from "../data/repo";
import { estimateParcel, orderTotals, quoteLine } from "../pricing/engine";
import { sendcloudOptions, shippingOptions, type ShippingOption } from "../shipping";
import type { Analysis, Issue } from "../geometry/types";
import type { PriceBreakdown } from "../pricing/types";

export const QuoteRequest = z.object({
  lines: z
    .array(
      z.object({
        key: z.string().max(64),
        token: z.string().max(400_000),
        materialId: z.string().max(80),
        thicknessId: z.string().max(80),
        quantity: z.number().int().min(1).max(100_000),
        options: z.object({
          operation: z.enum(["cut", "cut+engrave", "engrave"]),
          deburr: z.boolean(),
          film: z.boolean(),
          grain: z.enum(["libre", "horizontal", "vertical"]),
          rasterSize: z.object({ w: z.number().positive().max(5000), h: z.number().positive().max(5000) }).optional(),
        }),
      }),
    )
    .max(200),
  destination: z.object({ country: z.string().length(2), postalCode: z.string().max(12) }).optional(),
  shippingId: z.string().max(80).optional(),
});
export type QuoteRequest = z.infer<typeof QuoteRequest>;

type Signed = { v: 1; sha256: string; fileId: string | null; a: Analysis; iat: number };

export type ComputedLine = {
  key: string;
  fileName: string;
  fileId: string | null;
  materialId: string;
  thicknessId: string;
  materialLabel: string;
  thickness: number;
  quantity: number;
  width: number;
  height: number;
  ok: boolean;
  manualReason?: string;
  price?: PriceBreakdown;
  tiers?: { qty: number; unitHT: number }[];
  issues: Issue[];
  tolerance?: number;
};

export async function computeQuote(req: QuoteRequest, userId: string | null) {
  const [{ materials, source }, machines, settings, terms] = await Promise.all([
    getCatalog(),
    getMachines(),
    getPricingSettings(),
    getCustomerTerms(userId),
  ]);

  const lines: ComputedLine[] = req.lines.map((l) => {
    const signed = verify<Signed>(l.token);
    if (!signed) return { key: l.key, fileName: "?", fileId: null, materialId: l.materialId, thicknessId: l.thicknessId, materialLabel: "", thickness: 0, quantity: l.quantity, width: 0, height: 0, ok: false, manualReason: "Analyse invalide ou expirée : réimportez le fichier.", issues: [] };
    const a = signed.a;
    const mat = materials.find((m) => m.id === l.materialId);
    const th = mat?.thicknesses.find((t) => t.id === l.thicknessId);
    const baseLine = {
      key: l.key, fileName: a.fileName, fileId: signed.fileId, materialId: l.materialId, thicknessId: l.thicknessId,
      materialLabel: mat ? `${mat.name}${mat.finish ? " — " + mat.finish : ""}` : "", thickness: th?.thickness ?? 0, quantity: l.quantity,
      width: l.options.rasterSize?.w ?? a.width, height: l.options.rasterSize?.h ?? a.height, tolerance: th?.tolerance,
    };
    if (!mat || !th) return { ...baseLine, ok: false, manualReason: "Matière ou épaisseur introuvable.", issues: a.issues };
    const r = quoteLine({
      analysis: a, material: mat, thickness: th, machines, settings, quantity: l.quantity, options: l.options,
      discountPct: terms.discountPct, materialDiscountPct: terms.materialDiscounts[mat.id] ?? 0,
    });
    return r.ok
      ? { ...baseLine, ok: true, price: r.price, tiers: r.tiers, issues: r.issues }
      : { ...baseLine, ok: false, manualReason: r.reason, issues: r.issues };
  });

  const okLines = lines.filter((l) => l.ok && l.price);
  const parcel = okLines.length
    ? estimateParcel(okLines.map((l) => ({ w: l.width, h: l.height, thickness: l.thickness, qty: l.quantity, weightKg: l.price!.totalWeightKg })), settings)
    : null;

  let shipping: ShippingOption[] = [];
  if (parcel && req.destination) {
    const rates = await getCarrierRates();
    shipping = shippingOptions(parcel, req.destination, rates);
    const sc = parcel.oversize ? [] : await sendcloudOptions(parcel, req.destination).catch(() => []);
    shipping.splice(1, 0, ...sc);
  }
  const chosen = shipping.find((s) => s.id === req.shippingId) ?? null;
  const shippingHT = chosen?.priceHT != null ? chosen.priceHT + (chosen.service === "retrait" ? 0 : parcel?.packagingCost ?? 0) : 0;

  const totals = orderTotals(okLines.map((l) => l.price!.totalHT), shippingHT, settings);
  const leadDays = okLines.length ? Math.max(...okLines.map((l) => l.price!.leadDays)) : null;
  const manual = lines.some((l) => !l.ok) || !!chosen?.requiresValidation;

  // le détail interne des coûts n'est jamais renvoyé au client
  const publicLines = lines.map((l) => ({
    ...l,
    price: l.price
      ? { unitHT: l.price.unitHT, totalHT: l.price.totalHT, unitWeightKg: l.price.unitWeightKg, totalWeightKg: l.price.totalWeightKg, leadDays: l.price.leadDays, stockOk: l.price.stockOk, discount: l.price.discount, sheetsUsed: l.price.sheetsUsed }
      : undefined,
  }));

  return {
    source,
    isPro: terms.isPro,
    pricingVersion: settings.version,
    demoPricing: settings.isDemo || source === "demo",
    validityDays: settings.quoteValidityDays,
    lines: publicLines,
    internalLines: lines,
    parcel,
    shipping,
    chosenShipping: chosen,
    totals,
    leadDays,
    manual,
    vatRate: settings.vatRate,
  };
}
