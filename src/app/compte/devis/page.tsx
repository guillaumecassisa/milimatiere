import { currentUser } from "@/lib/auth/server";
import { db } from "@/lib/data/repo";
import { eur } from "@/lib/format";

export default async function DevisListPage() {
  const user = await currentUser();
  if (!user) return null;
  const { data } = await db().from("quotes").select("id, number, version, status, total_ht, total_ttc, valid_until, created_at").eq("owner_id", user.id).order("created_at", { ascending: false });
  const today = new Date().toISOString().slice(0, 10);
  return (
    <div>
      <h1 className="text-4xl font-bold">Mes devis</h1>
      <div className="card mt-6 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-sand text-left"><tr><th className="p-3">N°</th><th className="p-3">Version</th><th className="p-3">Validité</th><th className="p-3">Statut</th><th className="p-3 text-right">Total HT</th></tr></thead>
          <tbody>{(data ?? []).map((q) => {
            const expired = q.valid_until && q.valid_until < today && q.status === "emis";
            return <tr key={q.id} className="border-t border-black/5"><td className="p-3 font-semibold">{q.number}</td><td className="p-3">v{q.version}</td><td className="p-3">{q.valid_until ? new Date(q.valid_until).toLocaleDateString("fr-FR") : "—"}</td><td className="p-3">{expired ? <span className="text-orange">Expiré — à recalculer</span> : q.status}</td><td className="p-3 text-right">{eur(+q.total_ht)}</td></tr>;
          })}</tbody>
        </table>
        {!data?.length && <p className="p-6 text-sm text-black/65">Aucun devis enregistré.</p>}
      </div>
    </div>
  );
}
