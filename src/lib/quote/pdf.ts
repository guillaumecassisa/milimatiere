import "server-only";
import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from "pdf-lib";
import { company, eur, kg, num } from "../format";
import type { computeQuote } from "./compute";

type Q = Awaited<ReturnType<typeof computeQuote>>;
type Geo = { role: string; closed: boolean; pts: number[] }[];

const KAKI_D = rgb(0x30 / 255, 0x39 / 255, 0x2a / 255);
const ORANGE = rgb(0xf4 / 255, 0x7c / 255, 0x32 / 255);
const INK = rgb(0x24 / 255, 0x24 / 255, 0x24 / 255);
const MUTED = rgb(0.45, 0.45, 0.42);
const LINE = rgb(0.88, 0.87, 0.83);

const clean = (s: string) => s.replace(/[  ]/g, " ").replace(/[’]/g, "'").replace(/[^\x20-\x7E -ÿ€—–«»…•œŒ×]/g, "");

function previewBox(page: PDFPage, geo: Geo | undefined, x: number, y: number, size: number) {
  page.drawRectangle({ x, y, width: size, height: size, color: rgb(0.98, 0.976, 0.96), borderColor: LINE, borderWidth: 0.5 });
  if (!geo?.length) return;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const c of geo) for (let i = 0; i < c.pts.length; i += 2) {
    minX = Math.min(minX, c.pts[i]); maxX = Math.max(maxX, c.pts[i]);
    minY = Math.min(minY, c.pts[i + 1]); maxY = Math.max(maxY, c.pts[i + 1]);
  }
  const pad = 4, s = (size - 2 * pad) / Math.max(maxX - minX, maxY - minY, 1e-6);
  const ox = x + pad + ((size - 2 * pad) - (maxX - minX) * s) / 2, oy = y + pad + ((size - 2 * pad) - (maxY - minY) * s) / 2;
  for (const c of geo) {
    const color = c.role === "engrave" ? rgb(0.2, 0.35, 0.8) : c.role === "open" ? rgb(0.85, 0.15, 0.15) : KAKI_D;
    const step = Math.max(2, Math.floor(c.pts.length / 2 / 400) * 2);
    const n = c.pts.length;
    for (let i = 0; i + step < n + (c.closed ? step : 0); i += step) {
      const j = (i + step) % n;
      if (!c.closed && i + step >= n) break;
      page.drawLine({
        start: { x: ox + (c.pts[i] - minX) * s, y: oy + (c.pts[i + 1] - minY) * s },
        end: { x: ox + (c.pts[j] - minX) * s, y: oy + (c.pts[j + 1] - minY) * s },
        thickness: 0.5, color,
      });
    }
  }
}

