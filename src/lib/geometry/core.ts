import type { Analysis, BBox, Contour, EntityCounts, Issue, Primitive, Pt, Unit } from "./types";
import { UNIT_TO_MM } from "./types";

// ---------- utilitaires ----------

export const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);

export function polyLength(pts: Pt[]): number {
  let l = 0;
  for (let i = 1; i < pts.length; i++) l += dist(pts[i - 1], pts[i]);
  return l;
}

export function signedArea(pts: Pt[]): number {
  let a = 0;
  for (let i = 0, n = pts.length; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n];
    a += p.x * q.y - q.x * p.y;
  }
  return a / 2;
}

export function bboxOf(pts: Pt[]): BBox {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return { minX, minY, maxX, maxY };
}

export function mergeBBox(a: BBox, b: BBox): BBox {
  return {
    minX: Math.min(a.minX, b.minX),
    minY: Math.min(a.minY, b.minY),
    maxX: Math.max(a.maxX, b.maxX),
    maxY: Math.max(a.maxY, b.maxY),
  };
}

export function pointInPolygon(p: Pt, poly: Pt[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

/** Discrétise un arc (angles en radians, sens trigonométrique). */
export function arcPoints(c: Pt, r: number, a0: number, a1: number, tolMm = 0.02): Pt[] {
  let sweep = a1 - a0;
  while (sweep <= 0) sweep += Math.PI * 2;
  // pas angulaire pour une flèche < tolérance
  const step = r > tolMm ? 2 * Math.acos(Math.max(-1, 1 - tolMm / r)) : Math.PI / 4;
  const n = Math.max(2, Math.min(720, Math.ceil(sweep / Math.max(step, 1e-3))));
  const pts: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + (sweep * i) / n;
    pts.push({ x: c.x + r * Math.cos(a), y: c.y + r * Math.sin(a) });
  }
  return pts;
}

function segIntersect(p1: Pt, p2: Pt, p3: Pt, p4: Pt): Pt | null {
  const d = (p2.x - p1.x) * (p4.y - p3.y) - (p2.y - p1.y) * (p4.x - p3.x);
  if (Math.abs(d) < 1e-12) return null;
  const t = ((p3.x - p1.x) * (p4.y - p3.y) - (p3.y - p1.y) * (p4.x - p3.x)) / d;
  const u = ((p3.x - p1.x) * (p2.y - p1.y) - (p3.y - p1.y) * (p2.x - p1.x)) / d;
  const e = 1e-7;
  if (t > e && t < 1 - e && u > e && u < 1 - e) return { x: p1.x + t * (p2.x - p1.x), y: p1.y + t * (p2.y - p1.y) };
  return null;
}

// ---------- chaînage des primitives en contours ----------

type Chain = { pts: Pt[]; length: number; op: "cut" | "engrave" };

function chainPrimitives(prims: Primitive[], tol: number): Chain[] {
  const chains: Chain[] = [];
  const open: Primitive[] = [];
  for (const p of prims) {
    if (p.closed || (p.pts.length > 2 && dist(p.pts[0], p.pts[p.pts.length - 1]) <= tol)) {
      const pts = p.pts.slice();
      if (dist(pts[0], pts[pts.length - 1]) <= tol) pts.pop();
      chains.push({ pts, length: p.length, op: p.op });
    } else open.push(p);
  }
  // index spatial des extrémités
  const key = (q: Pt) => `${Math.round(q.x / tol)}:${Math.round(q.y / tol)}`;
  const used = new Array(open.length).fill(false);
  const endIndex = new Map<string, number[]>();
  const addEnd = (q: Pt, i: number) => {
    const k = key(q);
    // recherche aussi les cases voisines pour tolérer les arrondis
    const arr = endIndex.get(k) ?? [];
    arr.push(i);
    endIndex.set(k, arr);
  };
  open.forEach((p, i) => {
    addEnd(p.pts[0], i);
    addEnd(p.pts[p.pts.length - 1], i);
  });
  const findNext = (q: Pt): number => {
    const gx = Math.round(q.x / tol), gy = Math.round(q.y / tol);
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++) {
        const arr = endIndex.get(`${gx + dx}:${gy + dy}`);
        if (!arr) continue;
        for (const i of arr) {
          if (used[i]) continue;
          const p = open[i];
          if (dist(p.pts[0], q) <= tol || dist(p.pts[p.pts.length - 1], q) <= tol) return i;
        }
      }
    return -1;
  };

  for (let i = 0; i < open.length; i++) {
    if (used[i]) continue;
    used[i] = true;
    let pts = open[i].pts.slice();
    let length = open[i].length;
    const op = open[i].op;
    // étendre par la fin puis par le début
    for (const dir of ["end", "start"] as const) {
      for (;;) {
        const tip = dir === "end" ? pts[pts.length - 1] : pts[0];
        if (pts.length > 2 && dist(pts[0], pts[pts.length - 1]) <= tol) break;
        const j = findNext(tip);
        if (j < 0) break;
        used[j] = true;
        const seg = open[j].pts.slice();
        if (dir === "end") {
          if (dist(seg[0], tip) > tol) seg.reverse();
          pts = pts.concat(seg.slice(1));
        } else {
          if (dist(seg[seg.length - 1], tip) > tol) seg.reverse();
          pts = seg.slice(0, -1).concat(pts);
        }
        length += open[j].length;
      }
    }
    chains.push({ pts, length, op });
  }
  return chains;
}

