import DxfParser from "dxf-parser";
import type { EntityCounts, Issue, Primitive, Pt, Unit } from "./types";
import { arcPoints, polyLength } from "./core";

/* eslint-disable @typescript-eslint/no-explicit-any */

const INSUNITS: Record<number, Unit> = { 0: "unitless", 1: "in", 2: "ft", 4: "mm", 5: "cm", 6: "m" };

type M = [number, number, number, number, number, number]; // a b c d e f : x' = a x + c y + e
const I: M = [1, 0, 0, 1, 0, 0];
const mul = (m: M, n: M): M => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
];
const apply = (m: M, p: Pt): Pt => ({ x: m[0] * p.x + m[2] * p.y + m[4], y: m[1] * p.x + m[3] * p.y + m[5] });

const ENGRAVE_LAYER = /grav|engrav|marq|mark|etch/i;

/** Point de rencontre d'un segment avec renflement (bulge) d'une polyligne. */
function bulgeSegment(a: Pt, b: Pt, bulge: number): Pt[] {
  if (!bulge) return [a, b];
  const theta = 4 * Math.atan(bulge);
  const chord = Math.hypot(b.x - a.x, b.y - a.y);
  const r = chord / (2 * Math.sin(Math.abs(theta) / 2));
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  const h = Math.sqrt(Math.max(0, r * r - (chord / 2) ** 2));
  const nx = -(b.y - a.y) / chord, ny = (b.x - a.x) / chord;
  const s = (bulge > 0 ? 1 : -1) * (Math.abs(theta) > Math.PI ? -1 : 1);
  const c = { x: mx + nx * h * s, y: my + ny * h * s };
  let a0 = Math.atan2(a.y - c.y, a.x - c.x);
  let a1 = Math.atan2(b.y - c.y, b.x - c.x);
  if (bulge > 0) {
    const pts = arcPoints(c, r, a0, a1);
    return pts;
  }
  // sens horaire : on génère dans le sens trigo puis on inverse
  [a0, a1] = [a1, a0];
  return arcPoints(c, r, a0, a1).reverse();
}

function deBoor(k: number, x: number, t: number[], c: Pt[], p: number): Pt {
  const d = [] as Pt[];
  for (let j = 0; j <= p; j++) d.push({ ...c[j + k - p] });
  for (let r = 1; r <= p; r++)
    for (let j = p; j >= r; j--) {
      const den = t[j + 1 + k - r] - t[j + k - p];
      const alpha = den === 0 ? 0 : (x - t[j + k - p]) / den;
      d[j] = { x: (1 - alpha) * d[j - 1].x + alpha * d[j].x, y: (1 - alpha) * d[j - 1].y + alpha * d[j].y };
    }
  return d[p];
}

function splinePoints(e: any): Pt[] {
  const cps: Pt[] = (e.controlPoints ?? []).map((p: any) => ({ x: p.x, y: p.y }));
  const knots: number[] = e.knotValues ?? [];
  const p: number = e.degreeOfSplineCurve ?? 3;
  if (cps.length > p && knots.length === cps.length + p + 1) {
    const t0 = knots[p], t1 = knots[knots.length - p - 1];
    const n = Math.min(2000, Math.max(32, cps.length * 24));
    const out: Pt[] = [];
    for (let i = 0; i <= n; i++) {
      const x = t0 + ((t1 - t0) * i) / n;
      let k = p;
      while (k < knots.length - p - 2 && x >= knots[k + 1]) k++;
      out.push(deBoor(k, Math.min(x, t1 - 1e-12 * Math.abs(t1 || 1)), knots, cps, p));
    }
    return out;
  }
  const fit: Pt[] = (e.fitPoints ?? []).map((q: any) => ({ x: q.x, y: q.y }));
  return fit.length >= 2 ? fit : cps;
}

export type DxfParseResult = {
  primitives: Primitive[];
  counts: EntityCounts;
  detectedUnit: Unit;
  unitConfidence: "header" | "none";
  issues: Issue[];
};

