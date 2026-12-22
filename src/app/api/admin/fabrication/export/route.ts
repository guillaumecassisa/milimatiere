// Export CSV des commandes de fabrication (facturation, suivi).
import { db } from "@/lib/data/repo";
import { route } from "@/lib/fulfillment/http";
import { requireStaffHttp } from "@/lib/fulfillment/server";

export const runtime = "nodejs";
const cell = (v: unknown) => { const s = v == null ? "" : String(v); return /[;"\n]/.test(s) || /^[=+\-@]/.test(s) ? `"${s.replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"` : s; };

export const GET = route(async (req) => {
  await requireStaffHttp();
  const u = new URL(req.url);
  let q = db().from("fulfillment_orders").select("number, created_at, status, source, external_ref, seller_ref, parts_ht, shipping_ht, total_ht, vat, total_ttc, carrier, tracking_number, companies(legal_name)").order("created_at", { ascending: false }).limit(5000);
  const from = u.searchParams.get("du"), to = u.searchParams.get("au");
  if (from) q = q.gte("created_at", from);
  if (to) q = q.lte("created_at", `${to}T23:59:59`);
  const { data } = await q;
  const head = ["numero", "date", "partenaire", "statut", "source", "ref_boutique", "ref_vendeur", "pieces_ht", "livraison_ht", "total_ht", "tva", "total_ttc", "transporteur", "suivi"];
  const lines = (data ?? []).map((o) => [o.number, o.created_at?.slice(0, 10), (o.companies as unknown as { legal_name: string } | null)?.legal_name, o.status, o.source, o.external_ref, o.seller_ref, o.parts_ht, o.shipping_ht, o.total_ht, o.vat, o.total_ttc, o.carrier, o.tracking_number].map(cell).join(";"));
  return new Response(`\uFEFF${[head.join(";"), ...lines].join("\n")}`, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="commandes-fabrication.csv"`, "cache-control": "no-store" } });
});