export async function quotePdf(q: Q, meta: { number: string; date: Date; validUntil: Date; customer?: { name?: string; company?: string; email?: string; address?: string } }, geos: Record<string, Geo>) {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Devis ${meta.number} — MILIMATIERE`);
  pdf.setAuthor("MILIMATIERE");
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const W = 595.28, H = 841.89, M = 40;
  let page = pdf.addPage([W, H]);
  const t = (p: PDFPage, s: string, x: number, y: number, size = 9, f: PDFFont = font, color = INK) => p.drawText(clean(s), { x, y, size, font: f, color });
  const right = (p: PDFPage, s: string, xr: number, y: number, size = 9, f: PDFFont = font, color = INK) => t(p, s, xr - f.widthOfTextAtSize(clean(s), size), y, size, f, color);

  // en-tête
  page.drawRectangle({ x: 0, y: H - 92, width: W, height: 92, color: KAKI_D });
  page.drawRectangle({ x: M, y: H - 60, width: 14, height: 14, color: ORANGE });
  t(page, "MILIMATIERE", M + 22, H - 58, 20, bold, rgb(0.98, 0.976, 0.96));
  t(page, "De l'idée à la matière", M + 22, H - 74, 9, font, rgb(0.85, 0.85, 0.8));
  right(page, q.demoPricing ? "DEVIS — DONNÉES DE DÉMONSTRATION" : "DEVIS", W - M, H - 50, 12, bold, ORANGE);
  right(page, `N° ${meta.number}`, W - M, H - 66, 10, bold, rgb(0.98, 0.976, 0.96));

  // émetteur / client
  const c = company();
  let y = H - 120;
  t(page, "Émetteur", M, y, 8, bold, MUTED);
  t(page, "Client", W / 2 + 10, y, 8, bold, MUTED);
  y -= 13;
  const left = [c.legal ?? "MILIMATIERE", c.address ?? "Adresse : à renseigner dans la configuration", c.siret ? `SIRET ${c.siret}` : "SIRET : à renseigner", c.vat ? `TVA ${c.vat}` : "", c.email ?? "", c.phone ?? ""].filter(Boolean);
  const cust = meta.customer ?? {};
  const rightCol = [cust.company, cust.name, cust.address, cust.email].filter(Boolean) as string[];
  if (!rightCol.length) rightCol.push("Client non identifié (devis anonyme)");
  for (let i = 0; i < Math.max(left.length, rightCol.length); i++) {
    if (left[i]) t(page, left[i], M, y, 9);
    if (rightCol[i]) t(page, rightCol[i], W / 2 + 10, y, 9);
    y -= 12;
  }
  y -= 6;
  t(page, `Date d'émission : ${meta.date.toLocaleDateString("fr-FR")}`, M, y, 9);
  t(page, `Valable jusqu'au : ${meta.validUntil.toLocaleDateString("fr-FR")}`, M + 180, y, 9);
  t(page, `Tarifs : ${q.pricingVersion}`, M + 370, y, 8, font, MUTED);
  y -= 22;

  // tableau
  const cols = [M, M + 70, M + 250, M + 330, M + 390, M + 450];
  const header = () => {
    page.drawRectangle({ x: M, y: y - 4, width: W - 2 * M, height: 18, color: rgb(0.94, 0.93, 0.89) });
    ["Aperçu", "Pièce et matière", "Dimensions", "Qté", "P.U. HT", "Total HT"].forEach((h, i) =>
      i >= 3 ? right(page, h, i === 5 ? W - M - 4 : cols[i + 1] - 8, y + 2, 8, bold) : t(page, h, cols[i] + 4, y + 2, 8, bold),
    );
    y -= 22;
  };
  header();
  for (const l of q.lines) {
    if (y < 150) {
      page = pdf.addPage([W, H]);
      y = H - M;
      header();
    }
    const rowH = 64;
    previewBox(page, geos[l.key], M + 4, y - rowH + 6, 56);
    t(page, l.fileName.slice(0, 40), cols[1] + 4, y - 6, 9, bold);
    t(page, l.materialLabel.slice(0, 44), cols[1] + 4, y - 18, 8.5);
    t(page, `Épaisseur ${num(l.thickness, 2)} mm${l.tolerance ? ` — tolérance ±${num(l.tolerance, 2)} mm` : ""}`, cols[1] + 4, y - 29, 8, font, MUTED);
    if (l.price) t(page, `Poids unitaire ${kg(l.price.unitWeightKg)}`, cols[1] + 4, y - 40, 8, font, MUTED);
    t(page, `${num(l.width, 1)} × ${num(l.height, 1)} mm`, cols[2] + 4, y - 6, 8.5);
    right(page, String(l.quantity), cols[4] - 8, y - 6, 9);
    if (l.ok && l.price) {
      right(page, eur(l.price.unitHT), cols[5] - 8, y - 6, 9);
      right(page, eur(l.price.totalHT), W - M - 4, y - 6, 9, bold);
      if (l.price.discount > 0) right(page, `dont remise ${eur(l.price.discount)}`, W - M - 4, y - 18, 7.5, font, MUTED);
    } else {
      right(page, "Devis manuel", W - M - 4, y - 6, 9, bold, ORANGE);
      t(page, (l.manualReason ?? "").slice(0, 70), cols[1] + 4, y - 51, 7.5, font, ORANGE);
    }
    y -= rowH;
    page.drawLine({ start: { x: M, y: y + 4 }, end: { x: W - M, y: y + 4 }, thickness: 0.5, color: LINE });
  }

  // totaux
  if (y < 230) {
    page = pdf.addPage([W, H]);
    y = H - M;
  }
  y -= 8;
  const tot = q.totals;
  const rows: [string, string, boolean?][] = [
    ["Total des pièces HT", eur(tot.partsHT)],
    ...(tot.minimumSurcharge > 0 ? ([["Complément minimum de facturation", eur(tot.minimumSurcharge)]] as [string, string][]) : []),
    [`Transport et emballage${q.chosenShipping ? ` (${q.chosenShipping.label})` : ""}`, q.chosenShipping ? (q.chosenShipping.priceHT == null ? "Sur devis" : eur(tot.shippingHT)) : "Non choisi"],
    ["Total HT", eur(tot.totalHT), true],
    [`TVA (${num(q.vatRate * 100, 1)} %)`, eur(tot.vat)],
    ["Total TTC", eur(tot.totalTTC), true],
  ];
  for (const [k, v, strong] of rows) {
    t(page, k.slice(0, 70), W - M - 300, y, 9.5, strong ? bold : font);
    right(page, v, W - M - 4, y, strong ? 11 : 9.5, strong ? bold : font, strong ? KAKI_D : INK);
    y -= strong ? 17 : 14;
  }
  y -= 6;
  if (q.parcel) t(page, `Colis estimé : ${q.parcel.lengthMm} × ${q.parcel.widthMm} × ${q.parcel.heightMm} mm — ${kg(q.parcel.totalKg)}`, M, y, 8.5, font, MUTED);
  y -= 12;
  if (q.leadDays) t(page, `Délai de fabrication estimatif : ${q.leadDays} jours ouvrés après validation du paiement (indicatif, non garanti).`, M, y, 8.5);
  y -= 22;

  t(page, "Conditions commerciales", M, y, 9, bold);
  y -= 12;
  const cond = [
    "Prix en euros. Fabrication lancée après réception du paiement et contrôle technique des fichiers.",
    "Les pièces sont fabriquées conformément aux fichiers fournis par le client, qui en garantit l'exactitude.",
    "Conditions générales de vente applicables : disponibles sur le site (version publiée en vigueur).",
    q.manual ? "Une ou plusieurs lignes nécessitent un chiffrage manuel : ce devis n'est pas payable en ligne en l'état." : "",
    q.demoPricing ? "ATTENTION : ce document est généré avec des paramètres tarifaires de démonstration. Il n'a aucune valeur contractuelle." : "",
  ].filter(Boolean);
  for (const line of cond) {
    t(page, line, M, y, 8, font, line.startsWith("ATTENTION") ? ORANGE : MUTED);
    y -= 11;
  }
  pdf.getPages().forEach((p, i, all) => {
    t(p, `MILIMATIERE — Devis ${meta.number} — page ${i + 1}/${all.length}`, M, 20, 7.5, font, MUTED);
  });
  return pdf.save();
}
