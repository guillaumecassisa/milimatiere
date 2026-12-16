import { z } from "zod";
import { analyzePrimitives, arcPoints, polyLength } from "./core";
import type { Analysis, Primitive, Pt } from "./types";

// Formes simples dessinées par le client, sans fichier : la géométrie est générée ici
// puis analysée et chiffrée exactement comme un DXF importé.

const mm = (min: number, max: number) => z.number().min(min).max(max);

export const ShapeSpec = z.discriminatedUnion("shape", [
  z.object({ shape: z.literal("rond"), diameter: mm(3, 1400), hole: mm(0, 1390).optional() }),
  z.object({ shape: z.literal("rectangle"), width: mm(3, 3000), height: mm(3, 1500), radius: mm(0, 750).optional(), hole: mm(0, 1490).optional() }),
  z.object({ shape: z.literal("triangle"), base: mm(3, 3000), height: mm(3, 1500), hole: mm(0, 1490).optional() }),
  z.object({ shape: z.literal("hexagone"), acrossFlats: mm(3, 1400), hole: mm(0, 1390).optional() }),
]);
export type ShapeSpec = z.infer<typeof ShapeSpec>;

export const SHAPE_LABEL: Record<ShapeSpec["shape"], string> = { rond: "Rond", rectangle: "Rectangle", triangle: "Triangle", hexagone: "Hexagone" };

const n = (v: number) => (Math.round(v * 10) / 10).toLocaleString("fr-FR").replace(/[  ]/g, " ");

export function shapeName(s: ShapeSpec): string {
  const hole = s.hole ? ` · trou Ø${n(s.hole)}` : "";
  switch (s.shape) {
    case "rond": return `Rond Ø${n(s.diameter)} mm${hole}`;
    case "rectangle": return `Rectangle ${n(s.width)} × ${n(s.height)} mm${s.radius ? ` · angles R${n(s.radius)}` : ""}${hole}`;
    case "triangle": return `Triangle base ${n(s.base)} × h ${n(s.height)} mm${hole}`;
    case "hexagone": return `Hexagone ${n(s.acrossFlats)} mm sur plats${hole}`;
  }
}

function closed(pts: Pt[], kind: Primitive["kind"]): Primitive {
  const p = [...pts, pts[0]];
  return { kind, pts: p, length: polyLength(p), closed: true, layer: "0", op: "cut" };
}

/** Contour extérieur centré sur l'origine + trou central éventuel. */
export function shapePrimitives(s: ShapeSpec): { prims: Primitive[]; error?: string } {
  let outer: Pt[];
  let inscribed: number; // diamètre du plus grand cercle centré qui tient dans la forme
  let center: Pt = { x: 0, y: 0 };
  switch (s.shape) {
    case "rond": {
      outer = arcPoints({ x: 0, y: 0 }, s.diameter / 2, 0, Math.PI * 2, 0.002);
      outer.pop();
      inscribed = s.diameter;
      break;
    }
    case "rectangle": {
      const w = s.width, h = s.height;
      const r = Math.min(s.radius ?? 0, w / 2, h / 2);
      outer = [];
      const c: [number, number, number][] = [[w / 2 - r, -h / 2 + r, -Math.PI / 2], [w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, Math.PI / 2], [-w / 2 + r, -h / 2 + r, Math.PI]];
      for (const [cx, cy, a0] of c) {
        if (r > 0) {
          const arc = arcPoints({ x: cx, y: cy }, r, a0, a0 + Math.PI / 2, 0.002);
          outer.push(...arc);
        } else outer.push({ x: cx, y: cy });
      }
      inscribed = Math.min(w, h);
      break;
    }
    case "triangle": {
      const b = s.base, h = s.height;
      outer = [{ x: -b / 2, y: 0 }, { x: b / 2, y: 0 }, { x: 0, y: h }];
      // centre du cercle inscrit (triangle isocèle)
      const side = Math.hypot(b / 2, h);
      const rIn = (b * h) / (b + 2 * side);
      center = { x: 0, y: rIn };
      inscribed = rIn * 2;
      break;
    }
    case "hexagone": {
      const R = s.acrossFlats / Math.sqrt(3); // rayon du cercle circonscrit
      outer = Array.from({ length: 6 }, (_, i) => ({ x: R * Math.cos((Math.PI / 3) * i), y: R * Math.sin((Math.PI / 3) * i) }));
      inscribed = s.acrossFlats;
      break;
    }
  }
  const prims = [closed(outer, s.shape === "rond" ? "circle" : "polyline")];
  if (s.hole && s.hole > 0) {
    if (s.hole > inscribed - 2) return { prims, error: `Le trou (Ø${n(s.hole)} mm) doit laisser au moins 1 mm de matière : maximum Ø${n(Math.max(0, inscribed - 2))} mm pour cette forme.` };
    const h = arcPoints(center, s.hole / 2, 0, Math.PI * 2, 0.002);
    h.pop();
    prims.push(closed(h, "circle"));
  }
  return { prims };
}

export function analyzeShape(s: ShapeSpec): Analysis | { error: string } {
  const { prims, error } = shapePrimitives(s);
  if (error) return { error };
  return analyzePrimitives({
    fileName: shapeName(s),
    format: "svg",
    primitives: prims,
    counts: { lines: 0, arcs: 0, circles: prims.filter((p) => p.kind === "circle").length, polylines: prims.filter((p) => p.kind === "polyline").length, splines: 0, ellipses: 0, curves: 0, ignored: 0 },
    detectedUnit: "mm",
    unitConfidence: "header",
  });
}
