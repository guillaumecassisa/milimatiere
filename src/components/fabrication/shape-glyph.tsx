import type { ShapeSpec } from "@/lib/geometry/shapes";

/** Silhouette à l'échelle relative d'une forme simple (illustration, pas un rendu de produit). */
export function ShapeGlyph({ shape: s }: { shape: ShapeSpec }) {
  let w = 0, h = 0, el: React.ReactNode = null;
  const hole = "hole" in s && s.hole ? s.hole : 0;
  if (s.shape === "rond") { w = h = s.diameter; el = <circle cx={w / 2} cy={h / 2} r={w / 2} />; }
  else if (s.shape === "rectangle") { w = s.width; h = s.height; el = <rect width={w} height={h} rx={s.radius ?? 0} />; }
  else if (s.shape === "triangle") { w = s.base; h = s.height; el = <path d={`M${w / 2} 0 ${w} ${h} 0 ${h}Z`} />; }
  else { const a = s.acrossFlats; w = (a * 2) / Math.sqrt(3); h = a; el = <path d={`M${w / 4} 0H${(3 * w) / 4}L${w} ${h / 2} ${(3 * w) / 4} ${h}H${w / 4}L0 ${h / 2}Z`} />; }
  // le trou du moteur de formes est centré
  const holeX = w / 2, holeY = s.shape === "triangle" ? (h * 2) / 3 : h / 2;
  return (
    <svg viewBox={`${-w * 0.05} ${-h * 0.05} ${w * 1.1} ${h * 1.1}`} className="h-3/5 w-3/5" aria-hidden>
      <g fill="#C79A63" stroke="#30392A" strokeWidth={Math.max(w, h) / 120}>{el}</g>
      {hole > 0 && <circle cx={holeX} cy={holeY} r={hole / 2} fill="#EFEDE4" stroke="#30392A" strokeWidth={Math.max(w, h) / 160} />}
    </svg>
  );
}
