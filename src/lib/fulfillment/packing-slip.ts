// Bon de livraison en marque blanche : jamais de prix, de coût ni de mention du fabricant.
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export type SlipInput = {
  mode: "neutre" | "marque";
  brandName?: string | null;
  returnAddress?: { name?: string; line1?: string; line2?: string; postal_code?: string; city?: string; country?: string } | null;
  orderRef: string; // référence boutique du vendeur, sinon référence interne neutre
  date: string;
  recipient: { name?: string | null; line1?: string | null; line2?: string | null; postal_code?: string | null; city?: string | null; country?: string | null };
  items: { name: string; quantity: number; variant?: string | null; personalization?: Record<string, string> }[];
  message?: string | null;
};

// Helvetica standard (WinAnsi) : on remplace les caractères non encodables pour éviter un échec de génération
const clean = (s: string) => s.replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/…/g, "...").replace(/[^\x20-\x7E\xA0-\xFF\n]/g, "?");

export async function packingSlipPdf(i: SlipInput): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(clean(`Bon de livraison ${i.orderRef}`));
  pdf.setProducer(""); pdf.setCreator(""); // aucune signature du fabricant dans les métadonnées
  const page = pdf.addPage([595, 842]);
  const f = await pdf.embedFont(StandardFonts.Helvetica);
  const b = await pdf.embedFont(StandardFonts.HelveticaBold);
  let y = 790;
  const text = (s: string, x: number, size = 10, font = f) => page.drawText(clean(s), { x, y, size, font, color: rgb(0.1, 0.1, 0.1) });
  const line = () => { page.drawLine({ start: { x: 50, y: y + 4 }, end: { x: 545, y: y + 4 }, thickness: 0.5, color: rgb(0.75, 0.75, 0.75) }); };

  if (i.mode === "marque" && i.brandName) { text(i.brandName, 50, 18, b); y -= 22; }
  text("Bon de livraison", 50, 14, b); y -= 18;
  text(`Commande ${i.orderRef}  ·  ${i.date}`, 50, 10); y -= 30;

  const ra = i.returnAddress;
  const col = (title: string, lines: (string | null | undefined)[], x: number, y0: number) => {
    let yy = y0; page.drawText(clean(title), { x, y: yy, size: 9, font: b, color: rgb(0.35, 0.35, 0.35) }); yy -= 14;
    for (const l of lines.filter(Boolean)) { page.drawText(clean(l as string), { x, y: yy, size: 10, font: f }); yy -= 13; }
    return yy;
  };
  const rc = i.recipient;
  const y1 = col("Livré à", [rc.name, rc.line1, rc.line2, [rc.postal_code, rc.city].filter(Boolean).join(" "), rc.country], 50, y);
  const y2 = ra ? col("Expéditeur", [ra.name ?? i.brandName, ra.line1, ra.line2, [ra.postal_code, ra.city].filter(Boolean).join(" "), ra.country], 320, y) : y;
  y = Math.min(y1, y2) - 20;

  text("Article", 50, 9, b); text("Qté", 500, 9, b); y -= 6; line(); y -= 12;
  for (const it of i.items) {
    text(it.name, 50, 10, b); text(String(it.quantity), 505, 10); y -= 13;
    if (it.variant) { text(it.variant, 62, 9); y -= 12; }
    for (const [k, v] of Object.entries(it.personalization ?? {})) { text(`${k} : ${v}`, 62, 9); y -= 12; }
    y -= 6; line(); y -= 12;
    if (y < 80) break;
  }
  if (i.message) { y -= 10; text(i.message.slice(0, 180), 50, 10); }
  return pdf.save();
}
