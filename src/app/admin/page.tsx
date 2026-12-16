import { adminContext } from "@/lib/admin/guard";
import { db, getCatalog } from "@/lib/data/repo";
import { eur, num } from "@/lib/format";

async function kpis() {
  const sb = db();
  const since = new Date(Date.now() - 30 * 86400_000).toISOString();
  const [orders, quotes, pros, unpaid] = await Promise.all([
    sb.from("orders").select("status, total_ht, created_at").gte("created_at", since),
    sb.from("quotes").select("status").gte("created_at", since),
    sb.from("companies").select("id", { count: "exact", head: true }).in("status", ["demande_envoyee", "en_validation"]),
    sb.from("documents").select("amount_ttc").eq("kind", "facture").is("paid_at", null),
  ]);
  const o = orders.data ?? [];
  const paid = o.filter((x) => !["attente_paiement", "annulee", "devis_valide"].includes(x.status));
  const ca = paid.reduce((s, x) => s + +x.total_ht, 0);
  const q = quotes.data ?? [];
  return {
    ca, count: paid.length, inProgress: o.filter((x) => ["paiement_confirme", "controle_technique", "matiere", "preparation", "fabrication", "finitions", "controle_qualite", "emballage"].includes(x.status)).length,
    pendingQuotes: q.filter((x) => ["emis", "manuel_en_attente"].includes(x.status)).length, conversion: q.length ? paid.length / q.length : null,
    avg: paid.length ? ca / paid.length : null, pros: pros.count ?? 0, unpaid: (unpaid.data ?? []).reduce((s, x) => s + +x.amount_ttc, 0),
  };
}

export default async function AdminHome() {
  const ctx = await adminContext();
  const { materials } = await getCatalog();
  const low = materials.flatMap((m) => m.thicknesses.filter((t) => m.active && t.stockSheets <= t.minStockSheets).map((t) => `${m.name} ${t.thickness} mm`));
  const k = ctx.mode === "live" ? await kpis() : null;
  const tiles: [string, string][] = [
    ["Chiffre d'affaires (30 j, HT)", k ? eur(k.ca) : "—"], ["Commandes payées", k ? String(k.count) : "—"], ["Commandes en cours", k ? String(k.inProgress) : "—"],
    ["Devis en attente", k ? String(k.pendingQuotes) : "—"], ["Taux de conversion", k?.conversion != null ? `${num(k.conversion * 100)} %` : "—"], ["Panier moyen HT", k?.avg != null ? eur(k.avg) : "—"],
    ["Factures impayées", k ? eur(k.unpaid) : "—"], ["Demandes de compte pro", k ? String(k.pros) : "—"],
  ];
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Tableau de bord</h1>
      {ctx.mode === "demo" && <p className="rounded-xl bg-orange/10 px-4 py-3 text-sm text-orange-dark">Aucune base reliée : les indicateurs commerciaux s&apos;afficheront à partir des vraies commandes. Aucun chiffre n&apos;est inventé.</p>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {tiles.map(([l, v]) => <div key={l} className="card p-5"><p className="text-xs text-black/65">{l}</p><p className="mt-2 font-display text-3xl font-bold">{v}</p></div>)}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card p-5"><h2 className="font-bold">Stocks faibles</h2><ul className="mt-3 space-y-1 text-sm">{low.slice(0, 12).map((x) => <li key={x} className="text-orange-dark">{x}</li>)}{!low.length && <li className="text-black/65">Aucune alerte.</li>}</ul></div>
        <div className="card p-5"><h2 className="font-bold">Catalogue</h2><p className="mt-3 text-sm">{materials.length} références · {materials.filter((m) => m.active).length} actives · {materials.reduce((s, m) => s + m.thicknesses.length, 0)} épaisseurs</p><p className="mt-1 text-xs text-black/65">{materials.filter((m) => m.isDemo).length} références avec paramètres de démonstration à valider.</p></div>
        <div className="card p-5"><h2 className="font-bold">Charge de production</h2><p className="mt-3 text-sm text-black/65">{k ? `${k.inProgress} commande(s) en fabrication ou en attente.` : "—"}</p></div>
      </div>
    </div>
  );
}
