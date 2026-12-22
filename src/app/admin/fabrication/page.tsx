export const dynamic = "force-dynamic";
import Link from "next/link";
import { adminOrders, adminKpis, moduleAvailable } from "@/lib/fulfillment/queries";
import { NeedsDatabase } from "@/components/page-hero";
import { StatusBadge, fmtDate, SOURCE_LABEL } from "@/components/fabrication/ui";
import { KANBAN } from "@/lib/fulfillment/types";
import { eur } from "@/lib/format";
import { FabTabs } from "./tabs";

export default async function Page() {
  if (!moduleAvailable()) return <NeedsDatabase what="Fabrication à la demande" />;
  const [orders, k] = await Promise.all([adminOrders(), adminKpis()]);
  // regroupement des commandes acceptées par référence (même matière, même procédé), traçabilité conservée
  const lots = new Map<string, { name: string; qty: number; orders: string[] }>();
  for (const o of orders.filter((x) => x.status === "acceptee")) for (const i of o.items ?? []) {
    const l = lots.get(i.sku) ?? { name: i.name ?? i.sku, qty: 0, orders: [] };
    l.qty += i.quantity; l.orders.push(o.number); lots.set(i.sku, l);
  }
  return (
    <div>
      <FabTabs active="" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        {([["CA HT expédié (mois)", eur(k.caShippedMonth), "réel"], ["Commandes (mois)", String(k.ordersMonth), "réel"], ["Expédiées (mois)", String(k.shippedMonth), "réel"], ["Partenaires actifs (mois)", String(k.activePartners), "réel"], ["SAV ouverts", String(k.openSav), "réel"], ["E-mails à traiter", String(k.pendingEmails), "réel"]] as const).map(([l, v]) => <div key={l} className="card p-4"><p className="text-xs text-black/65">{l}</p><p className="tabular mt-1 font-display text-2xl font-bold">{v}</p></div>)}
      </div>
      <div className="mt-4 flex flex-wrap gap-3 text-sm"><a href="/api/admin/fabrication/export" className="font-semibold text-orange">Exporter les commandes (CSV)</a><span className="text-black/65">Marges : voir le simulateur (estimations, à confronter aux coûts réels).</span></div>

      {lots.size > 0 && <section className="mt-8"><h2 className="font-bold">Lots compatibles à produire</h2><ul className="mt-2 flex flex-wrap gap-2 text-sm">{[...lots.entries()].map(([sku, l]) => <li key={sku} className="rounded-xl bg-white px-3 py-2"><span className="font-mono">{sku}</span> · {l.qty} pièce{l.qty > 1 ? "s" : ""} · {l.orders.length} commande{l.orders.length > 1 ? "s" : ""}<span className="block text-xs text-black/65">{l.orders.join(", ")}</span></li>)}</ul></section>}

      <section className="mt-8" aria-label="Kanban de production">
        <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-6">
          {KANBAN.map((col) => { const list = orders.filter((o) => col.statuses.includes(o.status)); return (
            <div key={col.key} className="rounded-2xl bg-black/[0.03] p-3">
              <h2 className="flex items-center justify-between px-1 text-sm font-bold">{col.label}<span className="tabular rounded-full bg-white px-2 text-xs">{list.length}</span></h2>
              <ul className="mt-3 space-y-2">{list.map((o) => <li key={o.id}><Link href={`/admin/fabrication/commandes/${o.id}`} className="block rounded-xl bg-white p-3 text-sm shadow-sm hover:ring-2 hover:ring-anthracite/20">
                <span className="font-semibold">{o.number}</span>{col.statuses.length > 1 && <span className="mt-1 block"><StatusBadge status={o.status} wrap /></span>}
                <p className="mt-1 text-xs text-black/65">{o.companies?.trade_name ?? o.companies?.legal_name} · {SOURCE_LABEL[o.source]}</p>
                <p className="mt-1 text-xs">{o.items?.map((i) => `${i.quantity} × ${i.sku}`).join(", ")}</p>
                <p className="mt-1 text-xs text-black/65">{fmtDate(o.created_at)}{o.desired_date ? ` · souhaitée ${fmtDate(o.desired_date)}` : ""}</p>
              </Link></li>)}</ul>
              {!list.length && <p className="px-1 pt-2 text-xs text-black/65">Vide</p>}
            </div>); })}
        </div>
      </section>
    </div>
  );
}
