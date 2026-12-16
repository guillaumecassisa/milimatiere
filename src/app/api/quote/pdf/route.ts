import { NextResponse } from "next/server";
import { z } from "zod";
import { computeQuote, QuoteRequest } from "@/lib/quote/compute";
import { quotePdf } from "@/lib/quote/pdf";
import { currentUser } from "@/lib/auth/server";
import { hasDatabase } from "@/lib/data/mode";
import { db } from "@/lib/data/repo";
import { newId } from "@/lib/security/sign";

export const runtime = "nodejs";

const Body = QuoteRequest.extend({
  geometry: z.record(z.string(), z.array(z.object({ role: z.string(), closed: z.boolean(), pts: z.array(z.number()).max(200_000) }))).optional(),
  customer: z.object({ name: z.string().max(120).optional(), company: z.string().max(120).optional(), email: z.string().max(160).optional(), address: z.string().max(300).optional() }).optional(),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  const user = await currentUser();
  const q = await computeQuote(parsed.data, user?.id ?? null);
  const now = new Date();
  const validUntil = new Date(now.getTime() + q.validityDays * 86400_000);

  let number = `DEMO-${now.getFullYear()}-${newId().slice(0, 6).toUpperCase()}`;
  if (hasDatabase() && !q.demoPricing) {
    // enregistrement du devis (version de tarif conservée)
    const { data, error } = await db()
      .from("quotes")
      .insert({
        owner_id: user?.id ?? null, status: q.manual ? "manuel_en_attente" : "emis", pricing_version: q.pricingVersion,
        customer_snapshot: parsed.data.customer ?? null, shipping: q.chosenShipping, parts_ht: q.totals.partsHT,
        minimum_surcharge: q.totals.minimumSurcharge, shipping_ht: q.totals.shippingHT, total_ht: q.totals.totalHT,
        vat: q.totals.vat, total_ttc: q.totals.totalTTC, vat_rate: q.vatRate, lead_days: q.leadDays,
        valid_until: validUntil.toISOString().slice(0, 10), origin: "reel",
      })
      .select("id, number")
      .single();
    if (error) return NextResponse.json({ error: "Enregistrement du devis impossible." }, { status: 500 });
    number = data.number;
    await db().from("quote_lines").insert(
      q.internalLines.map((l) => ({
        quote_id: data.id, file_id: l.fileId, material_id: l.materialId, thickness_id: l.thicknessId,
        options: parsed.data.lines.find((x) => x.key === l.key)?.options, quantity: l.quantity, width_mm: l.width, height_mm: l.height,
        unit_ht: l.price?.unitHT, total_ht: l.price?.totalHT, unit_weight_kg: l.price?.unitWeightKg, breakdown: l.price ?? null,
        manual: !l.ok, manual_reason: l.manualReason ?? null,
      })),
    );
  }

  const bytes = await quotePdf(q, { number, date: now, validUntil, customer: parsed.data.customer }, parsed.data.geometry ?? {});
  return new NextResponse(Buffer.from(bytes), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="Devis-${number}.pdf"`, "X-Quote-Number": number },
  });
}
