// Banque de matières Milimatiere — catalogue potentiel.
// ⚠️ TOUS les paramètres techniques et tarifaires ci-dessous sont des DONNÉES DE DÉMONSTRATION
// (isDemo = true). Ils servent à faire fonctionner le configurateur en environnement de test
// et doivent être remplacés par les valeurs validées de l'atelier depuis le back-office.
// Une matière n'est commandable que si elle est « active » ET validée.

import type { Machine, Material, MaterialFamily, PricingSettings, Technology, ThicknessSpec } from "../pricing/types";

type Fam = {
  family: MaterialFamily;
  label: string;
  tech: Technology[];
  ops: ("cut" | "engrave")[];
  sheet: [number, number];
  thicknesses: number[];
  speed: (t: number) => number; // mm/min
  priceM2: (t: number, density: number) => number; // € HT vente
  pierceS: (t: number) => number;
  grain: boolean;
  film: boolean;
  minHoleFactor: number;
};

const r = (v: number, step = 10) => Math.max(step, Math.round(v / step) * step);

const FAMILIES: Record<MaterialFamily, Fam> = {
  "bois-massif": {
    family: "bois-massif", label: "Bois massifs", tech: ["co2"], ops: ["cut", "engrave"], sheet: [1000, 600],
    thicknesses: [3, 4, 5, 6, 8, 10], speed: (t) => r(4200 / t), priceM2: (t) => 40 + 9 * t, pierceS: (t) => 0.2 + 0.05 * t,
    grain: true, film: false, minHoleFactor: 0.6,
  },
  contreplaque: {
    family: "contreplaque", label: "Contreplaqués", tech: ["co2"], ops: ["cut", "engrave"], sheet: [1200, 800],
    thicknesses: [3, 4, 5, 6, 8, 10, 12, 15], speed: (t) => r(4500 / t), priceM2: (t) => 9 + 2.8 * t, pierceS: (t) => 0.2 + 0.05 * t,
    grain: true, film: false, minHoleFactor: 0.6,
  },
  panneaux: {
    family: "panneaux", label: "Panneaux et dérivés", tech: ["co2"], ops: ["cut", "engrave"], sheet: [1200, 800],
    thicknesses: [2, 3, 4, 5, 6, 8, 10, 12], speed: (t) => r(4000 / t), priceM2: (t) => 6 + 1.4 * t, pierceS: (t) => 0.2 + 0.05 * t,
    grain: false, film: false, minHoleFactor: 0.6,
  },
  acier: {
    family: "acier", label: "Aciers", tech: ["fiber"], ops: ["cut", "engrave"], sheet: [3000, 1500],
    thicknesses: [1, 1.5, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20], speed: (t) => r(25000 / Math.pow(t, 1.3)),
    priceM2: (t, d) => (t / 1000) * d * 1.7, pierceS: (t) => 0.3 + 0.12 * t, grain: false, film: false, minHoleFactor: 1,
  },
  inox: {
    family: "inox", label: "Aciers inoxydables", tech: ["fiber"], ops: ["cut", "engrave"], sheet: [3000, 1500],
    thicknesses: [0.5, 0.8, 1, 1.5, 2, 3, 4, 5, 6, 8, 10, 12], speed: (t) => r(20000 / Math.pow(t, 1.4)),
    priceM2: (t, d) => (t / 1000) * d * 5, pierceS: (t) => 0.3 + 0.15 * t, grain: true, film: true, minHoleFactor: 1,
  },
  aluminium: {
    family: "aluminium", label: "Aluminiums", tech: ["fiber"], ops: ["cut", "engrave"], sheet: [3000, 1500],
    thicknesses: [0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10], speed: (t) => r(18000 / Math.pow(t, 1.4)),
    priceM2: (t, d) => (t / 1000) * d * 5.2, pierceS: (t) => 0.3 + 0.15 * t, grain: true, film: true, minHoleFactor: 1,
  },
  "autres-metaux": {
    family: "autres-metaux", label: "Autres métaux", tech: ["fiber"], ops: ["cut", "engrave"], sheet: [2000, 1000],
    thicknesses: [0.5, 1, 1.5, 2, 3], speed: (t) => r(8000 / Math.pow(t, 1.3)),
    priceM2: (t, d) => (t / 1000) * d * 13, pierceS: (t) => 0.5 + 0.2 * t, grain: false, film: true, minHoleFactor: 1.2,
  },
  plastiques: {
    family: "plastiques", label: "Plastiques", tech: ["co2"], ops: ["cut", "engrave"], sheet: [1200, 800],
    thicknesses: [2, 3, 4, 5, 6, 8, 10], speed: (t) => r(3600 / t), priceM2: (t) => 22 + 8.5 * t, pierceS: (t) => 0.3 + 0.08 * t,
    grain: false, film: true, minHoleFactor: 0.7,
  },
  autres: {
    family: "autres", label: "Autres matériaux", tech: ["co2"], ops: ["cut", "engrave"], sheet: [1000, 600],
    thicknesses: [1, 2, 3, 5], speed: (t) => r(6000 / t), priceM2: (t) => 10 + 3 * t, pierceS: () => 0.1,
    grain: false, film: false, minHoleFactor: 0.5,
  },
};

