import { notFound } from "next/navigation";
import { CheckCircle2, Circle } from "lucide-react";
import { currentUser } from "@/lib/auth/server";
import { db } from "@/lib/data/repo";
import { eur } from "@/lib/format";
import { ORDER_STATUS_LABEL } from "@/lib/email";

const FLOW = ["devis_valide", "attente_paiement", "paiement_confirme", "controle_technique", "matiere", "preparation", "fabrication", "finitions", "controle_qualite", "emballage", "expedition", "livree"];

export default async function CommandePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ retour?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const user = await currentUser();
  if (!user) return null;
  const { data: o } = await db().from("orders").select("*, order_events(status, created_at, note)").eq("id", id).maybeSingle();
  if (!o || (o.owner_id !== user.id && user.role === "client")) notFound();
  const events = new Map((o.order_events as { status: string; created_at: string }[]).map((e) => [e.status, e.created_at]));
  const idx = FLOW.indexOf(o.status);
  return (
    <div>
      <p className="eyebrow text-kaki">Commande</p>
      <h1 className="mt-2 text-4xl font-bold">{o.number}</h1>
      {sp.retour === "paiement" && o.status === "attente_paiement" && (
        <p className="mt-4 rounded-xl bg-sand px-4 py-3 text-sm">Nous attendons la confirmation de votre paiement par notre prestataire. Cette page se mettra à jour dès sa réception.</p>
      )}
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_300px]">
        <ol className="card relative p-6">
          {FLOW.map((s, i) => {
            const done = i <= idx;
            return (
              <li key={s} className="flex gap-4 pb-5 last:pb-0">
                <div className="flex flex-col items-center">
                  {done ? <CheckCircle2 className="text-kaki" size={22} /> : <Circle className="text-black/20" size={22} />}
                  {i < FLOW.length - 1 && <span className={`mt-1 w-0.5 flex-1 ${i < idx ? "bg-kaki" : "bg-black/10"}`} />}
                </div>
                <div className={done ? "" : "text-black/40"}>
                  <p className={`font-semibold ${i === idx ? "text-orange" : ""}`}>{ORDER_STATUS_LABEL[s]}</p>
                  {events.get(s) && <p className="text-xs text-black/50">{new Date(events.get(s)!).toLocaleString("fr-FR")}</p>}
                </div>
              </li>
            );
          })}
        </ol>
        <aside className="card h-fit space-y-3 p-6 text-sm">
          <p><span className="text-black/50">Total TTC</span><br /><b className="text-lg">{eur(+o.total_ttc)}</b></p>
          <p><span className="text-black/50">Expédition estimée</span><br /><b>{o.estimated_ship_date ? new Date(o.estimated_ship_date).toLocaleDateString("fr-FR") : "après contrôle technique"}</b></p>
          {o.tracking_number && <p><span className="text-black/50">Suivi {o.carrier}</span><br /><b>{o.tracking_number}</b></p>}
        </aside>
      </div>
    </div>
  );
}
