import { readFileSync } from "node:fs";
import { analyzeFile, materialChecks } from "../src/lib/geometry";
const f = (n: string) => new Uint8Array(readFileSync(`tests/fixtures/${n}`));
let fail = 0;
const near = (label: string, got: number, exp: number, tol = 0.5) => {
  const ok = Math.abs(got - exp) <= tol;
  if (!ok) fail++;
  console.log(`${ok ? "OK " : "KO "} ${label}: ${got.toFixed(2)} (attendu ${exp.toFixed(2)})`);
};
const eq = (label: string, got: unknown, exp: unknown) => {
  const ok = got === exp; if (!ok) fail++;
  console.log(`${ok ? "OK " : "KO "} ${label}: ${got} (attendu ${exp})`);
};
// plaque
let a = analyzeFile(f("plaque.dxf"), "plaque.dxf");
const area = 5000 - 4 * (25 - Math.PI * 25 / 4) - 4 * Math.PI * 9 - (176 + Math.PI * 16);
near("plaque surface nette", a.netArea, area, 1);
near("plaque périmètre ext", a.outerPerimeter, 260 + 10 * Math.PI, 0.2);
near("plaque longueur découpe", a.cutLength, 260 + 10 * Math.PI + 24 * Math.PI + 44 + 8 * Math.PI, 0.5);
eq("plaque amorçages", a.pierces, 6); eq("plaque trous", a.holes, 5); eq("plaque unité", a.appliedUnit, "mm");
near("plaque largeur", a.width, 100, 0.01); eq("plaque fabricable", a.autoQuotable, true);
// pouces
a = analyzeFile(f("pouces.dxf"), "pouces.dxf");
eq("pouces unité suggérée", a.suggestedUnit, "in"); near("pouces largeur", a.width, 101.6, 0.01);
a = analyzeFile(f("pouces.dxf"), "pouces.dxf", "mm"); near("pouces forcé mm", a.width, 4, 0.01);
// défauts
a = analyzeFile(f("defauts.dxf"), "defauts.dxf");
eq("défauts doublons", a.duplicates, 1);
eq("défauts intersections>0", a.intersections > 0, true);
eq("défauts contours ouverts", a.openContours, 2);
eq("défauts non chiffrable", a.autoQuotable, false);
const mc = materialChecks(a, { thickness: 3, minHoleFactor: 0.5, minHoleAbs: 1, bedW: 3000, bedH: 1500 });
eq("défauts trou trop fin", mc.some(i => i.code === "DETAIL_TOO_FINE"), true);
// complexe
a = analyzeFile(f("complexe.dxf"), "complexe.dxf");
eq("complexe cercles via blocs", a.counts.circles, 5); eq("complexe splines", a.counts.splines, 1);
eq("complexe trous", a.holes, 7);
near("complexe surface", a.netArea, 24000 - 5 * Math.PI * 4 - Math.PI * 30 * 15 - (a.contours.find(c=>c.role==="hole" && c.bbox.minX>39 && c.bbox.minY>89)?.area ?? 0), 1);
console.log("issues complexe:", a.issues.map(i => i.code).join(","));
const big = materialChecks(a, { thickness: 2, minHoleFactor: 1, minHoleAbs: 1, bedW: 150, bedH: 100 });
eq("complexe trop grand", big.some(i => i.code === "TOO_LARGE"), true);
console.log(fail ? `\n${fail} ÉCHEC(S)` : "\nTous les tests géométrie passent");
process.exit(fail ? 1 : 0);
