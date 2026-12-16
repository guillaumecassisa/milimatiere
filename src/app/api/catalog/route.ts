import { NextResponse } from "next/server";
import { getCatalog } from "@/lib/data/repo";
import { FAMILY_LABELS } from "@/lib/catalog/seed";

export const runtime = "nodejs";

// Catalogue public : uniquement les références actives, sans prix d'achat ni stock détaillé.
export async function GET() {
  const { materials, source } = await getCatalog();
  return NextResponse.json({
    source,
    families: FAMILY_LABELS,
    materials: materials
      .filter((m) => m.active)
      .map((m) => ({
        id: m.id, name: m.name, family: m.family, subfamily: m.subfamily, grade: m.grade, color: m.color, finish: m.finish,
        description: m.description, operations: m.operations, grainDirection: m.grainDirection, protectiveFilm: m.protectiveFilm, isDemo: m.isDemo,
        instantQuote: m.sourcing !== "sous-traitance",
        thicknesses: m.thicknesses.filter((t) => t.active).map((t) => ({ id: t.id, thickness: t.thickness, tolerance: t.tolerance, inStock: t.stockSheets > 0 })),
      })),
  });
}
