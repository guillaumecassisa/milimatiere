import Link from "next/link";
import { espaceContext, partnerOrders } from "@/lib/fulfillment/queries";
import { StatusBadge, fmtDate, SOURCE_LABEL } from "@/components/fabrication/ui";
import { ORDER_STATUSES, STATUS_LABELS } from "@/lib/fulfillment/types";
import { eur } from "@/lib/format";

export default async function Page({ searchParams }: { searchParams: Promise<{ statut?: string }> }) {
  const { statut } = await searchParams;
  const ctx = (await espaceContext())!;
  const valid = statut && (ORDER_STATUSES as readonly string[]).includes(statut) ? statut : undefined;
  const orders = await partnerOrders(ctx.companyId!, valid);
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4"><h1 className="text-3xl font-bold sm:text-4xl">Commandes</h1><Link href="/espace-pro/commandes/nouvelle" className="btn btn-orange btn-sm">Nouvelle commande</Link></div>
      <nav aria-label="Filtrer par statut" className="mt-6 flex gap-2 overflow-x-auto pb-2 text-sm">
        <Link href="/espace-pro/commandes" className={`whitespace-nowrap rounded-full px-3 py-1.5 ${!valid ? "bg-anthracite text-cream" : "bg-white"}`}>Toutes</Link>
        {ORDER_STATUSES.map((s) => <Link key={s} href={`/espace-pro/commandes?statut=${s}`} className={`whitespace-nowrap rounded-full px-3 py-1.5 ${valid === s ? "bg-anthracite text-cream" : "bg-white"}`}>{STATUS_LABELS[s]}</Link>)}
      </nav>
      {!orders.length ? <p className="mt-6 rounded-2xl border border-dashed border-black/15 p-8 text-center text-black/65">Aucune commande{valid ? " avec ce statut" : ""}.</p> : <>
        {/* mobile : cartes */}
        <ul className="mt-4 space-y-3 md:hidden">{orders.map((o) => <li key={o.id}><Link href={`/espace-pro/commandes/${o.id}`} className="card block p-4"><div className="flex items-center justify-between gap-2"><span className="font-semibold">{o.external_ref ?? o.seller_ref ?? o.number}</span><StatusBadge status={o.status} /></div><p className="mt-1 text-sm text-black/65">{o.recipient?.name} · {o.items?.reduce((s, i) => s + i.quantity, 0) ?? 0} pièce(s) · {fmtDate(o.created_at)}</p></Link></li>)}</ul>
        {/* ordinateur : tableau */}
        <div className="mt-4 hidden overflow-x-auto rounded-2xl border border-black/10 bg-white md:block">
          <table className="w-full text-sm"><thead className="bg-sand/60 text-left"><tr><th className="p-3">Commande</th><th className="p-3">Destinataire</th><th className="p-3">Articles</th><th className="p-3">Source</th><th className="p-3">Date</th><th className="p-3 text-right">Montant HT</th><th className="p-3">Statut</th></tr></thead>
            <tbody>{orders.map((o) => <tr key={o.id} className="border-t border-black/5 hover:bg-sand/30"><td className="p-3"><Link href={`/espace-pro/commandes/${o.id}`} className="font-semibold hover:text-orange">{o.external_ref ?? o.seller_ref ?? o.number}</Link><span className="block text-xs text-black/65">{o.number}</span></td><td className="p-3">{o.recipient?.name}<span className="block text-xs text-black/65">{o.recipient?.city}</span></td><td className="p-3">{o.items?.map((i) => `${i.quantity} × ${i.sku}`).join(", ")}</td><td className="p-3">{SOURCE_LABEL[o.source]}</td><td className="p-3 tabular">{fmtDate(o.created_at)}</td><td className="tabular p-3 text-right">{o.total_ht != null ? eur(Number(o.total_ht)) : "—"}</td><td className="p-3"><StatusBadge status={o.status} /></td></tr>)}</tbody>
          </table>
        </div>
      </>}
    </div>
  );
}
