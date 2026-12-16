import { revalidatePath } from "next/cache";
import { adminContext } from "@/lib/admin/guard";
import { db } from "@/lib/data/repo";
import { audit, requireStaff } from "@/lib/auth/server";
import { sendEmail } from "@/lib/email";

const STATUS: Record<string, string> = { demande_envoyee: "Demande envoyée", en_validation: "En cours de validation", infos_requises: "Infos complémentaires", valide: "Validé", refuse: "Refusé", suspendu: "Suspendu" };

async function decide(fd: FormData) {
  "use server";
  const u = await requireStaff();
  const id = String(fd.get("id")), status = String(fd.get("status"));
  const patch: Record<string, unknown> = { status, status_note: String(fd.get("note") ?? "") || null };
  if (status === "valide") Object.assign(patch, { validated_at: new Date().toISOString(), validated_by: u.id, discount_pct: Number(fd.get("discount") ?? 0) / 100 });
  await db().from("companies").update(patch).eq("id", id);
  await audit(u.id, "pro_status", "companies", id, patch);
  const { data: app } = await db().from("pro_applications").select("contact_email").eq("company_id", id).limit(1).maybeSingle();
  if (app) await sendEmail(app.contact_email, `Votre compte professionnel Milimatiere : ${STATUS[status]}`, `<p>Statut de votre demande : <b>${STATUS[status]}</b>.</p>${patch.status_note ? `<p>${patch.status_note}</p>` : ""}`);
  revalidatePath("/admin/comptes-pros");
}

export default async function ProsAdmin() {
  const ctx = await adminContext();
  if (ctx.mode === "demo") return <div><h1 className="text-3xl font-bold">Comptes professionnels</h1><p className="card mt-5 p-6 text-sm text-black/60">Les demandes d&apos;ouverture apparaîtront ici avec leurs justificatifs, pour acceptation, refus, demande d&apos;informations ou suspension.</p></div>;
  const { data } = await db().from("companies").select("*, pro_applications(contact_name, contact_email, contact_phone, documents, created_at)").order("created_at", { ascending: false });
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Comptes professionnels</h1>
      {(data ?? []).map((c) => {
        const a = (c.pro_applications as { contact_name: string; contact_email: string; contact_phone: string; documents: string[] }[])[0];
        return (
          <form key={c.id} action={decide} className="card grid gap-3 p-5 text-sm lg:grid-cols-[1fr_auto]">
            <input type="hidden" name="id" value={c.id} />
            <div>
              <p className="font-display text-lg font-bold">{c.legal_name} <span className="ml-2 rounded-full bg-sand px-2 py-0.5 text-xs">{STATUS[c.status]}</span></p>
              <p className="text-black/60">SIRET {c.siret} · TVA {c.vat_number ?? "—"} · {c.sector} · {c.monthly_volume ?? ""}</p>
              {a && <p className="text-black/60">{a.contact_name} — {a.contact_email} — {a.contact_phone} · {a.documents?.length ?? 0} justificatif(s)</p>}
              <input name="note" placeholder="Message au client (facultatif)" className="input mt-2" />
            </div>
            <div className="flex flex-wrap items-end gap-2">
              <label className="text-xs">Remise %<input name="discount" type="number" defaultValue={0} className="input !w-20" /></label>
              {[["valide", "Accepter"], ["infos_requises", "Infos requises"], ["en_validation", "En validation"], ["refuse", "Refuser"], ["suspendu", "Suspendre"]].map(([s, l]) => (
                <button key={s} name="status" value={s} className={`rounded-lg px-3 py-2 text-xs font-bold ${s === "valide" ? "bg-kaki text-cream" : s === "refuse" || s === "suspendu" ? "bg-red-50 text-red-700" : "bg-sand"}`}>{l}</button>
              ))}
            </div>
          </form>
        );
      })}
      {!data?.length && <p className="card p-6 text-sm text-black/50">Aucune demande.</p>}
    </div>
  );
}
