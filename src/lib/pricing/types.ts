// Modèle de données métier (miroir des tables PostgreSQL, voir supabase/migrations).

export type Technology = "co2" | "fiber";
export type Operation = "cut" | "engrave";

export type MaterialFamily =
  | "bois-massif"
  | "contreplaque"
  | "panneaux"
  | "acier"
  | "inox"
  | "aluminium"
  | "autres-metaux"
  | "plastiques"
  | "autres";

export type ThicknessSpec = {
  id: string;
  thickness: number; // mm
  sheetW: number; // mm
  sheetH: number; // mm
  purchasePriceM2: number; // € HT
  salePriceM2: number; // € HT (prix matière vendu au m² consommé)
  lossCoef: number; // ex. 0.08 = 8 % de perte
  cutSpeed: number; // mm/min (vitesse de découpe validée)
  pierceTimeS: number; // s par amorçage
  pierceCost: number; // € par amorçage (usure buse, gaz de perçage)
  engraveVectorSpeed: number; // mm/min
  engraveRasterRate: number; // mm²/min
  tolerance: number; // ± mm
  minHoleFactor: number; // trou mini = facteur × épaisseur
  minHoleAbs: number; // trou mini absolu (mm)
  stockSheets: number;
  minStockSheets: number;
  leadDays: number; // délai d'approvisionnement si rupture
  active: boolean;
};

export type Material = {
  id: string;
  sku: string;
  supplierRef: string | null;
  name: string;
  family: MaterialFamily;
  subfamily: string;
  grade: string | null; // nuance
  color: string | null;
  finish: string | null;
  density: number; // kg/m³
  description: string;
  photoUrl: string | null;
  datasheetUrl: string | null;
  technologies: Technology[];
  operations: Operation[];
  grainDirection: boolean; // fil du bois / sens de brossage pertinent
  protectiveFilm: boolean;
  active: boolean; // activé à la commande
  isDemo: boolean; // paramètres de démonstration, à valider
  sourcing: "interne" | "sous-traitance"; // fabriqué à l'atelier ou chez un partenaire
  suppliers: string[]; // partenaires capables de fournir cette matière
  thicknesses: ThicknessSpec[];
};

export type Machine = {
  id: string;
  name: string;
  technology: Technology;
  powerW: number;
  bedW: number;
  bedH: number;
  hourlyRate: number; // € HT / h
  gasCostH: number;
  consumablesH: number;
  setupMin: number;
  maxThickness: Partial<Record<MaterialFamily, number>>;
  available: boolean;
  isDemo: boolean;
  subcontracted: boolean; // capacité d'un partenaire, pas une machine de l'atelier
};

export type PricingSettings = {
  version: string;
  labourRateH: number;
  setupMinPerLine: number;
  handlingSecPerPart: number;
  packagingBase: number;
  packagingPerKg: number;
  marginPct: number; // ex. 0.35
  minOrderHT: number;
  vatRate: number; // 0.20
  partSpacing: number; // mm entre pièces au nesting
  sheetMargin: number; // mm de bord de plaque
  deburrPerMeter: number; // € par mètre de contour
  filmPerM2: number;
  baseLeadDays: number;
  productionLoadDays: number;
  subcontractLeadDays: number; // délai ajouté quand la pièce est fabriquée par un partenaire
  qtyTiers: number[];
  quoteValidityDays: number;
  isDemo: boolean;
};

export type LineOptions = {
  operation: "cut" | "cut+engrave" | "engrave";
  deburr: boolean;
  film: boolean;
  grain: "libre" | "horizontal" | "vertical";
  /** Taille de gravure demandée pour une image (mm). */
  rasterSize?: { w: number; h: number };
};

export type PriceBreakdown = {
  quantity: number;
  materialCost: number;
  machineCost: number;
  pierceCost: number;
  setupCost: number;
  handlingCost: number;
  finishCost: number;
  costTotal: number;
  margin: number;
  discount: number;
  totalHT: number;
  unitHT: number;
  minimumApplied: boolean;
  cutTimeMin: number; // pour toute la quantité
  sheetsUsed: number;
  sheetUtilization: number; // 0..1
  unitWeightKg: number;
  totalWeightKg: number;
  leadDays: number;
  stockOk: boolean;
  machineId: string;
  subcontracted: boolean;
  pricingVersion: string;
};