// ---------- analyse ----------

export type AnalyzeInput = {
  fileName: string;
  format: Analysis["format"];
  primitives: Primitive[]; // en unités du fichier
  counts: EntityCounts;
  detectedUnit: Unit;
  unitConfidence: Analysis["unitConfidence"];
  unitOverride?: Unit;
  extraIssues?: Issue[];
};

export function analyzePrimitives(input: AnalyzeInput): Analysis {
  const { detectedUnit, unitConfidence } = input;
  let suggestedUnit: Unit | undefined;
  const issues: Issue[] = [...(input.extraIssues ?? [])];

  // bbox brute pour l'heuristique d'unités
  const allRaw = input.primitives.flatMap((p) => p.pts);
  if (allRaw.length === 0) {
    return emptyAnalysis(input, [{ code: "EMPTY", severity: "error", message: "Aucune géométrie exploitable n'a été trouvée dans le fichier." }]);
  }
  const rawBox = bboxOf(allRaw);
  const rawMax = Math.max(rawBox.maxX - rawBox.minX, rawBox.maxY - rawBox.minY);
  if (unitConfidence !== "header") {
    // Heuristique : très petites valeurs → probablement des pouces ou des mètres.
    if (rawMax < 2) suggestedUnit = "m";
    else if (rawMax < 40) suggestedUnit = "in";
    else suggestedUnit = "mm";
    issues.push({
      code: "UNITS_UNCERTAIN",
      severity: "warning",
      message: `Le fichier ne précise pas ses unités. Merci de confirmer l'unité (suggestion : ${suggestedUnit}).`,
    });
  }

  const unit: Unit = input.unitOverride ?? (detectedUnit === "unitless" ? suggestedUnit ?? "mm" : detectedUnit);
  const k = UNIT_TO_MM[unit];
  const prims: Primitive[] = input.primitives.map((p) => ({
    ...p,
    pts: p.pts.map((q) => ({ x: q.x * k, y: q.y * k })),
    length: p.length * k,
  }));

  // géométries invalides (NaN, longueur nulle)
  const valid: Primitive[] = [];
  for (const p of prims) {
    if (p.pts.some((q) => !Number.isFinite(q.x) || !Number.isFinite(q.y))) {
      issues.push({ code: "INVALID_GEOMETRY", severity: "error", message: "Entité avec coordonnées invalides ignorée." });
      continue;
    }
    if (p.length < 1e-6) {
      issues.push({ code: "INVALID_GEOMETRY", severity: "warning", message: "Entité de longueur nulle ignorée.", at: p.pts[0] });
      continue;
    }
    valid.push(p);
  }

  // doublons : même primitive (extrémités + longueur) superposée
  const seen = new Map<string, number>();
  let duplicates = 0;
  const unique: Primitive[] = [];
  const r = (v: number) => Math.round(v * 100) / 100;
  for (const p of valid) {
    const a = p.pts[0], b = p.pts[p.pts.length - 1];
    const mid = p.pts[Math.floor(p.pts.length / 2)];
    const ends = [`${r(a.x)},${r(a.y)}`, `${r(b.x)},${r(b.y)}`].sort().join("|");
    const sig = `${ends}|${r(mid.x)},${r(mid.y)}|${r(p.length)}`;
    if (seen.has(sig)) {
      duplicates++;
      issues.push({ code: "DUPLICATE", severity: "warning", message: "Tracé en double détecté : il ne sera découpé qu'une fois.", at: mid });
      continue;
    }
    seen.set(sig, 1);
    unique.push(p);
  }

  const chains = chainPrimitives(unique, 0.05);

  const contours: Contour[] = chains.map((c, id) => {
    const closed = c.pts.length >= 3 && isClosedChain(c);
    const bbox = bboxOf(c.pts);
    return {
      id,
      pts: c.pts,
      closed,
      length: c.length,
      area: closed ? Math.abs(signedArea(c.pts)) : 0,
      bbox,
      depth: 0,
      role: closed ? "outer" : "open",
      op: c.op,
      minWidth: Math.min(bbox.maxX - bbox.minX, bbox.maxY - bbox.minY),
    };
  });

  // hiérarchie : profondeur = nombre de contours fermés (découpe) qui contiennent celui-ci
  const closedCut = contours.filter((c) => c.closed && c.op === "cut").sort((a, b) => b.area - a.area);
  for (const c of closedCut) {
    const probe = c.pts[0];
    let depth = 0;
    for (const o of closedCut) {
      if (o === c || o.area <= c.area) continue;
      if (probe.x < o.bbox.minX || probe.x > o.bbox.maxX || probe.y < o.bbox.minY || probe.y > o.bbox.maxY) continue;
      if (pointInPolygon(probe, o.pts)) depth++;
    }
    c.depth = depth;
    c.role = depth === 0 ? "outer" : depth % 2 === 1 ? "hole" : "island";
  }
  for (const c of contours) if (c.op === "engrave") c.role = "engrave";

  // surface nette : alternance de signe selon la profondeur
  let netArea = 0;
  for (const c of closedCut) netArea += c.depth % 2 === 0 ? c.area : -c.area;
  netArea = Math.max(0, netArea);

  const outerPerimeter = closedCut.filter((c) => c.depth === 0).reduce((s, c) => s + c.length, 0);
  const cutContours = contours.filter((c) => c.op === "cut");
  const cutLength = cutContours.reduce((s, c) => s + c.length, 0);
  const engraveLength = contours.filter((c) => c.op === "engrave").reduce((s, c) => s + c.length, 0);
  const holes = closedCut.filter((c) => c.role === "hole").length;
  const openCut = cutContours.filter((c) => !c.closed);

  for (const c of openCut) {
    issues.push({
      code: "OPEN_CONTOUR",
      severity: "error",
      message: `Contour ouvert (${c.length.toFixed(1)} mm) : la pièce ne peut pas être détachée tant qu'il n'est pas fermé.`,
      at: c.pts[c.pts.length - 1],
      contourId: c.id,
    });
  }

  // intersections entre contours de découpe (index par cellules pour limiter le coût)
  const intersections = findIntersections(cutContours, issues);

  const holeSizes = closedCut.filter((c) => c.role === "hole").map((c) => c.minWidth);
  const smallestHole = holeSizes.length ? Math.min(...holeSizes) : null;

  const bbox = contours.map((c) => c.bbox).reduce(mergeBBox);
  const width = bbox.maxX - bbox.minX;
  const height = bbox.maxY - bbox.minY;
  if (closedCut.filter((c) => c.depth === 0).length === 0 && cutContours.length > 0) {
    issues.push({ code: "OPEN_CONTOUR", severity: "error", message: "Aucun contour extérieur fermé : la pièce n'est pas définie." });
  }

  const hasError = issues.some((i) => i.severity === "error");
  return {
    format: input.format,
    fileName: input.fileName,
    detectedUnit,
    appliedUnit: unit,
    unitConfidence,
    suggestedUnit,
    bbox,
    width,
    height,
    netArea,
    outerPerimeter,
    cutLength,
    engraveLength,
    engraveArea: 0,
    contourCount: contours.length,
    closedContours: contours.filter((c) => c.closed).length,
    openContours: contours.filter((c) => !c.closed).length,
    holes,
    // un amorçage par contour de découpe (fermé ou ouvert)
    pierces: cutContours.length,
    smallestHole,
    counts: input.counts,
    duplicates,
    intersections,
    contours,
    issues,
    autoQuotable: !hasError,
  };
}

