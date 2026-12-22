// Import CSV : aperçu (sans écriture) puis validation. Une commande par référence boutique.
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/data/repo";
import { route } from "@/lib/fulfillment/http";
import { requirePartner, loadCatalog, loadSkuMap, createFulfillmentOrder, HttpError } from "@/lib/fulfillment/server";
import { parseCsv, guessMapping, buildOrdersFromCsv, CSV_FIELDS, type CsvField } from "@/lib/fulfillment/csv";
import { evaluate } from "@/lib/fulfillment/evaluate";

export const runtime = "nodejs";

const Body = z.object({
  csv: z.string().min(1).max(2_000_000),
  file_name: z.string().max(200).optional(),
  mapping: z.record(z.string(), z.number().int().min(0).max(200)).optional(),
  commit: z.boolean().default(false),
});

export const POST = route(async (req) => {
  const ctx = await requirePartner({ active: true });
  const cid = ctx.company.id;
  const d = Body.parse(await req.json());
  const rows = parseCsv(d.csv);
  if (rows.length < 2) throw new HttpError(400, "Le fichier ne contient aucune ligne de commande.");
  if (rows.length > 2001) throw new HttpError(400, "2 000 lignes maximum par import.");
  const mapping = (d.mapping ? Object.fromEntries(Object.entries(d.mapping).filter(([k]) => k in CSV_FIELDS)) : guessMapping(rows[0])) as Partial<Record<CsvField, number>>;
  const refs = rows.slice(1).map((r) => (mapping.external_ref !== undefined ? (r[mapping.external_ref] ?? "").trim() : "")).filter(Boolean);
  const { data: existing } = refs.length ? await db().from("fulfillment_orders").select("external_ref").eq("company_id", cid).in("external_ref", [...new Set(refs)].slice(0, 1000)).neq("status", "annulee") : { data: [] };
  const res = buildOrdersFromCsv(rows, mapping, new Set((existing ?? []).map((e) => e.external_ref as string)));
  const [catalog, skuMap] = await Promise.all([loadCatalog(cid), loadSkuMap(cid)]);
  const preview = res.orders.map((o) => ({ extraction: o, decision: evaluate(o, catalog, skuMap) }));
  if (!d.commit) return NextResponse.json({ headers: rows[0], mapping, rows: res.rows, errors: res.errors, duplicates: res.duplicates, preview: preview.map((p) => ({ ref: p.extraction.external_ref, recipient: p.extraction.recipient.name, items: p.decision.lines.map((l) => `${l.quantity} × ${l.sku}`), status: p.decision.status, anomalies: p.decision.anomalies.map((a) => a.message), parts_ht: p.decision.parts_ht })) });

  const created: string[] = []; const rejected: { ref: string | null; reason: string }[] = [];
  for (const p of preview) {
    if (p.decision.status === "etude_sku") { rejected.push({ ref: p.extraction.external_ref, reason: p.decision.anomalies.map((a) => a.message).join(" ") }); continue; }
    try {
      created.push(await createFulfillmentOrder({ company_id: cid, source: "csv", external_ref: p.extraction.external_ref, status: p.decision.status, status_reason: p.decision.status === "informations_manquantes" ? p.decision.anomalies.map((a) => a.message).join(" ") : null, extraction: p.extraction, decision: p.decision, created_by: ctx.user.id, packing_slip: ctx.partner.packing_slip }));
    } catch (e) { rejected.push({ ref: p.extraction.external_ref, reason: e instanceof Error ? e.message : "erreur" }); }
  }
  const report = { errors: res.errors, duplicates: res.duplicates, rejected };
  await db().from("csv_imports").insert({ company_id: cid, file_name: d.file_name ?? null, rows_total: res.rows, rows_created: created.length, rows_rejected: res.errors.length + rejected.length + res.duplicates.length, report, created_by: ctx.user.id });
  return NextResponse.json({ created: created.length, report });
});
