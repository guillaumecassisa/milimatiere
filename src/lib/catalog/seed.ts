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
  desc: string;
};

const DEFS: Record<MaterialFamily, Def[]> = {
  "bois-massif": [
    { name: "Tilleul", sub: "Feuillus tendres", density: 530, desc: "Bois tendre au grain très fin, idéal pour les détails et la gravure." },
    { name: "Peuplier", sub: "Feuillus tendres", density: 450, desc: "Bois clair et léger, découpe nette et rapide." },
    { name: "Bouleau", sub: "Feuillus", density: 650, desc: "Bois clair homogène, bonne tenue mécanique." },
    { name: "Hêtre", sub: "Feuillus durs", density: 710, desc: "Bois dense et régulier, teinte rosée.", speedFactor: 0.8 },
    { name: "Chêne", sub: "Feuillus durs", density: 750, desc: "Bois noble au veinage marqué.", speedFactor: 0.75, priceFactor: 1.4 },
    { name: "Noyer", sub: "Feuillus durs", density: 650, desc: "Bois sombre et chaleureux, rendu premium.", priceFactor: 1.8 },
    { name: "Frêne", sub: "Feuillus durs", density: 690, desc: "Bois clair et nerveux au veinage prononcé.", speedFactor: 0.8 },
    { name: "Érable", sub: "Feuillus durs", density: 650, desc: "Bois très clair, gravure contrastée.", priceFactor: 1.3 },
    { name: "Pin", sub: "Résineux", density: 520, desc: "Résineux économique ; la résine peut marquer les chants." },
    { name: "Sapin", sub: "Résineux", density: 450, desc: "Résineux léger et économique." },
    { name: "Mélèze", sub: "Résineux", density: 600, desc: "Résineux durable, adapté à l'extérieur." },
    { name: "Acacia", sub: "Feuillus durs", density: 750, desc: "Bois dense et contrasté.", speedFactor: 0.75 },
    { name: "Cerisier", sub: "Feuillus", density: 600, desc: "Bois rougeâtre au grain fin.", priceFactor: 1.6 },
    { name: "Bambou", sub: "Graminées", density: 700, desc: "Panneau de bambou lamellé, rendu naturel." },
  ],
  contreplaque: [
    { name: "Contreplaqué peuplier", sub: "Standard", density: 450, desc: "Le plus courant en découpe laser : léger, économique, chants nets.", active: true, thicknesses: [3, 5, 8, 10] },
    { name: "Contreplaqué bouleau", sub: "Standard", density: 680, desc: "Plis fins et réguliers, excellente stabilité.", active: true, priceFactor: 1.5, thicknesses: [3, 4, 6, 9, 12] },
    { name: "Contreplaqué okoumé", sub: "Standard", density: 450, desc: "Teinte rosée, léger et facile à travailler." },
    { name: "Contreplaqué pin", sub: "Standard", density: 520, desc: "Contreplaqué résineux économique." },
    { name: "Contreplaqué hêtre", sub: "Standard", density: 720, desc: "Contreplaqué dense et robuste.", priceFactor: 1.4 },
    { name: "Contreplaqué marine", sub: "Usage humide", density: 550, desc: "Collage résistant à l'humidité.", priceFactor: 1.8 },
    { name: "Contreplaqué extérieur", sub: "Usage humide", density: 550, desc: "Collage pour usage extérieur abrité.", priceFactor: 1.5 },
    { name: "Contreplaqué plaqué chêne", sub: "Plaqués", density: 600, desc: "Parement chêne véritable.", priceFactor: 2 },
    { name: "Contreplaqué plaqué noyer", sub: "Plaqués", density: 600, desc: "Parement noyer véritable.", priceFactor: 2.4 },
    { name: "Contreplaqué spécial laser", sub: "Spécial laser", density: 480, desc: "Colle compatible laser, découpe régulière sans brûlure excessive.", priceFactor: 1.3 },
  ],
  panneaux: [
    { name: "MDF standard", sub: "MDF", density: 750, desc: "Panneau homogène sans fil, finition peinture idéale.", active: true, thicknesses: [3, 6, 10] },
    { name: "MDF noir", sub: "MDF", density: 750, color: "Noir", desc: "Teinté dans la masse : chants noirs.", priceFactor: 1.8 },
    { name: "MDF teinté", sub: "MDF", density: 750, color: "Couleurs", desc: "Teinté dans la masse, plusieurs coloris.", priceFactor: 2 },
    { name: "MDF plaqué", sub: "MDF", density: 760, desc: "Parement bois véritable sur âme MDF.", priceFactor: 2.2 },
    { name: "MDF mélaminé compatible laser", sub: "MDF", density: 760, desc: "Mélaminé validé pour le laser.", priceFactor: 1.6 },
    { name: "HDF", sub: "Fibres haute densité", density: 900, thicknesses: [2, 3, 4], desc: "Fibre haute densité, fine et rigide." },
    { name: "Panneau de fibres compatible", sub: "Fibres", density: 800, desc: "Panneau de fibres validé laser." },
    { name: "Placage naturel", sub: "Placages", density: 650, thicknesses: [0.6, 1], ops: ["cut", "engrave"], desc: "Feuille de bois véritable pour marqueterie.", priceFactor: 1.5 },
    { name: "Liège aggloméré", sub: "Liège", density: 240, thicknesses: [2, 3, 5, 10], desc: "Léger, isolant et souple." },
  ],
  acier: [
    { name: "Acier S235", sub: "Acier de construction", grade: "S235JR", density: 7850, desc: "Acier de construction courant, soudable.", active: true, thicknesses: [1, 2, 3, 5, 8] },
    { name: "Acier S275", sub: "Acier de construction", grade: "S275JR", density: 7850, desc: "Limite élastique supérieure au S235." },
    { name: "Acier S355", sub: "Acier de construction", grade: "S355J2", density: 7850, desc: "Acier haute résistance.", priceFactor: 1.1 },
    { name: "Acier laminé à chaud", sub: "Laminage", grade: "DD11", density: 7850, desc: "Tôle noire laminée à chaud." },
    { name: "Acier laminé à froid", sub: "Laminage", grade: "DC01", density: 7850, thicknesses: [0.5, 0.8, 1, 1.5, 2, 3], desc: "Tôle lisse laminée à froid." },
    { name: "Acier galvanisé", sub: "Revêtus", grade: "DX51D Z275", density: 7850, thicknesses: [0.8, 1, 1.5, 2, 3], desc: "Protection zinc, les chants restent bruts.", priceFactor: 1.2 },
    { name: "Acier Corten", sub: "Autopatinables", grade: "S355J2WP", density: 7850, desc: "Patine rouille protectrice, prisé en décoration extérieure.", priceFactor: 1.8 },
    { name: "Acier décapé", sub: "Laminage", grade: "DD11 décapé huilé", density: 7850, desc: "Laminé à chaud décapé, surface propre." },
  ],
  inox: [
    { name: "Inox 304", sub: "Austénitiques", grade: "1.4301", density: 7930, finish: "2B", desc: "Inox polyvalent.", active: true, thicknesses: [1, 1.5, 2, 3, 4] },
    { name: "Inox 304L", sub: "Austénitiques", grade: "1.4307", density: 7930, desc: "Bas carbone, meilleure soudabilité." },
    { name: "Inox 316", sub: "Austénitiques", grade: "1.4401", density: 8000, desc: "Résistance accrue à la corrosion.", priceFactor: 1.35 },
    { name: "Inox 316L", sub: "Austénitiques", grade: "1.4404", density: 8000, desc: "Milieux marins et alimentaires.", priceFactor: 1.4 },
    { name: "Inox 430", sub: "Ferritiques", grade: "1.4016", density: 7700, desc: "Inox ferritique magnétique, économique.", priceFactor: 0.8 },
    { name: "Inox brut", sub: "Finitions", density: 7930, finish: "Brut 2B", desc: "Finition laminée standard." },
    { name: "Inox brossé", sub: "Finitions", density: 7930, finish: "Brossé grain 240", desc: "Finition satinée, sens de brossage à préciser.", active: true, priceFactor: 1.2, thicknesses: [1, 1.5, 2, 3] },
    { name: "Inox poli", sub: "Finitions", density: 7930, finish: "Poli", desc: "Finition brillante.", priceFactor: 1.4 },
    { name: "Inox miroir", sub: "Finitions", density: 7930, finish: "Miroir BA", desc: "Selon compatibilité : à valider par l'atelier.", priceFactor: 1.7 },
  ],
  aluminium: [
    { name: "Aluminium 1050", sub: "Série 1000", grade: "1050A H24", density: 2705, desc: "Aluminium pur, très ductile." },
    { name: "Aluminium 3003", sub: "Série 3000", grade: "3003 H14", density: 2730, desc: "Bonne formabilité." },
    { name: "Aluminium 5005", sub: "Série 5000", grade: "5005 H14", density: 2700, desc: "Qualité anodisation." },
    { name: "Aluminium 5052", sub: "Série 5000", grade: "5052 H32", density: 2680, desc: "Bonne résistance à la corrosion." },
    { name: "Aluminium 5083", sub: "Série 5000", grade: "5083 H111", density: 2660, desc: "Haute résistance, milieu marin.", priceFactor: 1.2 },
    { name: "Aluminium 5754", sub: "Série 5000", grade: "5754 H111", density: 2670, desc: "Polyvalent, pliable et soudable.", active: true, thicknesses: [1, 2, 3, 4, 5] },
    { name: "Aluminium 6061", sub: "Série 6000", grade: "6061 T6", density: 2700, desc: "Alliage mécanique traité.", priceFactor: 1.3 },
    { name: "Aluminium 6082", sub: "Série 6000", grade: "6082 T6", density: 2700, desc: "Alliage de structure.", priceFactor: 1.25 },
    { name: "Aluminium anodisé", sub: "Revêtus", density: 2700, finish: "Anodisé", desc: "Gravure blanche contrastée sur anodisation.", tech: ["fiber", "co2"], priceFactor: 1.6 },
    { name: "Aluminium laqué compatible", sub: "Revêtus", density: 2700, finish: "Laqué", desc: "Laquage compatible laser.", priceFactor: 1.5 },
  ],
  "autres-metaux": [
    { name: "Cuivre", sub: "Cuivreux", grade: "Cu-ETP", density: 8960, desc: "Métal réfléchissant : faisabilité contrôlée par l'atelier.", priceFactor: 1.2, speedFactor: 0.6 },
    { name: "Laiton", sub: "Cuivreux", grade: "CuZn37", density: 8500, desc: "Aspect doré, décoration et plaques.", speedFactor: 0.7 },
    { name: "Bronze", sub: "Cuivreux", grade: "CuSn8", density: 8800, desc: "Alliage cuivre-étain.", priceFactor: 1.4, speedFactor: 0.6 },
    { name: "Titane", sub: "Titane", grade: "Grade 2", density: 4510, desc: "Léger et très résistant.", priceFactor: 3.5, speedFactor: 0.9 },
  ],
  plastiques: [
    { name: "PMMA coulé transparent", sub: "PMMA coulé", color: "Transparent", density: 1190, desc: "Chants polis-flamme par le laser, gravure blanche.", active: true, thicknesses: [2, 3, 4, 5, 6, 8, 10] },
    { name: "PMMA extrudé", sub: "PMMA extrudé", color: "Transparent", density: 1190, desc: "Plus économique ; gravure moins contrastée.", priceFactor: 0.8 },
    { name: "Plexiglas transparent", sub: "PMMA coulé", color: "Transparent", density: 1190, desc: "PMMA coulé de marque." , priceFactor: 1.15 },
    { name: "Acrylique blanc", sub: "Acryliques opaques", color: "Blanc", density: 1190, desc: "Blanc opaque.", active: true, thicknesses: [3, 5] },
    { name: "Acrylique noir", sub: "Acryliques opaques", color: "Noir", density: 1190, desc: "Noir brillant.", active: true, thicknesses: [3, 5] },
    { name: "Acrylique opaque", sub: "Acryliques opaques", color: "Couleurs", density: 1190, desc: "Large choix de teintes." },
    { name: "Acrylique translucide", sub: "Acryliques teintés", color: "Couleurs", density: 1190, desc: "Teinté translucide." },
    { name: "Acrylique fluorescent", sub: "Acryliques à effet", color: "Fluo", density: 1190, desc: "Chants lumineux.", priceFactor: 1.3 },
    { name: "Acrylique pastel", sub: "Acryliques opaques", color: "Pastel", density: 1190, desc: "Teintes douces." },
    { name: "Acrylique miroir compatible", sub: "Acryliques à effet", finish: "Miroir", density: 1190, thicknesses: [2, 3], desc: "Miroir acrylique compatible laser.", priceFactor: 1.5 },
    { name: "Acrylique pailleté compatible", sub: "Acryliques à effet", finish: "Pailleté", density: 1190, thicknesses: [3], desc: "Paillettes dans la masse.", priceFactor: 1.6 },
    { name: "Acrylique texturé", sub: "Acryliques à effet", finish: "Texturé", density: 1190, thicknesses: [3], desc: "Surface texturée.", priceFactor: 1.4 },
    { name: "Plastique bicouche spécial gravure", sub: "Bicouches", density: 1100, thicknesses: [0.8, 1.6, 3.2], desc: "Gravure qui révèle la sous-couche : plaques et signalétique.", priceFactor: 1.3 },
    { name: "PET compatible laser", sub: "Polyesters", density: 1380, thicknesses: [0.5, 1, 2], desc: "Feuille transparente fine.", priceFactor: 0.9 },
    { name: "PETG compatible laser", sub: "Polyesters", density: 1270, thicknesses: [1, 2, 3], desc: "Résistant aux chocs.", priceFactor: 1.1 },
    { name: "Polyester compatible laser", sub: "Polyesters", density: 1390, thicknesses: [0.25, 0.5], desc: "Film technique (pochoirs, masques).", priceFactor: 0.8 },
  ],
  autres: [
    { name: "Carton gris", sub: "Cartons", density: 700, thicknesses: [1, 2, 3], desc: "Carton compact pour maquettes et prototypes.", priceFactor: 0.4 },
    { name: "Carton kraft", sub: "Cartons", density: 600, thicknesses: [0.5, 1, 2], desc: "Aspect naturel brun.", priceFactor: 0.4 },
    { name: "Papier", sub: "Papiers", density: 800, thicknesses: [0.2, 0.3], desc: "Papiers de création, faire-part.", priceFactor: 0.6 },
    { name: "Liège en feuille", sub: "Liège", density: 240, thicknesses: [1, 2, 3], desc: "Liège naturel en feuille." },
    { name: "Feutrine compatible", sub: "Textiles", density: 300, thicknesses: [1, 2, 3], desc: "Feutre polyester ou laine validé.", priceFactor: 1.2 },
    { name: "Cuir adapté au laser", sub: "Cuirs", density: 860, thicknesses: [1, 2, 3], desc: "Cuir à tannage végétal uniquement.", priceFactor: 4 },
    { name: "Caoutchouc spécial gravure", sub: "Caoutchoucs", density: 1200, thicknesses: [2.3], desc: "Caoutchouc sans chlore pour tampons.", priceFactor: 3 },
    { name: "Ardoise", sub: "Minéraux", density: 2800, thicknesses: [5], ops: ["engrave"], desc: "Gravure uniquement.", priceFactor: 3 },
    { name: "Verre", sub: "Minéraux", density: 2500, thicknesses: [4], ops: ["engrave"], desc: "Gravure (dépolissage) uniquement.", priceFactor: 2 },
    { name: "Céramique", sub: "Minéraux", density: 2400, thicknesses: [6], ops: ["engrave"], desc: "Marquage uniquement.", priceFactor: 3 },
    { name: "Pierre compatible marquage", sub: "Minéraux", density: 2600, thicknesses: [10], ops: ["engrave"], desc: "Marquage uniquement.", priceFactor: 4 },
  ],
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
        thicknesses,
      });
    });
  }
  return out;
}

