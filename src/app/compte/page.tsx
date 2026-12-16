import Link from "next/link";
import { currentUser } from "@/lib/auth/server";
import { db } from "@/lib/data/repo";
import { eur } from "@/lib/format";
import { ORDER_STATUS_LABEL } from "@/lib/email";

export default async function ComptePage() {
  const user = await currentUser();
  if (!user) return null;
  const [orders, quotes] = await Promise.all([
    db().from("orders").select("id, number, status, total_ttc, created_at").eq("owner_id", user.id).order("created_at", { ascending: false }).limit(5),
    db().from("quotes").select("id, number, status, total_ht, valid_until").eq("owner_id", user.id).order("created_at", { ascending: false }).limit(5),
  ]);
  return (
    <div className="space-y-8">
      <h1 className="text-4xl font-bold">Bonjour</h1>
      <p className="text-black/60">{user.email}</p>
      <div className="grid gap-5 md:grid-cols-2">
        <div className="card p-6">
          <h2 className="text-lg font-bold">Dernières commandes</h2>
          <ul className="mt-3 divide-y divide-black/5 text-sm">
            {(orders.data ?? []).map((o) => <li key={o.id} className="flex justify-between py-2"><Link className="font-semibold text-orange" href={`/compte/commandes/${o.id}`}>{o.number}</Link><span>{ORDER_STATUS_LABEL[o.status]}</span><span>{eur(+o.total_ttc)}</span></li>)}
            {!orders.data?.length && <li className="py-2 text-black/50">Aucune commande.</li>}
          </ul>
        </div>
        <div className="card p-6">
          <h2 className="text-lg font-bold">Derniers devis</h2>
          <ul className="mt-3 divide-y divide-black/5 text-sm">
            {(quotes.data ?? []).map((q) => <li key={q.id} className="flex justify-between py-2"><span className="font-semibold">{q.number}</span><span>{q.status}</span><span>{eur(+q.total_ht)} HT</span></li>)}
            {!quotes.data?.length && <li className="py-2 text-black/50">Aucun devis.</li>}
          </ul>
        </div>
      </div>
      <Link href="/devis" className="btn btn-orange">Nouveau devis</Link>
    </div>
  );
}
