import Link from "next/link";
import { revalidatePath } from "next/cache";
import { adminContext } from "@/lib/admin/guard";
import { db } from "@/lib/data/repo";
import { audit, requireStaff } from "@/lib/auth/server";
import { ORDER_STATUS_LABEL, orderStatusEmail, sendEmail } from "@/lib/email";
import { SITE_URL } from "@/lib/data/mode";

const COLS = ["paiement_confirme", "controle_technique", "matiere", "preparation", "fabrication", "finitions", "controle_qualite", "emballage", "expedition"];
const NEXT: Record<string, string> = Object.fromEntries(COLS.map((c, i) => [c, COLS[i + 1] ?? "livree"]));
const NOTIFY = new Set(["controle_technique", "fabrication", "expedition", "livree"]);

async function advance(fd: FormData) {
  "use server";
  const u = await requireStaff();
  const id = String(fd.get("id")), to = String(fd.get("to"));
  const { data: o } = await db().from("orders").update({ status: to }).eq("id", id).select("number, owner_id").single();
  await audit(u.id, "status", "orders", id, { to });
  if (o && NOTIFY.has(to)) {
    const { data: p } = await db().from("profiles").select("email").eq("id", o.owner_id).single();
    if (p) { const m = orderStatusEmail(o.number, to, `${SITE_URL}/compte/commandes/${id}`); await sendEmail(p.email, m.subject, m.html); }
  }
  revalidatePath("/admin/production");
}

export default async function ProductionAdmin() {
  const ctx = await adminContext();
  if (ctx.mode === "demo") return <div><h1 className="text-3xl font-bold">Production</h1><p className="card mt-5 p-6 text-sm text-black/65">Le tableau Kanban affiche les commandes réelles par étape (attribution machine, regroupement par matière et épaisseur, priorités, contrôle qualité). Aucune commande fictive n&apos;est affichée.</p></div>;
  const { data } = await db().from("orders").select("id, number, status, priority, created_at, quote_id, quotes(quote_lines(quantity, material_id, thickness_id))").in("status", COLS).order("priority", { ascending: false }).order("created_at");
  return (
    <div>
      <h1 className="text-3xl font-bold">Production</h1>
      <div className="mt-5 flex gap-4 overflow-x-auto pb-4">
        {COLS.map((c) => {
          const items = (data ?? []).filter((o) => o.status === c);
          return (
            <div key={c} className="w-72 shrink-0 rounded-2xl bg-white/60 p-3">
              <p className="px-1 pb-2 text-sm font-bold">{ORDER_STATUS_LABEL[c]} <span className="text-black/65">({items.length})</span></p>
              <div className="space-y-2">
                {items.map((o) => {
                  const lines = ((o.quotes as unknown as { quote_lines: { quantity: number; material_id: string; thickness_id: string }[] })?.quote_lines ?? []);
                  return (
                    <form key={o.id} action={advance} className="card p-3 text-sm">
                      <input type="hidden" name="id" value={o.id} /><input type="hidden" name="to" value={NEXT[c]} />
                      <div className="flex justify-between"><Link href={`/compte/commandes/${o.id}`} className="font-semibold text-orange">{o.number}</Link>{o.priority > 0 && <span className="text-xs font-bold text-red-600">PRIORITÉ</span>}</div>
                      <ul className="mt-1 text-xs text-black/65">{lines.map((l, i) => <li key={i}>{l.quantity} × {l.thickness_id}</li>)}</ul>
                      <button className="mt-2 w-full rounded-lg bg-kaki px-2 py-1.5 text-xs font-bold text-cream">→ {ORDER_STATUS_LABEL[NEXT[c]]}</button>
                    </form>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
