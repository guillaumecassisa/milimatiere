// Placement automatique (nesting) des rectangles englobants sur plaques.
// Algorithme : étagères (First-Fit Decreasing Height) avec essai des deux orientations
// par pièce. Il donne un placement réel et vérifiable ; un nesting par formes vraies
// (no-fit polygon) pourra le remplacer pour les très grandes séries.

export type NestPart = { key: string; w: number; h: number; qty: number; rotate: boolean };
export type Placement = { key: string; x: number; y: number; w: number; h: number; rotated: boolean };
export type NestSheet = { placements: Placement[]; usedLength: number };
export type NestResult = {
  sheets: NestSheet[];
  sheetW: number;
  sheetH: number;
  /** Surface de plaque consommée (plaques pleines + bande utilisée de la dernière). */
  consumedArea: number;
  partsArea: number;
  utilization: number;
  unplaced: number;
};

export function nest(parts: NestPart[], sheetW: number, sheetH: number, spacing: number, margin: number): NestResult {
  const W = sheetW - 2 * margin, H = sheetH - 2 * margin;
  // la longueur de la plaque est l'axe X (on consomme la plaque en bandes le long de X)
  const items: { key: string; w: number; h: number; rotate: boolean }[] = [];
  for (const p of parts) for (let i = 0; i < p.qty; i++) items.push({ key: p.key, w: p.w, h: p.h, rotate: p.rotate });
  // Colonnes le long de X : on place la petite dimension en X (colonnes étroites)
  // pour consommer le moins de longueur de plaque possible.
  const oriented = items.map((it) => {
    let w = it.w, h = it.h, rotated = false;
    if (it.rotate) {
      const small = Math.min(w, h), large = Math.max(w, h);
      if (large <= H) [w, h] = [small, large];
      else [w, h] = [large, small];
      rotated = w !== it.w;
    }
    return { ...it, w, h, rotated };
  });
  oriented.sort((a, b) => b.w - a.w || b.h - a.h);

  type Shelf = { y: number; h: number; x: number };
  const sheets: { shelves: Shelf[]; placements: Placement[]; usedLength: number }[] = [];
  let unplaced = 0;

  // On remplit les étagères dans le sens Y (hauteur de plaque), chaque étagère avance en X.
  // Pour consommer la plaque en bande, on transpose : étagère = colonne verticale.
  for (const it of oriented) {
    if (it.w > W || it.h > H) {
      unplaced++;
      continue;
    }
    let placed = false;
    for (const s of sheets) {
      for (const col of s.shelves) {
        // colonne : largeur col.h (en X), on empile en Y
        if (it.w <= col.h && col.x + it.h <= H) {
          s.placements.push({ key: it.key, x: margin + col.y, y: margin + col.x, w: it.w, h: it.h, rotated: it.rotated });
          col.x += it.h + spacing;
          placed = true;
          break;
        }
      }
      if (placed) break;
      const nextX = s.shelves.reduce((m, c) => Math.max(m, c.y + c.h + spacing), 0);
      if (nextX + it.w <= W) {
        s.shelves.push({ y: nextX, h: it.w, x: it.h + spacing });
        s.placements.push({ key: it.key, x: margin + nextX, y: margin, w: it.w, h: it.h, rotated: it.rotated });
        s.usedLength = Math.max(s.usedLength, nextX + it.w);
        placed = true;
        break;
      }
    }
    if (!placed) {
      sheets.push({
        shelves: [{ y: 0, h: it.w, x: it.h + spacing }],
        placements: [{ key: it.key, x: margin, y: margin, w: it.w, h: it.h, rotated: it.rotated }],
        usedLength: it.w,
      });
    }
  }
  for (const s of sheets) s.usedLength = s.shelves.reduce((m, c) => Math.max(m, c.y + c.h), 0);

  const partsArea = oriented.reduce((s, it) => s + it.w * it.h, 0);
  let consumedArea = 0;
  sheets.forEach((s, i) => {
    const last = i === sheets.length - 1;
    consumedArea += last ? Math.min(sheetW, s.usedLength + 2 * margin + spacing) * sheetH : sheetW * sheetH;
  });
  return {
    sheets: sheets.map((s) => ({ placements: s.placements, usedLength: s.usedLength })),
    sheetW,
    sheetH,
    consumedArea,
    partsArea,
    utilization: consumedArea ? partsArea / consumedArea : 0,
    unplaced,
  };
}
