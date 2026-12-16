import type { EntityCounts, Issue, Primitive, Pt } from "./types";
import { polyLength } from "./core";

type M = [number, number, number, number, number, number];
const I: M = [1, 0, 0, 1, 0, 0];
const mul = (m: M, n: M): M => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
];
const ap = (m: M, p: Pt): Pt => ({ x: m[0] * p.x + m[2] * p.y + m[4], y: m[1] * p.x + m[3] * p.y + m[5] });

function parseTransform(s: string | undefined): M {
  if (!s) return I;
  let m: M = I;
  const re = /(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)/g;
  let r: RegExpExecArray | null;
  while ((r = re.exec(s))) {
    const v = r[2].split(/[\s,]+/).filter(Boolean).map(Number);
    let t: M = I;
    switch (r[1]) {
      case "matrix":
        t = v as M;
        break;
      case "translate":
        t = [1, 0, 0, 1, v[0] ?? 0, v[1] ?? 0];
        break;
      case "scale":
        t = [v[0], 0, 0, v[1] ?? v[0], 0, 0];
        break;
      case "rotate": {
        const a = ((v[0] ?? 0) * Math.PI) / 180;
        const rot: M = [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0];
        t = v.length >= 3 ? mul(mul([1, 0, 0, 1, v[1], v[2]], rot), [1, 0, 0, 1, -v[1], -v[2]]) : rot;
        break;
      }
      case "skewX":
        t = [1, 0, Math.tan((v[0] * Math.PI) / 180), 1, 0, 0];
        break;
      case "skewY":
        t = [1, Math.tan((v[0] * Math.PI) / 180), 0, 1, 0, 0];
        break;
    }
    m = mul(m, t);
  }
  return m;
}

function attrs(tag: string): Record<string, string> {
  const out: Record<string, string> = {};
  const re = /([\w:-]+)\s*=\s*("([^"]*)"|'([^']*)')/g;
  let r: RegExpExecArray | null;
  while ((r = re.exec(tag))) out[r[1]] = r[3] ?? r[4] ?? "";
  return out;
}

const num = (s: string | undefined, d = 0) => {
  const v = parseFloat(s ?? "");
  return Number.isFinite(v) ? v : d;
};

const LENGTH_MM: Record<string, number> = { mm: 1, cm: 10, in: 25.4, pt: 25.4 / 72, pc: 25.4 / 6, px: 25.4 / 96, "": 25.4 / 96 };

function cubic(p0: Pt, p1: Pt, p2: Pt, p3: Pt, n = 24): Pt[] {
  const o: Pt[] = [];
  for (let i = 1; i <= n; i++) {
    const t = i / n, u = 1 - t;
    o.push({
      x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
      y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
    });
  }
  return o;
}

function svgArc(p0: Pt, rx: number, ry: number, phiDeg: number, large: number, sweep: number, p1: Pt): Pt[] {
  if (rx === 0 || ry === 0) return [p1];
  const phi = (phiDeg * Math.PI) / 180;
  const cos = Math.cos(phi), sin = Math.sin(phi);
  const dx = (p0.x - p1.x) / 2, dy = (p0.y - p1.y) / 2;
  const x1 = cos * dx + sin * dy, y1 = -sin * dx + cos * dy;
  rx = Math.abs(rx);
  ry = Math.abs(ry);
  const lam = (x1 * x1) / (rx * rx) + (y1 * y1) / (ry * ry);
  if (lam > 1) {
    rx *= Math.sqrt(lam);
    ry *= Math.sqrt(lam);
  }
  const sign = large === sweep ? -1 : 1;
  const num_ = rx * rx * ry * ry - rx * rx * y1 * y1 - ry * ry * x1 * x1;
  const den = rx * rx * y1 * y1 + ry * ry * x1 * x1;
  const co = sign * Math.sqrt(Math.max(0, num_ / den));
  const cx1 = (co * rx * y1) / ry, cy1 = (-co * ry * x1) / rx;
  const cx = cos * cx1 - sin * cy1 + (p0.x + p1.x) / 2;
  const cy = sin * cx1 + cos * cy1 + (p0.y + p1.y) / 2;
  const ang = (ux: number, uy: number, vx: number, vy: number) => Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
  const t1 = ang(1, 0, (x1 - cx1) / rx, (y1 - cy1) / ry);
  let dt = ang((x1 - cx1) / rx, (y1 - cy1) / ry, (-x1 - cx1) / rx, (-y1 - cy1) / ry);
  if (!sweep && dt > 0) dt -= 2 * Math.PI;
  if (sweep && dt < 0) dt += 2 * Math.PI;
  const n = Math.max(8, Math.ceil((Math.abs(dt) / (Math.PI * 2)) * 96));
  const o: Pt[] = [];
  for (let i = 1; i <= n; i++) {
    const t = t1 + (dt * i) / n;
    const x = rx * Math.cos(t), y = ry * Math.sin(t);
    o.push({ x: cos * x - sin * y + cx, y: sin * x + cos * y + cy });
  }
  return o;
}

