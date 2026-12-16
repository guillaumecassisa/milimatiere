"use client";

export type ShapeSpec =
  | { shape: "rond"; diameter: number; hole?: number }
  | { shape: "rectangle"; width: number; height: number; radius?: number; hole?: number }
  | { shape: "triangle"; base: number; height: number; hole?: number }
  | { shape: "hexagone"; acrossFlats: number; hole?: number };

export const DEFAULT_SHAPES: Record<ShapeSpec["shape"], ShapeSpec> = {
  rond: { shape: "rond", diameter: 100 },
  rectangle: { shape: "rectangle", width: 200, height: 100, radius: 0 },
  triangle: { shape: "triangle", base: 150, height: 130 },
  hexagone: { shape: "hexagone", acrossFlats: 100 },
};

const ICON: Record<ShapeSpec["shape"], React.ReactNode> = {
  rond: <circle cx="12" cy="12" r="8" />,
  rectangle: <rect x="3" y="6" width="18" height="12" rx="1" />,
  triangle: <path d="M12 4 21 20H3Z" />,
  hexagone: <path d="M7 4h10l5 8-5 8H7l-5-8Z" />,
};

const LABEL: Record<ShapeSpec["shape"], string> = { rond: "Rond", rectangle: "Rectangle", triangle: "Triangle", hexagone: "Hexagone" };

type Field = { key: string; label: string; optional?: boolean };
const FIELDS: Record<ShapeSpec["shape"], Field[]> = {
  rond: [{ key: "diameter", label: "Diamètre" }],
  rectangle: [{ key: "width", label: "Largeur" }, { key: "height", label: "Hauteur" }, { key: "radius", label: "Rayon des angles", optional: true }],
  triangle: [{ key: "base", label: "Base" }, { key: "height", label: "Hauteur" }],
  hexagone: [{ key: "acrossFlats", label: "Largeur entre plats" }],
};

export function ShapePicker({ value, onPick }: { value: ShapeSpec["shape"]; onPick: (s: ShapeSpec["shape"]) => void }) {
  return (
    <div className="grid grid-cols-4 gap-2">
      {(Object.keys(LABEL) as ShapeSpec["shape"][]).map((k) => (
        <button key={k} type="button" onClick={() => onPick(k)} className={`flex flex-col items-center gap-1.5 rounded-xl border-2 px-2 py-3 text-sm font-semibold transition ${value === k ? "border-orange bg-orange/5 text-orange-dark" : "border-black/10 bg-white hover:border-orange/50"}`}>
          <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">{ICON[k]}</svg>
          {LABEL[k]}
        </button>
      ))}
    </div>
  );
}

/** Saisie des dimensions d'une forme (en mm). */
export function ShapeDims({ spec, onChange }: { spec: ShapeSpec; onChange: (s: ShapeSpec) => void }) {
  const rec = spec as unknown as Record<string, number | undefined>;
  const set = (k: string, v: string) => {
    const num = v === "" ? undefined : Math.max(0, Number(v.replace(",", ".")));
    onChange({ ...spec, [k]: num } as ShapeSpec);
  };
  return (
    <div className="grid grid-cols-2 gap-3">
      {[...FIELDS[spec.shape], { key: "hole", label: "Trou central Ø", optional: true }].map((f) => (
        <label key={f.key} className="text-sm">
          <span className="label">{f.label} (mm){f.optional && <span className="font-normal text-black/65"> — facultatif</span>}</span>
          <input type="number" inputMode="decimal" min={0} step="0.1" className="input" value={rec[f.key] ?? ""} placeholder={f.optional ? "0" : ""} onChange={(e) => set(f.key, e.target.value)} />
        </label>
      ))}
    </div>
  );
}

export const shapeIsComplete = (s: ShapeSpec) =>
  FIELDS[s.shape].every((f) => f.optional || ((s as unknown as Record<string, number | undefined>)[f.key] ?? 0) >= 3);
