import Link from "next/link";
import { currentUser } from "@/lib/auth/server";
import { db } from "@/lib/data/repo";
import { eur } from "@/lib/format";
import { ORDER_STATUS_LABEL } from "@/lib/email";

export default async function CommandesPage() {
  const user = await currentUser();
  if (!user) return null;
  const { data } = await db().from("orders").select("id, number, status, total_ttc, created_at, tracking_number").eq("owner_id", user.id).order("created_at", { ascending: false });
  return (
    <div>
      <h1 className="text-4xl font-bold">Mes commandes</h1>
      <div className="card mt-6 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-sand text-left"><tr><th className="p-3">N°</th><th className="p-3">Date</th><th className="p-3">Statut</th><th className="p-3 text-right">Total TTC</th></tr></thead>
          <tbody>{(data ?? []).map((o) => (
            <tr key={o.id} className="border-t border-black/5"><td className="p-3"><Link href={`/compte/commandes/${o.id}`} className="font-semibold text-orange">{o.number}</Link></td><td className="p-3">{new Date(o.created_at).toLocaleDateString("fr-FR")}</td><td className="p-3">{ORDER_STATUS_LABEL[o.status]}</td><td className="p-3 text-right">{eur(+o.total_ttc)}</td></tr>
          ))}</tbody>
        </table>
        {!data?.length && <p className="p-6 text-sm text-black/65">Aucune commande pour le moment.</p>}
      </div>
    </div>
  );
}
