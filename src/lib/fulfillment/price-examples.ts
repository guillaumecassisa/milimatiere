import "server-only";
// Prix d'exemple calculés par le vrai moteur de devis, au tarif public (aucun prix saisi à la main).
import { getCatalog, getMachines, getPricingSettings } from "../data/repo";
import { analyzeShape } from "../geometry/shapes";
import { quoteLine, orderTotals } from "../pricing/engine";
import { IDEAS, type Idea } from "./ideas";

export const QTYS = [1, 10, 50];
export type PricedIdea = Idea & { material: string; prices: ({ qty: number; unitHT: number; orderHT: number; minApplied: boolean } | null)[] };

export async function priceIdeas(ideas: Idea[] = IDEAS) {
  const [{ materials, source }, machines, settings] = await Promise.all([getCatalog(), getMachines(), getPricingSettings()]);
  const rows: PricedIdea[] = [];
  for (const ex of ideas) {
    const a = analyzeShape(ex.shape);
    const mat = materials.find((m) => m.id === ex.materialId);
    const th = mat?.thicknesses.find((t) => t.thickness === ex.thickness);
    if ("error" in a || !mat || !th) continue;
    const prices = QTYS.map((q) => {
      const r = quoteLine({ analysis: a, material: mat, thickness: th, machines, settings, quantity: q, options: { operation: "cut", deburr: false, film: false, grain: "libre" } });
      if (!r.ok) return null;
      const t = orderTotals([r.price.totalHT], 0, settings);
      return { qty: q, unitHT: r.price.unitHT, orderHT: t.totalHT, minApplied: t.minimumSurcharge > 0 };
    });
    rows.push({ ...ex, material: `${mat.name} ${String(ex.thickness).replace(".", ",")} mm`, prices });
  }
  return { rows, minOrderHT: settings.minOrderHT, vatRate: settings.vatRate, estimate: source !== "database" };
}
