import type { Analysis, Pt } from "./types";

function rdp(pts: Pt[], eps: number): Pt[] {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack: [number, number][] = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    const A = pts[a], B = pts[b];
    const dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy) || 1e-12;
    let md = 0, mi = -1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs(dy * pts[i].x - dx * pts[i].y + B.x * A.y - B.y * A.x) / L;
      if (d > md) [md, mi] = [d, i];
    }
    if (md > eps && mi > 0) {
      keep[mi] = 1;
      stack.push([a, mi], [mi, b]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}

export type ViewerContour = { id: number; role: string; closed: boolean; pts: number[] };

/** Géométrie allégée pour le visualiseur (points arrondis au centième de mm). */
export function viewerGeometry(a: Analysis, maxPoints = 40000): ViewerContour[] {
  const total = a.contours.reduce((s, c) => s + c.pts.length, 0);
  let eps = 0.02;
  const out = () =>
    a.contours.map((c) => ({
      id: c.id,
      role: c.role,
      closed: c.closed,
      pts: rdp(c.pts, eps).flatMap((p) => [Math.round(p.x * 100) / 100, Math.round(p.y * 100) / 100]),
    }));
  let res = out();
  while (total > maxPoints && res.reduce((s, c) => s + c.pts.length / 2, 0) > maxPoints && eps < 5) {
    eps *= 2;
    res = out();
  }
  return res;
}

/** Résumé signé : ce que le serveur réutilise pour chiffrer, sans les points. */
export function pricingSummary(a: Analysis) {
  return {
    ...a,
    contours: a.contours
      .filter((c) => c.role === "hole")
      .map((c) => ({ ...c, pts: [] as Pt[] })),
  };
}