function isClosedChain(c: Chain): boolean {
  // un chaînage est fermé si ses extrémités se rejoignent ou si la primitive était fermée
  const a = c.pts[0], b = c.pts[c.pts.length - 1];
  const perim = polyLength(c.pts) + dist(a, b);
  return dist(a, b) <= Math.max(0.05, perim * 1e-6) || Math.abs(c.length - perim) < Math.max(0.05, perim * 1e-3);
}

function findIntersections(contours: Contour[], issues: Issue[]): number {
  const cell = 20;
  const grid = new Map<string, { c: number; i: number }[]>();
  contours.forEach((c, ci) => {
    const pts = c.pts;
    const n = c.closed ? pts.length : pts.length - 1;
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const x0 = Math.floor(Math.min(a.x, b.x) / cell), x1 = Math.floor(Math.max(a.x, b.x) / cell);
      const y0 = Math.floor(Math.min(a.y, b.y) / cell), y1 = Math.floor(Math.max(a.y, b.y) / cell);
      for (let gx = x0; gx <= x1; gx++)
        for (let gy = y0; gy <= y1; gy++) {
          const k = `${gx}:${gy}`;
          const arr = grid.get(k) ?? [];
          arr.push({ c: ci, i });
          grid.set(k, arr);
        }
    }
  });
  const reported = new Set<string>();
  let count = 0;
  for (const arr of grid.values()) {
    if (arr.length > 4000) continue; // garde-fou
    for (let m = 0; m < arr.length; m++)
      for (let n = m + 1; n < arr.length; n++) {
        const A = arr[m], B = arr[n];
        if (A.c === B.c) continue; // auto-intersections non testées ici (segments adjacents)
        const pa = contours[A.c].pts, pb = contours[B.c].pts;
        const hit = segIntersect(pa[A.i], pa[(A.i + 1) % pa.length], pb[B.i], pb[(B.i + 1) % pb.length]);
        if (!hit) continue;
        const key = `${Math.min(A.c, B.c)}-${Math.max(A.c, B.c)}-${Math.round(hit.x)}-${Math.round(hit.y)}`;
        if (reported.has(key)) continue;
        reported.add(key);
        count++;
        if (count <= 25)
          issues.push({ code: "INTERSECTION", severity: "error", message: "Deux contours se croisent : la géométrie est ambiguë.", at: hit });
      }
  }
  return count;
}