export const SEED_MACHINES: Machine[] = [
  {
    id: "co2-demo", name: "Laser CO2 (démonstration)", technology: "co2", powerW: 150, bedW: 1300, bedH: 900,
    hourlyRate: 45, gasCostH: 0, consumablesH: 3, setupMin: 5,
    maxThickness: { "bois-massif": 10, contreplaque: 15, panneaux: 12, plastiques: 10, autres: 10 },
    available: true, isDemo: true,
  },
  {
    id: "fibre-demo", name: "Laser fibre (démonstration)", technology: "fiber", powerW: 3000, bedW: 3000, bedH: 1500,
    hourlyRate: 85, gasCostH: 12, consumablesH: 5, setupMin: 10,
    maxThickness: { acier: 20, inox: 12, aluminium: 10, "autres-metaux": 3 },
    available: true, isDemo: true,
  },
];

export const SEED_SETTINGS: PricingSettings = {
  version: "demo-2026-12",
  labourRateH: 45,
  setupMinPerLine: 10,
  handlingSecPerPart: 20,
  packagingBase: 3,
  packagingPerKg: 0.4,
  marginPct: 0.35,
  minOrderHT: 25,
  vatRate: 0.2,
  partSpacing: 5,
  sheetMargin: 10,
  deburrPerMeter: 1.5,
  filmPerM2: 4,
  baseLeadDays: 3,
  productionLoadDays: 2,
  qtyTiers: [1, 5, 10, 25, 50, 100, 250, 500, 1000],
  quoteValidityDays: 30,
  isDemo: true,
};
