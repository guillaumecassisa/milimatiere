import { NextResponse } from "next/server";
import { z } from "zod";
import { analyzePrimitives } from "@/lib/geometry/core";
import { arcPoints, polyLength } from "@/lib/geometry/core";
import { pricingSummary, viewerGeometry } from "@/lib/geometry/simplify";
import { sign } from "@/lib/security/sign";
import type { Primitive, Pt } from "@/lib/geometry/types";

export const runtime = "nodejs";

// Génère la géométrie réelle d'une plaque personnalisée (contour arrondi + trous de fixation)
// puis la signe comme un fichier importé : le prix passe par le même moteur que le configurateur.
const S = z.object({
  w: z.number().min(30).max(600), h: z.number().min(20).max(400), radius: z.number().min(0).max(30),
  holes: z.boolean(), text: z.string().max(80), textHeight: z.number().min(4).max(120),
});

export async function POST(req: Request) {
  const p = S.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Paramètres invalides." }, { status: 400 });
  const { w, h, holes, text, textHeight } = p.data;
  const r = Math.min(p.data.radius, w / 2 - 1, h / 2 - 1);
  const outline: Pt[] = [];
  const corners: [number, number, number][] = [[w - r, r, -Math.PI / 2], [w - r, h - r, 0], [r, h - r, Math.PI / 2], [r, r, Math.PI]];
  for (const [cx, cy, a0] of corners) outline.push(...(r > 0 ? arcPoints({ x: cx, y: cy }, r, a0, a0 + Math.PI / 2) : [{ x: cx, y: cy }]));
  const prims: Primitive[] = [{ kind: "polyline", pts: [...outline, outline[0]], length: polyLength([...outline, outline[0]]), closed: true, layer: "0", op: "cut" }];
  if (holes) {
    for (const x of [Math.max(8, r + 2), w - Math.max(8, r + 2)]) {
      const c = arcPoints({ x, y: h / 2 }, 2.25, 0, Math.PI * 2);
      prims.push({ kind: "circle", pts: c, length: polyLength(c), closed: true, layer: "0", op: "cut" });
    }
  }
  const a = analyzePrimitives({ fileName: "plaque-personnalisee.svg", format: "svg", primitives: prims, counts: { lines: 0, arcs: 0, circles: holes ? 2 : 0, polylines: 1, splines: 0, ellipses: 0, curves: 0, ignored: 0 }, detectedUnit: "mm", unitConfidence: "header" });
  // zone de gravure du texte : estimation surfacique du bloc de texte (raster)
  const textW = Math.min(w - 10, text.length * textHeight * 0.62);
  a.engraveArea = text.trim() ? textW * textHeight : 0;
  const token = sign({ v: 1, sha256: "shop", fileId: null, a: pricingSummary(a), iat: Date.now() });
  const { contours, ...rest } = a;
  void contours;
  return NextResponse.json({ token, analysis: rest, geometry: viewerGeometry(a), textBox: { w: textW, h: textHeight } });
}