export const FAMILY_LABELS: Record<MaterialFamily, string> = Object.fromEntries(
  Object.values(FAMILIES).map((f) => [f.family, f.label]),
) as Record<MaterialFamily, string>;

type Def = {
  name: string;
  sub: string;
  density: number;
  grade?: string;
  color?: string;
  finish?: string;
  thicknesses?: number[];
  ops?: ("cut" | "engrave")[];
  tech?: Technology[];
  priceFactor?: number;
  speedFactor?: number;
  active?: boolean; // activée dans l'environnement de démonstration uniquement
  sourcing?: string[]; // sous-traitants ; absent = fabriqué à l'atelier
  desc: string;
};

// Sourcing (déc. 2026) : l'atelier découpe lui-même le tilleul (1 à 4 mm) et les bois massifs classiques ;
// tout le reste est sous-traité, et le catalogue se limite à ce que les sous-traitants identifiés proposent
// (tableau « Sous-traitants découpe laser Milimatière »).
const WOOD = [1, 1.5, 2, 3, 4];
const METAL_SUPPLIERS = ["Provence Découpe", "Jimenez Motor Laser", "GL Oxy Sud-Est", "Laserhub", "John Steel JSBiz", "Xometry"];
const CU_SUPPLIERS = ["Provence Découpe", "Xometry"];
const PMMA_SUPPLIERS = ["Plexi Cindar", "3DEXPERIENCE Make"];

