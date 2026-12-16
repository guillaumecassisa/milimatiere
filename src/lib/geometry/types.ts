// Types partagés du moteur d'analyse géométrique Milimatiere.
// Toutes les grandeurs internes sont en millimètres une fois l'échelle d'unités appliquée.

export type Pt = { x: number; y: number };

export type Unit = "mm" | "cm" | "m" | "in" | "ft" | "unitless";

export const UNIT_TO_MM: Record<Unit, number> = {
  mm: 1,
  cm: 10,
  m: 1000,
  in: 25.4,
  ft: 304.8,
  unitless: 1,
};

/** Primitive géométrique brute, avant chaînage en contours. */
export type Primitive = {
  kind: "line" | "arc" | "circle" | "polyline" | "spline" | "ellipse" | "curve";
  /** Points discrétisés (le premier et le dernier sont les extrémités). */
  pts: Pt[];
  /** Longueur exacte (ou très précise) du tracé. */
  length: number;
  closed: boolean;
  layer: string;
  /** Opération déduite du calque / de la couleur : découpe ou gravure. */
  op: "cut" | "engrave";
};

export type Contour = {
  id: number;
  pts: Pt[];
  closed: boolean;
  length: number;
  area: number; // aire absolue (0 si ouvert)
  bbox: BBox;
  depth: number; // 0 = contour extérieur, 1 = trou, 2 = îlot dans un trou...
  role: "outer" | "hole" | "island" | "open" | "engrave";
  op: "cut" | "engrave";
  minWidth: number; // plus petite dimension du rectangle englobant
};

export type BBox = { minX: number; minY: number; maxX: number; maxY: number };

export type Issue = {
  code:
    | "OPEN_CONTOUR"
    | "DUPLICATE"
    | "INTERSECTION"
    | "INVALID_GEOMETRY"
    | "DETAIL_TOO_FINE"
    | "TOO_LARGE"
    | "EMPTY"
    | "UNITS_UNCERTAIN"
    | "UNSUPPORTED_ENTITY"
    | "MANUAL_REVIEW";
  severity: "error" | "warning" | "info";
  message: string;
  /** Position pour le signalement visuel dans le visualiseur. */
  at?: Pt;
  contourId?: number;
};

export type EntityCounts = {
  lines: number;
  arcs: number;
  circles: number;
  polylines: number;
  splines: number;
  ellipses: number;
  curves: number;
  ignored: number;
};

export type Analysis = {
  format: "dxf" | "svg" | "raster" | "other";
  fileName: string;
  /** Unités lues dans le fichier. */
  detectedUnit: Unit;
  /** Unités appliquées (confirmées ou corrigées par le client). */
  appliedUnit: Unit;
  unitConfidence: "header" | "heuristic" | "none";
  suggestedUnit?: Unit;
  bbox: BBox;
  width: number;
  height: number;
  netArea: number; // mm², évidements déduits
  outerPerimeter: number; // mm
  cutLength: number; // mm, doublons exclus
  engraveLength: number; // mm, tracés de gravure vectorielle
  engraveArea: number; // mm², zones de gravure (raster ou remplissage)
  contourCount: number;
  closedContours: number;
  openContours: number;
  holes: number;
  pierces: number;
  smallestHole: number | null; // mm (dimension mini du plus petit trou)
  counts: EntityCounts;
  duplicates: number;
  intersections: number;
  contours: Contour[];
  issues: Issue[];
  /** Pour un fichier raster : dimensions en pixels. */
  raster?: { widthPx: number; heightPx: number; dpi: number | null };
  /** Faux si le fichier ne peut pas être chiffré automatiquement (devis manuel). */
  autoQuotable: boolean;
};