/** Convertit un attribut "d" en sous-chemins (liste de points + fermé). */
export function parsePathD(d: string): { pts: Pt[]; closed: boolean; curves: boolean }[] {
  const toks = d.match(/[a-zA-Z]|-?(?:\d*\.\d+|\d+\.?)(?:e[-+]?\d+)?/gi) ?? [];
  const out: { pts: Pt[]; closed: boolean; curves: boolean }[] = [];
  let i = 0, cmd = "";
  let cur: Pt = { x: 0, y: 0 }, start: Pt = { x: 0, y: 0 };
  let sub: { pts: Pt[]; closed: boolean; curves: boolean } | null = null;
  let lastCtrl: Pt | null = null, lastQ: Pt | null = null;
  const n = () => parseFloat(toks[i++]);
  const isNum = () => i < toks.length && !/^[a-zA-Z]$/.test(toks[i]);
  const begin = () => {
    if (sub && sub.pts.length > 1) out.push(sub);
    sub = { pts: [cur], closed: false, curves: false };
  };
  while (i < toks.length) {
    if (/^[a-zA-Z]$/.test(toks[i])) cmd = toks[i++];
    else if (!cmd) {
      i++;
      continue;
    }
    const rel = cmd === cmd.toLowerCase();
    const C = cmd.toUpperCase();
    const o = rel ? cur : { x: 0, y: 0 };
    switch (C) {
      case "M": {
        cur = { x: o.x + n(), y: o.y + n() };
        start = cur;
        begin();
        cmd = rel ? "l" : "L";
        lastCtrl = lastQ = null;
        continue;
      }
      case "L":
        cur = { x: o.x + n(), y: o.y + n() };
        sub!.pts.push(cur);
        break;
      case "H":
        cur = { x: (rel ? cur.x : 0) + n(), y: cur.y };
        sub!.pts.push(cur);
        break;
      case "V":
        cur = { x: cur.x, y: (rel ? cur.y : 0) + n() };
        sub!.pts.push(cur);
        break;
      case "C": {
        const c1 = { x: o.x + n(), y: o.y + n() }, c2 = { x: o.x + n(), y: o.y + n() }, p = { x: o.x + n(), y: o.y + n() };
        sub!.pts.push(...cubic(cur, c1, c2, p));
        sub!.curves = true;
        lastCtrl = c2;
        cur = p;
        if (!isNum()) {
          lastQ = null;
        }
        continue;
      }
      case "S": {
        const c1: Pt = lastCtrl ? { x: 2 * cur.x - lastCtrl.x, y: 2 * cur.y - lastCtrl.y } : cur;
        const c2 = { x: o.x + n(), y: o.y + n() }, p = { x: o.x + n(), y: o.y + n() };
        sub!.pts.push(...cubic(cur, c1, c2, p));
        sub!.curves = true;
        lastCtrl = c2;
        cur = p;
        continue;
      }
      case "Q": {
        const q = { x: o.x + n(), y: o.y + n() }, p = { x: o.x + n(), y: o.y + n() };
        const c1 = { x: cur.x + (2 / 3) * (q.x - cur.x), y: cur.y + (2 / 3) * (q.y - cur.y) };
        const c2 = { x: p.x + (2 / 3) * (q.x - p.x), y: p.y + (2 / 3) * (q.y - p.y) };
        sub!.pts.push(...cubic(cur, c1, c2, p));
        sub!.curves = true;
        lastQ = q;
        cur = p;
        continue;
      }
      case "T": {
        const q: Pt = lastQ ? { x: 2 * cur.x - lastQ.x, y: 2 * cur.y - lastQ.y } : cur;
        const p = { x: o.x + n(), y: o.y + n() };
        const c1 = { x: cur.x + (2 / 3) * (q.x - cur.x), y: cur.y + (2 / 3) * (q.y - cur.y) };
        const c2 = { x: p.x + (2 / 3) * (q.x - p.x), y: p.y + (2 / 3) * (q.y - p.y) };
        sub!.pts.push(...cubic(cur, c1, c2, p));
        sub!.curves = true;
        lastQ = q;
        cur = p;
        continue;
      }
      case "A": {
        const rx = n(), ry = n(), rot = n(), la = n(), sw = n();
        const p = { x: o.x + n(), y: o.y + n() };
        sub!.pts.push(...svgArc(cur, rx, ry, rot, la, sw, p));
        sub!.curves = true;
        cur = p;
        break;
      }
      case "Z":
        if (sub) {
          sub.closed = true;
          out.push(sub);
        }
        cur = start;
        sub = { pts: [cur], closed: false, curves: false };
        cmd = "";
        break;
      default:
        i++;
    }
    lastCtrl = lastQ = null;
  }
  if (sub && (sub as { pts: Pt[] }).pts.length > 1) out.push(sub);
  return out.filter((s) => s.pts.length > 1);
}