const DEFS: Record<MaterialFamily, Def[]> = {
  "bois-massif": [
    { name: "Tilleul", sub: "Feuillus tendres", density: 530, thicknesses: WOOD, active: true, desc: "Bois tendre au grain très fin, idéal pour les détails et la gravure." },
    { name: "Peuplier", sub: "Feuillus tendres", density: 450, thicknesses: WOOD, active: true, desc: "Bois clair et léger, découpe nette et rapide." },
    { name: "Bouleau", sub: "Feuillus", density: 650, thicknesses: WOOD, active: true, desc: "Bois clair homogène, bonne tenue mécanique." },
    { name: "Hêtre", sub: "Feuillus durs", density: 710, thicknesses: WOOD, active: true, desc: "Bois dense et régulier, teinte rosée.", speedFactor: 0.8 },
    { name: "Chêne", sub: "Feuillus durs", density: 750, thicknesses: WOOD, active: true, desc: "Bois noble au veinage marqué.", speedFactor: 0.75, priceFactor: 1.4 },
    { name: "Noyer", sub: "Feuillus durs", density: 650, thicknesses: WOOD, active: true, desc: "Bois sombre et chaleureux, rendu premium.", priceFactor: 1.8 },
    { name: "Frêne", sub: "Feuillus durs", density: 690, thicknesses: WOOD, active: true, desc: "Bois clair et nerveux au veinage prononcé.", speedFactor: 0.8 },
    { name: "Érable", sub: "Feuillus durs", density: 650, thicknesses: WOOD, active: true, desc: "Bois très clair, gravure contrastée.", priceFactor: 1.3 },
    { name: "Merisier", sub: "Feuillus", density: 600, thicknesses: WOOD, active: true, desc: "Bois rougeâtre au grain fin.", priceFactor: 1.6 },
    { name: "Pin", sub: "Résineux", density: 520, thicknesses: WOOD, active: true, desc: "Résineux économique ; la résine peut marquer les chants." },
  ],
  contreplaque: [],
  panneaux: [],
  acier: [
    { name: "Acier S235", sub: "Acier de construction", grade: "S235JR", density: 7850, desc: "Acier de construction courant, soudable.", active: true, thicknesses: [1, 1.5, 2, 3, 4, 5, 6, 8, 10], sourcing: METAL_SUPPLIERS },
    { name: "Acier S355", sub: "Acier de construction", grade: "S355J2", density: 7850, desc: "Acier haute résistance.", priceFactor: 1.1, thicknesses: [2, 3, 4, 5, 6, 8, 10, 12, 15, 20], sourcing: METAL_SUPPLIERS },
    { name: "Acier laminé à froid", sub: "Laminage", grade: "DC01", density: 7850, thicknesses: [0.5, 0.8, 1, 1.5, 2, 3], desc: "Tôle lisse laminée à froid.", sourcing: METAL_SUPPLIERS },
    { name: "Acier galvanisé", sub: "Revêtus", grade: "DX51D Z275", density: 7850, thicknesses: [0.8, 1, 1.5, 2, 3], desc: "Protection zinc, les chants restent bruts.", priceFactor: 1.2, sourcing: METAL_SUPPLIERS },
  ],
  inox: [
    { name: "Inox 304", sub: "Austénitiques", grade: "1.4301", density: 7930, finish: "2B", desc: "Inox polyvalent.", active: true, thicknesses: [0.5, 0.8, 1, 1.5, 2, 3, 4, 5, 6, 8, 10], sourcing: METAL_SUPPLIERS },
    { name: "Inox 316L", sub: "Austénitiques", grade: "1.4404", density: 8000, desc: "Milieux marins et alimentaires.", priceFactor: 1.4, thicknesses: [1, 1.5, 2, 3, 4, 5, 6, 8], sourcing: METAL_SUPPLIERS },
    { name: "Inox brossé", sub: "Finitions", grade: "1.4301", density: 7930, finish: "Brossé grain 240", desc: "Finition satinée, sens de brossage à préciser.", active: true, priceFactor: 1.2, thicknesses: [0.8, 1, 1.5, 2, 3], sourcing: METAL_SUPPLIERS },
  ],
  aluminium: [
    { name: "Aluminium 1050", sub: "Série 1000", grade: "1050A H24", density: 2705, desc: "Aluminium pur, très ductile.", thicknesses: [0.5, 1, 1.5, 2, 3], sourcing: METAL_SUPPLIERS },
    { name: "Aluminium 5754", sub: "Série 5000", grade: "5754 H111", density: 2670, desc: "Polyvalent, pliable et soudable.", active: true, thicknesses: [1, 1.5, 2, 3, 4, 5, 6, 8], sourcing: METAL_SUPPLIERS },
    { name: "Aluminium 5083", sub: "Série 5000", grade: "5083 H111", density: 2660, desc: "Haute résistance, milieu marin.", priceFactor: 1.2, thicknesses: [3, 4, 5, 6, 8, 10], sourcing: METAL_SUPPLIERS },
    { name: "Aluminium 6082", sub: "Série 6000", grade: "6082 T6", density: 2700, desc: "Alliage de structure.", priceFactor: 1.25, thicknesses: [3, 4, 5, 6, 8, 10], sourcing: METAL_SUPPLIERS },
  ],
  "autres-metaux": [
    { name: "Laiton", sub: "Cuivreux", grade: "CuZn37", density: 8500, desc: "Aspect doré, décoration et plaques.", speedFactor: 0.7, sourcing: CU_SUPPLIERS },
    { name: "Cuivre", sub: "Cuivreux", grade: "Cu-ETP", density: 8960, desc: "Aspect cuivré chaud ; faisabilité vérifiée à la commande.", priceFactor: 1.2, speedFactor: 0.6, sourcing: CU_SUPPLIERS },
  ],
  plastiques: [
    { name: "PMMA coulé transparent", sub: "PMMA coulé", color: "Transparent", density: 1190, desc: "Chants polis-flamme par le laser, gravure blanche.", active: true, thicknesses: [2, 3, 4, 5, 6, 8, 10], sourcing: PMMA_SUPPLIERS },
    { name: "PMMA extrudé transparent", sub: "PMMA extrudé", color: "Transparent", density: 1190, desc: "Plus économique ; gravure moins contrastée.", priceFactor: 0.8, thicknesses: [2, 3, 4, 5, 6, 8], sourcing: PMMA_SUPPLIERS },
    { name: "PMMA blanc opaque", sub: "PMMA coulé", color: "Blanc", density: 1190, desc: "Blanc opaque.", active: true, thicknesses: [3, 5], sourcing: PMMA_SUPPLIERS },
    { name: "PMMA noir", sub: "PMMA coulé", color: "Noir", density: 1190, desc: "Noir brillant.", active: true, thicknesses: [3, 5], sourcing: PMMA_SUPPLIERS },
    { name: "PMMA couleurs", sub: "PMMA coulé", color: "Couleurs", density: 1190, desc: "Teintes opaques et translucides, selon disponibilité.", thicknesses: [3, 5], sourcing: PMMA_SUPPLIERS },
  ],
  autres: [],
};

/** Matières interdites : jamais activables (dégagements chlorés ou toxiques). */
export const FORBIDDEN_PATTERNS = [/\bpvc\b/i, /chlor/i, /vinyl/i, /\bptfe\b/i, /t[ée]flon/i, /fibre de verre/i, /\babs\b/i];
export const isForbiddenMaterial = (name: string) => FORBIDDEN_PATTERNS.some((re) => re.test(name));

const slug = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