function emptyAnalysis(input: AnalyzeInput, issues: Issue[]): Analysis {
  return {
    format: input.format,
    fileName: input.fileName,
    detectedUnit: input.detectedUnit,
    appliedUnit: input.unitOverride ?? input.detectedUnit,
    unitConfidence: input.unitConfidence,
    bbox: { minX: 0, minY: 0, maxX: 0, maxY: 0 },
    width: 0,
    height: 0,
    netArea: 0,
    outerPerimeter: 0,
    cutLength: 0,
    engraveLength: 0,
    engraveArea: 0,
    contourCount: 0,
    closedContours: 0,
    openContours: 0,
    holes: 0,
    pierces: 0,
    smallestHole: null,
    counts: input.counts,
    duplicates: 0,
    intersections: 0,
    contours: [],
    issues,
    autoQuotable: false,
  };
}

/** Contrôles dépendant de la matière et de la machine. */
export function materialChecks(
  a: Analysis,
  opts: { thickness: number; minHoleFactor: number; minHoleAbs: number; bedW: number; bedH: number },
): Issue[] {
  const out: Issue[] = [];
  const minHole = Math.max(opts.minHoleAbs, opts.thickness * opts.minHoleFactor);
  for (const c of a.contours) {
    if (c.role === "hole" && c.minWidth < minHole) {
      out.push({
        code: "DETAIL_TOO_FINE",
        severity: "error",
        message: `Évidement de ${c.minWidth.toFixed(2)} mm trop petit pour cette épaisseur (minimum ${minHole.toFixed(2)} mm).`,
        at: { x: (c.bbox.minX + c.bbox.maxX) / 2, y: (c.bbox.minY + c.bbox.maxY) / 2 },
        contourId: c.id,
      });
    }
  }
  const fits =
    (a.width <= opts.bedW && a.height <= opts.bedH) || (a.width <= opts.bedH && a.height <= opts.bedW);
  if (!fits) {
    out.push({
      code: "TOO_LARGE",
      severity: "error",
      message: `Pièce de ${a.width.toFixed(0)} × ${a.height.toFixed(0)} mm : au-delà de la zone utile machine (${opts.bedW} × ${opts.bedH} mm).`,
    });
  }
  return out;
}
