import { analyzeShape } from "../src/lib/geometry/shapes";
import { readFileSync } from "node:fs";
import { analyzeFile } from "../src/lib/geometry";
import { buildSeedCatalog, SEED_MACHINES, SEED_SETTINGS } from "../src/lib/catalog/seed";
import { quoteLine, orderTotals, estimateParcel } from "../src/lib/pricing/engine";
import { nest } from "../src/lib/pricing/nesting";
let fail = 0;
const ok = (l: string, c: boolean, info = "") => { if (!c) fail++; console.log(`${c ? "OK " : "KO "} ${l} ${info}`); };
const cat = buildSeedCatalog();
console.log("références:", cat.length, "épaisseurs:", cat.reduce((s, m) => s + m.thicknesses.length, 0), "actives:", cat.filter(m => m.active).length);
const a = analyzeFile(new Uint8Array(readFileSync("tests/fixtures/plaque.dxf")), "plaque.dxf");
const steel = cat.find(m => m.id === "acier-s235")!;
const tilleul = cat.find(m => m.id === "tilleul")!;
const t3 = tilleul.thicknesses.find(t => t.thickness === 3)!;
const base = { analysis: a, material: tilleul, thickness: t3, machines: SEED_MACHINES, settings: SEED_SETTINGS, options: { operation: "cut" as const, deburr: false, film: false, grain: "libre" as const } };
const r1 = quoteLine({ ...base, quantity: 1 });
const r100 = quoteLine({ ...base, quantity: 100 });
if (!r1.ok || !r100.ok) { console.log(r1, r100); process.exit(1); }
console.log("1 pièce:", r1.price);
console.log("100 pièces: unitaire", r100.price.unitHT, "tôles", r100.price.sheetsUsed, "utilisation", r100.price.sheetUtilization, "temps", r100.price.cutTimeMin, "min");
ok("dégressif", r100.price.unitHT < r1.price.unitHT);
ok("tilleul → atelier, prix instantané", r1.price.machineId === "co2-atelier" && !r1.price.subcontracted);
const rs = quoteLine({ ...base, material: steel, thickness: steel.thicknesses.find(t => t.thickness === 3)!, quantity: 1 });
ok("acier sous-traité → sur devis", !rs.ok && rs.manual && /sur devis/.test(rs.reason) && !/sous-trait|partenaire/i.test(rs.reason));
const w = (a.netArea / 1e6) * 0.003 * tilleul.density;
ok("poids unitaire", Math.abs(r1.price.unitWeightKg - w) < 0.001, `${r1.price.unitWeightKg} kg`);
ok("paliers", r1.tiers.length >= 9);
const rd = quoteLine({ ...base, quantity: 10, discountPct: 0.1 });
const r10 = quoteLine({ ...base, quantity: 10 });
ok("remise 10 %", rd.ok && r10.ok && Math.abs(rd.price.totalHT - r10.price.totalHT * 0.9) < 0.02);
// matière inactive → devis manuel
const inactive = cat.find(m => !m.active && m.family === "bois-massif")!;
const ri = quoteLine({ ...base, material: inactive, thickness: inactive.thicknesses[0], quantity: 1 });
ok("matière inactive → manuel", !ri.ok);
// fichier défectueux → manuel
const bad = analyzeFile(new Uint8Array(readFileSync("tests/fixtures/defauts.dxf")), "defauts.dxf");
ok("fichier défectueux → manuel", !quoteLine({ ...base, analysis: bad, quantity: 1 }).ok);
// tilleul : fabriqué à l'atelier, sur la machine interne
ok("tilleul 1 à 4 mm", tilleul.thicknesses.map(t => t.thickness).join() === "1,1.5,2,3,4");
const plexi = cat.find(m => m.family === "plastiques" && m.active)!;
ok("plexi → sur devis", !quoteLine({ ...base, material: plexi, thickness: plexi.thicknesses[0], quantity: 10 }).ok);
// catalogue limité
ok("plus de contreplaqué ni MDF ni verre", !cat.some(m => ["contreplaque", "panneaux", "autres"].includes(m.family)));
ok("PMMA chez partenaire", cat.filter(m => m.family === "plastiques").every(m => m.sourcing === "sous-traitance"));
// pièce trop grande pour la machine de l'atelier
const big = analyzeFile(new Uint8Array(readFileSync("tests/fixtures/complexe.dxf")), "c.dxf", "in");
ok("trop grand atelier → manuel", !quoteLine({ ...base, analysis: big, material: tilleul, thickness: tilleul.thicknesses[0], quantity: 1 }).ok);
// nesting
const n = nest([{ key: "a", w: 100, h: 50, qty: 200, rotate: true }], 1200, 800, 5, 10);
ok("nesting 200 pièces", n.unplaced === 0, `${n.sheets.length} plaque(s), utilisation ${(n.utilization * 100).toFixed(1)} %`);
const ord = orderTotals([10], 0, SEED_SETTINGS);
ok("minimum de facturation", ord.partsHT + ord.minimumSurcharge === SEED_SETTINGS.minOrderHT && ord.totalTTC === SEED_SETTINGS.minOrderHT * 1.2, JSON.stringify(ord));
console.log("colis:", estimateParcel([{ w: 100, h: 50, thickness: 3, qty: 100, weightKg: r100.price.totalWeightKg }], SEED_SETTINGS));

// format A3 : prix instantané en dessous, sur devis au-dessus
const inA3 = analyzeShape({ shape: "rectangle", width: 420, height: 297 }) as any;
const overA3 = analyzeShape({ shape: "rectangle", width: 430, height: 297 }) as any;
const rIn = quoteLine({ ...base, analysis: inA3, quantity: 1 });
const rOut = quoteLine({ ...base, analysis: overA3, quantity: 1 });
ok("A3 → prix instantané", rIn.ok);
ok("plus grand que A3 → sur devis", !rOut.ok && /sur devis/.test(rOut.reason));
console.log(fail ? `\n${fail} ÉCHEC(S)` : "\nTous les tests tarifaires passent");
process.exit(fail ? 1 : 0);