const FAM_CODE: Record<MaterialFamily, string> = {
  "bois-massif": "BM", contreplaque: "CP", panneaux: "PN", acier: "AC", inox: "IX", aluminium: "AL", "autres-metaux": "MT", plastiques: "PL", autres: "AU",
};

export function buildSeedCatalog(): Material[] {
  const out: Material[] = [];
  for (const fam of Object.keys(DEFS) as MaterialFamily[]) {
    const F = FAMILIES[fam];
    DEFS[fam].forEach((d, i) => {
      const id = slug(d.name);
      const ths = d.thicknesses ?? F.thicknesses;
      const ops = d.ops ?? F.ops;
      const thicknesses: ThicknessSpec[] = ths.map((t) => {
        const sale = F.priceM2(t, d.density) * (d.priceFactor ?? 1);
        return {
          id: `${id}-${String(t).replace(".", "_")}`,
          thickness: t,
          sheetW: F.sheet[0],
          sheetH: F.sheet[1],
          purchasePriceM2: Math.round(sale * 0.55 * 100) / 100,
          salePriceM2: Math.round(sale * 100) / 100,
          lossCoef: 0.08,
          cutSpeed: r(F.speed(t) * (d.speedFactor ?? 1)),
          pierceTimeS: Math.round(F.pierceS(t) * 100) / 100,
          pierceCost: Math.round((0.01 + 0.004 * t) * 1000) / 1000,
          engraveVectorSpeed: 6000,
          engraveRasterRate: fam === "acier" || fam === "inox" || fam === "autres-metaux" ? 600 : 1500,
          tolerance: t <= 3 ? 0.1 : t <= 8 ? 0.2 : 0.3,
          minHoleFactor: F.minHoleFactor,
          minHoleAbs: 1,
          stockSheets: d.active ? 10 : 0,
          minStockSheets: 3,
          leadDays: 5,
          active: true,
        };
      });
      out.push({
        id,
        sku: `${FAM_CODE[fam]}-${String(i + 1).padStart(3, "0")}`,
        supplierRef: null,
        name: d.name,
        family: fam,
        subfamily: d.sub,
        grade: d.grade ?? null,
        color: d.color ?? null,
        finish: d.finish ?? null,
        density: d.density,
        description: d.desc,
        photoUrl: null,
        datasheetUrl: null,
        technologies: d.tech ?? F.tech,
        operations: ops,
        grainDirection: F.grain,
        protectiveFilm: F.film,
        active: !!d.active,
        isDemo: true,
        sourcing: d.sourcing ? "sous-traitance" : "interne",
        suppliers: d.sourcing ?? [],
        thicknesses,
      });
    });
  }
  return out;
}

// Machine de l'atelier (bois uniquement) et capacités des partenaires de sous-traitance.
// Pour la sous-traitance, « coût horaire » = coût d'achat équivalent : à recaler sur les devis reçus.
export const SEED_MACHINES: Machine[] = [
  {
    id: "co2-atelier", name: "Laser CO2 de l'atelier (démonstration)", technology: "co2", powerW: 150, bedW: 420, bedH: 297, // format A3 : au-delà, sous-traitance donc sur devis
    hourlyRate: 35, gasCostH: 0, consumablesH: 3, setupMin: 1,
    maxThickness: { "bois-massif": 4 },
    available: true, isDemo: true, subcontracted: false,
  },
  {
    id: "st-metal", name: "Sous-traitance métal – laser fibre (démonstration)", technology: "fiber", powerW: 6000, bedW: 3000, bedH: 1500,
    hourlyRate: 60, gasCostH: 12, consumablesH: 5, setupMin: 3,
    maxThickness: { acier: 20, inox: 10, aluminium: 10, "autres-metaux": 3 },
    available: true, isDemo: true, subcontracted: true,
  },
  {
    id: "st-plastique", name: "Sous-traitance plexiglas – laser CO2 (démonstration)", technology: "co2", powerW: 150, bedW: 2000, bedH: 1000,
    hourlyRate: 40, gasCostH: 0, consumablesH: 3, setupMin: 3,
    maxThickness: { plastiques: 10 },
    available: true, isDemo: true, subcontracted: true,
  },
];

export const SEED_SETTINGS: PricingSettings = {
  version: "demo-2026-12-benchmark",
  labourRateH: 45,
  setupMinPerLine: 2,
  handlingSecPerPart: 8,
  packagingBase: 3,
  packagingPerKg: 0.4,
  marginPct: 0.30,
  minOrderHT: 15,
  vatRate: 0.2,
  partSpacing: 5,
  sheetMargin: 10,
  deburrPerMeter: 1.5,
  filmPerM2: 4,
  baseLeadDays: 3,
  productionLoadDays: 2,
  subcontractLeadDays: 5,
  qtyTiers: [1, 5, 10, 25, 50, 100, 250, 500, 1000],
  quoteValidityDays: 30,
  isDemo: true,
};