export function parseDxf(text: string): DxfParseResult {
  const parser = new DxfParser();
  let dxf: any;
  try {
    dxf = parser.parseSync(text);
  } catch (err) {
    throw new Error("Fichier DXF illisible : " + (err as Error).message);
  }
  if (!dxf) throw new Error("Fichier DXF vide ou illisible.");

  const counts: EntityCounts = { lines: 0, arcs: 0, circles: 0, polylines: 0, splines: 0, ellipses: 0, curves: 0, ignored: 0 };
  const issues: Issue[] = [];
  const prims: Primitive[] = [];
  const ignoredTypes = new Set<string>();

  const code = dxf.header?.["$INSUNITS"];
  const detectedUnit: Unit = typeof code === "number" && INSUNITS[code] ? INSUNITS[code] : "unitless";
  const unitConfidence = detectedUnit === "unitless" ? "none" : "header";

  const push = (kind: Primitive["kind"], pts: Pt[], closed: boolean, layer: string, m: M) => {
    const tp = pts.map((q) => apply(m, q));
    if (closed && tp.length > 1) tp.push(tp[0]);
    prims.push({
      kind,
      pts: tp,
      length: polyLength(tp),
      closed,
      layer,
      op: ENGRAVE_LAYER.test(layer) ? "engrave" : "cut",
    });
  };

  const walk = (entities: any[], m: M, depth: number) => {
    if (depth > 8) return;
    for (const e of entities ?? []) {
      const layer = String(e.layer ?? "0");
      switch (e.type) {
        case "LINE":
          counts.lines++;
          push("line", [e.vertices[0], e.vertices[1]].map((v: any) => ({ x: v.x, y: v.y })), false, layer, m);
          break;
        case "ARC":
          counts.arcs++;
          push("arc", arcPoints(e.center, e.radius, e.startAngle, e.endAngle), false, layer, m);
          break;
        case "CIRCLE": {
          counts.circles++;
          const pts = arcPoints(e.center, e.radius, 0, Math.PI * 2);
          pts.pop();
          push("circle", pts, true, layer, m);
          break;
        }
        case "LWPOLYLINE":
        case "POLYLINE": {
          counts.polylines++;
          const vs: any[] = (e.vertices ?? []).filter((v: any) => Number.isFinite(v.x));
          if (vs.length < 2) {
            counts.ignored++;
            break;
          }
          const closed = !!e.shape || !!e.closed;
          const pts: Pt[] = [];
          const n = closed ? vs.length : vs.length - 1;
          for (let i = 0; i < n; i++) {
            const a = vs[i], b = vs[(i + 1) % vs.length];
            const seg = bulgeSegment({ x: a.x, y: a.y }, { x: b.x, y: b.y }, a.bulge ?? 0);
            if (pts.length) seg.shift();
            pts.push(...seg);
          }
          if (closed) pts.pop();
          push("polyline", pts, closed, layer, m);
          break;
        }
        case "SPLINE": {
          counts.splines++;
          const pts = splinePoints(e);
          if (pts.length < 2) {
            counts.ignored++;
            break;
          }
          push("spline", pts, !!e.closed, layer, m);
          break;
        }
        case "ELLIPSE": {
          counts.ellipses++;
          const c = e.center, maj = e.majorAxisEndPoint;
          const ratio = e.axisRatio ?? 1;
          const rot = Math.atan2(maj.y, maj.x);
          const a = Math.hypot(maj.x, maj.y), b = a * ratio;
          const t0 = e.startAngle ?? 0;
          let t1 = e.endAngle ?? Math.PI * 2;
          while (t1 <= t0) t1 += Math.PI * 2;
          const full = Math.abs(t1 - t0 - Math.PI * 2) < 1e-6;
          const n = Math.max(32, Math.ceil(((t1 - t0) / (Math.PI * 2)) * 360));
          const pts: Pt[] = [];
          for (let i = 0; i <= n; i++) {
            const t = t0 + ((t1 - t0) * i) / n;
            const x = a * Math.cos(t), y = b * Math.sin(t);
            pts.push({ x: c.x + x * Math.cos(rot) - y * Math.sin(rot), y: c.y + x * Math.sin(rot) + y * Math.cos(rot) });
          }
          if (full) pts.pop();
          push("ellipse", pts, full, layer, m);
          break;
        }
        case "INSERT": {
          const block = dxf.blocks?.[e.name];
          if (!block) {
            counts.ignored++;
            break;
          }
          const sx = e.xScale ?? 1, sy = e.yScale ?? 1;
          const r = ((e.rotation ?? 0) * Math.PI) / 180;
          const bp = block.position ?? { x: 0, y: 0 };
          const t: M = [Math.cos(r) * sx, Math.sin(r) * sx, -Math.sin(r) * sy, Math.cos(r) * sy, e.position.x, e.position.y];
          const base: M = [1, 0, 0, 1, -bp.x, -bp.y];
          walk(block.entities, mul(m, mul(t, base)), depth + 1);
          break;
        }
        default:
          counts.ignored++;
          ignoredTypes.add(e.type);
      }
    }
  };
  walk(dxf.entities, I, 0);

  const notCut = [...ignoredTypes].filter((t) => !["TEXT", "MTEXT", "DIMENSION", "POINT", "HATCH", "ATTDEF"].includes(t));
  if (ignoredTypes.has("TEXT") || ignoredTypes.has("MTEXT"))
    issues.push({
      code: "UNSUPPORTED_ENTITY",
      severity: "warning",
      message: "Le fichier contient des textes non vectorisés : ils ne seront pas découpés. Convertissez-les en contours (polylignes) si vous souhaitez les découper.",
    });
  if (ignoredTypes.has("DIMENSION"))
    issues.push({ code: "UNSUPPORTED_ENTITY", severity: "info", message: "Les cotes (DIMENSION) sont ignorées." });
  if (notCut.length)
    issues.push({ code: "UNSUPPORTED_ENTITY", severity: "warning", message: `Entités ignorées : ${notCut.join(", ")}.` });

  return { primitives: prims, counts, detectedUnit, unitConfidence, issues };
}