export function parseSvg(text: string): {
  primitives: Primitive[];
  counts: EntityCounts;
  unitConfidence: "header" | "heuristic";
  issues: Issue[];
} {
  const counts: EntityCounts = { lines: 0, arcs: 0, circles: 0, polylines: 0, splines: 0, ellipses: 0, curves: 0, ignored: 0 };
  const issues: Issue[] = [];
  const prims: Primitive[] = [];
  const clean = text.replace(/<!--[\s\S]*?-->/g, "").replace(/<(defs|clipPath|mask|style|metadata)[\s\S]*?<\/\1>/gi, "");

  // échelle racine : largeur physique / viewBox
  const rootTag = clean.match(/<svg\b[^>]*>/i)?.[0] ?? "";
  const ra = attrs(rootTag);
  let base: M = I;
  let unitConfidence: "header" | "heuristic" = "heuristic";
  const vb = (ra.viewBox ?? "").split(/[\s,]+/).map(Number);
  const wm = (ra.width ?? "").match(/^([\d.]+)\s*(mm|cm|in|pt|pc|px)?$/);
  if (wm) {
    const unit = wm[2] ?? "";
    const wmm = parseFloat(wm[1]) * LENGTH_MM[unit];
    if (unit && unit !== "px") unitConfidence = "header";
    const sx = vb.length === 4 && vb[2] > 0 ? wmm / vb[2] : LENGTH_MM[unit];
    base = [sx, 0, 0, sx, vb.length === 4 ? -vb[0] * sx : 0, vb.length === 4 ? -vb[1] * sx : 0];
  } else {
    base = [LENGTH_MM.px, 0, 0, LENGTH_MM.px, 0, 0];
  }
  // retournement vertical : repère mathématique comme le DXF
  base = mul([1, 0, 0, -1, 0, 0], base);

  const stack: M[] = [base];
  const tagRe = /<\/?([a-zA-Z][\w:-]*)\b[^>]*?(\/?)>/g;
  let r: RegExpExecArray | null;
  while ((r = tagRe.exec(clean))) {
    const full = r[0], name = r[1].toLowerCase();
    const closing = full.startsWith("</");
    const selfClose = r[2] === "/" || full.endsWith("/>");
    if (closing) {
      if (name === "g" || name === "svg" || name === "a") stack.pop();
      continue;
    }
    const a = attrs(full);
    const m = mul(stack[stack.length - 1], parseTransform(a.transform));
    const layer = a.id ?? a.class ?? a["inkscape:label"] ?? name;
    const stroke = (a.stroke ?? (a.style?.match(/stroke:\s*([^;]+)/)?.[1] ?? "")).toLowerCase();
    // convention atelier : trait bleu (#0000ff) = gravure, sinon découpe
    const op: "cut" | "engrave" = /grav|engrav|mark/i.test(layer) || stroke === "#0000ff" || stroke === "blue" ? "engrave" : "cut";
    const push = (kind: Primitive["kind"], pts: Pt[], closed: boolean) => {
      const tp = pts.map((p) => ap(m, p));
      if (closed) tp.push(tp[0]);
      prims.push({ kind, pts: tp, length: polyLength(tp), closed, layer, op });
    };
    switch (name) {
      case "g":
      case "svg":
      case "a":
        if (!selfClose) stack.push(name === "svg" && stack.length === 1 ? base : m);
        break;
      case "path":
        for (const s of parsePathD(a.d ?? "")) {
          if (s.curves) counts.curves++;
          else counts.polylines++;
          const pts = s.pts.slice();
          if (s.closed && pts.length > 1 && Math.hypot(pts[0].x - pts[pts.length - 1].x, pts[0].y - pts[pts.length - 1].y) < 1e-9) pts.pop();
          push(s.curves ? "curve" : "polyline", pts, s.closed);
        }
        break;
      case "rect": {
        counts.polylines++;
        const x = num(a.x), y = num(a.y), w = num(a.width), h = num(a.height);
        push("polyline", [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }], true);
        break;
      }
      case "circle":
      case "ellipse": {
        if (name === "circle") counts.circles++;
        else counts.ellipses++;
        const cx = num(a.cx), cy = num(a.cy);
        const rx = name === "circle" ? num(a.r) : num(a.rx), ry = name === "circle" ? num(a.r) : num(a.ry);
        const pts: Pt[] = [];
        for (let k = 0; k < 180; k++) pts.push({ x: cx + rx * Math.cos((k / 180) * Math.PI * 2), y: cy + ry * Math.sin((k / 180) * Math.PI * 2) });
        push(name === "circle" ? "circle" : "ellipse", pts, true);
        break;
      }
      case "line":
        counts.lines++;
        push("line", [{ x: num(a.x1), y: num(a.y1) }, { x: num(a.x2), y: num(a.y2) }], false);
        break;
      case "polyline":
      case "polygon": {
        counts.polylines++;
        const v = (a.points ?? "").split(/[\s,]+/).filter(Boolean).map(Number);
        const pts: Pt[] = [];
        for (let k = 0; k + 1 < v.length; k += 2) pts.push({ x: v[k], y: v[k + 1] });
        if (pts.length >= 2) push("polyline", pts, name === "polygon");
        break;
      }
      case "text":
      case "image":
      case "use":
        counts.ignored++;
        if (name === "text")
          issues.push({ code: "UNSUPPORTED_ENTITY", severity: "warning", message: "Texte SVG non vectorisé ignoré : convertissez les textes en tracés." });
        if (name === "image")
          issues.push({ code: "UNSUPPORTED_ENTITY", severity: "warning", message: "Image intégrée ignorée : importez-la séparément pour une gravure." });
        break;
    }
  }
  return { primitives: prims, counts, unitConfidence, issues };
}
