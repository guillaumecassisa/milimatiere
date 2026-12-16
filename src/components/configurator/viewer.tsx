"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Grid3x3, Maximize, RotateCw, Ruler, ZoomIn, ZoomOut } from "lucide-react";

export type ViewerContour = { id: number; role: string; closed: boolean; pts: number[] };
export type ViewerIssue = { code: string; severity: string; message: string; at?: { x: number; y: number } };

const COLORS: Record<string, string> = {
  outer: "#30392A",
  hole: "#49533B",
  island: "#30392A",
  open: "#E03A2F",
  engrave: "#2F6FE0",
};

export function Viewer({ geometry, issues, width, height, raster }: { geometry: ViewerContour[]; issues: ViewerIssue[]; width: number; height: number; raster?: string | null }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const [rot, setRot] = useState(0);
  const [grid, setGrid] = useState(true);
  const [dims, setDims] = useState(true);
  const view = useRef({ scale: 1, ox: 0, oy: 0 });
  const drag = useRef<{ x: number; y: number; pinch?: number } | null>(null);
  const img = useRef<HTMLImageElement | null>(null);
  const [, force] = useState(0);

  const bounds = useCallback(() => {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const c of geometry) for (let i = 0; i < c.pts.length; i += 2) {
      minX = Math.min(minX, c.pts[i]); maxX = Math.max(maxX, c.pts[i]);
      minY = Math.min(minY, c.pts[i + 1]); maxY = Math.max(maxY, c.pts[i + 1]);
    }
    if (!Number.isFinite(minX)) return { minX: 0, minY: 0, maxX: width || 100, maxY: height || 100 };
    return { minX, minY, maxX, maxY };
  }, [geometry, width, height]);

  const fit = useCallback(() => {
    const cv = ref.current;
    if (!cv) return;
    const b = bounds();
    const rw = rot % 180 === 0 ? b.maxX - b.minX : b.maxY - b.minY;
    const rh = rot % 180 === 0 ? b.maxY - b.minY : b.maxX - b.minX;
    const s = Math.min((cv.clientWidth - 80) / Math.max(rw, 1e-3), (cv.clientHeight - 80) / Math.max(rh, 1e-3));
    view.current = { scale: s, ox: cv.clientWidth / 2, oy: cv.clientHeight / 2 };
    force((n) => n + 1);
  }, [bounds, rot]);

  useEffect(() => {
    if (raster) {
      const i = new Image();
      i.onload = () => force((n) => n + 1);
      i.src = raster;
      img.current = i;
    } else img.current = null;
  }, [raster]);

  useEffect(() => {
    fit();
    const ro = new ResizeObserver(() => fit());
    if (wrap.current) ro.observe(wrap.current);
    return () => ro.disconnect();
  }, [fit]);

  // dessin
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const dpr = window.devicePixelRatio || 1;
    cv.width = cv.clientWidth * dpr;
    cv.height = cv.clientHeight * dpr;
    const g = cv.getContext("2d")!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = "#FAF9F5";
    g.fillRect(0, 0, cv.clientWidth, cv.clientHeight);
    const b = bounds();
    const cx = (b.minX + b.maxX) / 2, cy = (b.minY + b.maxY) / 2;
    const { scale: s, ox, oy } = view.current;
    const a = (rot * Math.PI) / 180, cos = Math.cos(a), sin = Math.sin(a);
    const tx = (x: number, y: number): [number, number] => {
      const dx = x - cx, dy = y - cy;
      const rx = dx * cos - dy * sin, ry = dx * sin + dy * cos;
      return [ox + rx * s, oy - ry * s];
    };

    if (grid) {
      // pas de grille adapté au zoom : 1, 5, 10, 50, 100 mm…
      const steps = [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];
      const step = steps.find((st) => st * s >= 14) ?? 1000;
      g.lineWidth = 1;
      const W = cv.clientWidth, H = cv.clientHeight;
      const startX = ((ox % (step * s)) + step * s) % (step * s);
      const startY = ((oy % (step * s)) + step * s) % (step * s);
      for (let x = startX, i = 0; x < W; x += step * s, i++) {
        g.strokeStyle = "rgba(73,83,59,0.08)";
        g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke();
      }
      for (let y = startY; y < H; y += step * s) {
        g.strokeStyle = "rgba(73,83,59,0.08)";
        g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
      }
      g.fillStyle = "rgba(36,36,36,0.45)";
      g.font = "11px 'Space Grotesk Variable', sans-serif";
      g.fillText(`grille ${step} mm`, 10, H - 10);
    }

    if (img.current?.complete && raster) {
      const [x0, y0] = tx(b.minX, b.maxY);
      g.save();
      g.translate(x0, y0);
      g.rotate((-rot * Math.PI) / 180);
      g.globalAlpha = 0.9;
      g.drawImage(img.current, 0, 0, (b.maxX - b.minX) * s, (b.maxY - b.minY) * s);
      g.restore();
    }

    // remplissage matière (pair/impair pour montrer les évidements)
    g.beginPath();
    for (const c of geometry) {
      if (!c.closed || c.role === "engrave" || c.role === "open") continue;
      for (let i = 0; i < c.pts.length; i += 2) {
        const [x, y] = tx(c.pts[i], c.pts[i + 1]);
        if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.closePath();
    }
    g.fillStyle = "rgba(73,83,59,0.14)";
    g.fill("evenodd");

    for (const c of geometry) {
      g.beginPath();
      for (let i = 0; i < c.pts.length; i += 2) {
        const [x, y] = tx(c.pts[i], c.pts[i + 1]);
        if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      if (c.closed) g.closePath();
      g.strokeStyle = COLORS[c.role] ?? "#30392A";
      g.lineWidth = c.role === "open" ? 2.2 : 1.4;
      g.setLineDash(c.role === "engrave" ? [4, 3] : []);
      g.stroke();
    }
    g.setLineDash([]);

    // cotes hors tout
    if (dims && width > 0) {
      const corners = [tx(b.minX, b.minY), tx(b.maxX, b.minY), tx(b.maxX, b.maxY), tx(b.minX, b.maxY)];
      const xs = corners.map((p) => p[0]), ys = corners.map((p) => p[1]);
      const L = Math.min(...xs), R = Math.max(...xs), T = Math.min(...ys), B = Math.max(...ys);
      const wTxt = `${(rot % 180 === 0 ? width : height).toLocaleString("fr-FR", { maximumFractionDigits: 2 })} mm`;
      const hTxt = `${(rot % 180 === 0 ? height : width).toLocaleString("fr-FR", { maximumFractionDigits: 2 })} mm`;
      g.strokeStyle = "#F47C32";
      g.fillStyle = "#F47C32";
      g.lineWidth = 1;
      g.font = "600 12px 'Space Grotesk Variable', sans-serif";
      const arrow = (x1: number, y1: number, x2: number, y2: number) => {
        g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
        for (const [px, py, qx, qy] of [[x1, y1, x2, y2], [x2, y2, x1, y1]]) {
          const ang = Math.atan2(qy - py, qx - px);
          g.beginPath(); g.moveTo(px, py);
          g.lineTo(px + 7 * Math.cos(ang + 0.4), py + 7 * Math.sin(ang + 0.4));
          g.lineTo(px + 7 * Math.cos(ang - 0.4), py + 7 * Math.sin(ang - 0.4));
          g.closePath(); g.fill();
        }
      };
      arrow(L, B + 18, R, B + 18);
      g.fillText(wTxt, (L + R) / 2 - g.measureText(wTxt).width / 2, B + 33);
      arrow(R + 18, T, R + 18, B);
      g.save(); g.translate(R + 33, (T + B) / 2); g.rotate(-Math.PI / 2);
      g.fillText(hTxt, -g.measureText(hTxt).width / 2, 0); g.restore();
    }

    // signalement des erreurs
    for (const is of issues) {
      if (!is.at) continue;
      const [x, y] = tx(is.at.x, is.at.y);
      g.beginPath();
      g.arc(x, y, 9, 0, Math.PI * 2);
      g.fillStyle = is.severity === "error" ? "rgba(224,58,47,0.85)" : "rgba(244,124,50,0.85)";
      g.fill();
      g.fillStyle = "white";
      g.font = "bold 12px sans-serif";
      g.fillText("!", x - 2, y + 4);
    }
  });

  // interactions souris / tactile
  const onWheel = (e: React.WheelEvent) => {
    const r = ref.current!.getBoundingClientRect();
    const mx = e.clientX - r.left, my = e.clientY - r.top;
    const k = Math.exp(-e.deltaY * 0.0015);
    const v = view.current;
    v.ox = mx - (mx - v.ox) * k;
    v.oy = my - (my - v.oy) * k;
    v.scale *= k;
    force((n) => n + 1);
  };
  const zoom = (k: number) => {
    const cv = ref.current!;
    const v = view.current;
    const mx = cv.clientWidth / 2, my = cv.clientHeight / 2;
    v.ox = mx - (mx - v.ox) * k; v.oy = my - (my - v.oy) * k; v.scale *= k;
    force((n) => n + 1);
  };
  const onDown = (e: React.PointerEvent) => {
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY };
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    view.current.ox += e.clientX - drag.current.x;
    view.current.oy += e.clientY - drag.current.y;
    drag.current = { x: e.clientX, y: e.clientY };
    force((n) => n + 1);
  };
  const onTouch = (e: React.TouchEvent) => {
    if (e.touches.length !== 2) return;
    const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    if (drag.current?.pinch) zoom(d / drag.current.pinch);
    drag.current = { x: 0, y: 0, pinch: d };
  };

  const tool = "grid h-9 w-9 place-items-center rounded-lg bg-white/90 shadow-sm ring-1 ring-black/10 hover:text-orange";
  return (
    <div ref={wrap} className="relative h-full min-h-[320px] w-full overflow-hidden rounded-2xl border border-black/10 bg-cream">
      <canvas
        ref={ref}
        className="h-full w-full cursor-grab touch-none active:cursor-grabbing"
        onWheel={onWheel}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={() => (drag.current = null)}
        onTouchMove={onTouch}
        onTouchEnd={() => (drag.current = null)}
      />
      <div className="absolute right-3 top-3 flex flex-col gap-1.5">
        <button className={tool} onClick={() => zoom(1.25)} aria-label="Zoom avant"><ZoomIn size={17} /></button>
        <button className={tool} onClick={() => zoom(0.8)} aria-label="Zoom arrière"><ZoomOut size={17} /></button>
        <button className={tool} onClick={() => setRot((r) => (r + 90) % 360)} aria-label="Pivoter de 90°"><RotateCw size={17} /></button>
        <button className={tool} onClick={fit} aria-label="Ajuster"><Maximize size={17} /></button>
        <button className={`${tool} ${grid ? "text-orange" : ""}`} onClick={() => setGrid(!grid)} aria-label="Grille"><Grid3x3 size={17} /></button>
        <button className={`${tool} ${dims ? "text-orange" : ""}`} onClick={() => setDims(!dims)} aria-label="Cotes"><Ruler size={17} /></button>
      </div>
      <div className="absolute bottom-3 right-3 flex flex-wrap gap-3 rounded-lg bg-white/90 px-3 py-1.5 text-[11px] ring-1 ring-black/10">
        <span className="flex items-center gap-1"><i className="inline-block h-0.5 w-4 bg-kaki-dark" />Découpe</span>
        <span className="flex items-center gap-1"><i className="inline-block h-0.5 w-4 border-t-2 border-dashed border-[#2F6FE0]" />Gravure</span>
        <span className="flex items-center gap-1"><i className="inline-block h-0.5 w-4 bg-[#E03A2F]" />Ouvert</span>
        <span className="flex items-center gap-1"><i className="inline-block h-2.5 w-2.5 rounded-full bg-[#E03A2F]" />Erreur</span>
      </div>
    </div>
  );
}
