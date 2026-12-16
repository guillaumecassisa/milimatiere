import { notFound } from "next/navigation";
import { adminContext } from "@/lib/admin/guard";
import { db } from "@/lib/data/repo";

// Vues de consultation génériques sur les tables métier (filtrables et exportables).
const SECTIONS: Record<string, { title: string; table: string; cols: string[]; order?: string }> = {
  commandes: { title: "Commandes", table: "orders", cols: ["number", "status", "total_ht", "total_ttc", "carrier", "tracking_number", "created_at"], order: "created_at" },
  devis: { title: "Devis", table: "quotes", cols: ["number", "version", "status", "pricing_version", "total_ht", "valid_until", "created_at"], order: "created_at" },
  clients: { title: "Clients", table: "profiles", cols: ["email", "first_name", "last_name", "role", "created_at"], order: "created_at" },
  stocks: { title: "Mouvements de stock", table: "stock_movements", cols: ["thickness_id", "kind", "sheets", "order_id", "note", "created_at"], order: "created_at" },
  fournisseurs: { title: "Fournisseurs", table: "suppliers", cols: ["name", "lead_days", "notes"] },
  transporteurs: { title: "Grilles transporteurs", table: "carrier_rates", cols: ["carrier", "service", "label", "zone", "max_kg", "max_length_mm", "price_ht", "transit_days", "active"] },
  paiements: { title: "Paiements", table: "payments", cols: ["provider", "method", "amount", "status", "stripe_session_id", "created_at"], order: "created_at" },
  factures: { title: "Documents commerciaux", table: "documents", cols: ["kind", "number", "amount_ht", "amount_ttc", "due_date", "paid_at", "created_at"], order: "created_at" },
  remboursements: { title: "Remboursements", table: "refunds", cols: ["payment_id", "amount", "reason", "stripe_refund_id", "created_at"], order: "created_at" },
  statistiques: { title: "Journal d'administration", table: "admin_audit_log", cols: ["action", "entity", "entity_id", "created_at"], order: "created_at" },
  promotions: { title: "Promotions", table: "promotions", cols: ["code", "pct", "amount", "starts_at", "ends_at", "active"] },
  contenus: { title: "Contenus et pages légales", table: "legal_pages", cols: ["slug", "title", "status", "published_at"] },
  parametres: { title: "Paramètres tarifaires (versions)", table: "pricing_settings", cols: ["version", "active", "created_at"], order: "created_at" },
};

export default async function SectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const s = SECTIONS[section];
  if (!s) notFound();
  const ctx = await adminContext();
  let rows: Record<string, unknown>[] = [];
  if (ctx.mode === "live") {
    let q = db().from(s.table).select(s.cols.join(",")).limit(200);
    if (s.order) q = q.order(s.order, { ascending: false });
    const { data } = await q;
    rows = (data ?? []) as unknown as Record<string, unknown>[];
  }
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">{s.title}</h1>
      {ctx.mode === "demo" && <p className="text-sm text-black/65">Aucune base reliée : aucune donnée fictive n&apos;est affichée.</p>}
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-sand text-left text-xs uppercase tracking-wide text-black/65"><tr>{s.cols.map((c) => <th key={c} className="p-3">{c.replace(/_/g, " ")}</th>)}</tr></thead>
          <tbody>{rows.map((r, i) => <tr key={i} className="border-t border-black/5">{s.cols.map((c) => <td key={c} className="p-3">{r[c] == null ? "—" : String(r[c])}</td>)}</tr>)}</tbody>
        </table>
        {!rows.length && <p className="p-6 text-sm text-black/65">Aucune ligne.</p>}
      </div>
    </div>
  );
}
