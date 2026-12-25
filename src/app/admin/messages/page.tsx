export const dynamic = "force-dynamic";
import { adminContext } from "@/lib/admin/guard";
import { db } from "@/lib/data/repo";
import { NeedsDatabase } from "@/components/page-hero";
import { ActionButton } from "@/components/fabrication/client";
import { fmtDate } from "@/components/fabrication/ui";
import { notificationRecipient } from "@/lib/notify";

type Row = { kind: "ticket" | "demande"; id: string; ref: string; who: string; email: string; what: string; created_at: string; notify_status: string; notify_error: string | null; notify_attempts: number; href?: string };
const STATUS: Record<string, [string, string]> = {
  envoyee: ["Notification envoyée", "bg-kaki/15 text-kaki-dark"],
  echec: ["Notification en échec", "bg-orange/15 text-orange-dark"],
  envoi: ["Envoi en cours", "bg-black/5 text-black/70"],
  en_attente: ["Non notifiée", "bg-black/5 text-black/70"],
};

export default async function Page() {
  const ctx = await adminContext();
  if (ctx.mode !== "live") return <NeedsDatabase what="Demandes et messages" />;
  const [d, t] = await Promise.all([
    db().from("partner_requests").select("id, number, contact_name, company_name, email, project_type, quantity, created_at, notify_status, notify_error, notify_attempts").order("created_at", { ascending: false }).limit(100),
    db().from("tickets").select("id, subject, category, contact_name, contact_email, created_at, notify_status, notify_error, notify_attempts").order("created_at", { ascending: false }).limit(100),
  ]);
  const rows: Row[] = [
    ...(d.data ?? []).map((r) => ({ kind: "demande" as const, id: r.id, ref: r.number, who: [r.contact_name, r.company_name].filter(Boolean).join(" · "), email: r.email, what: `Devis professionnel · ${r.project_type}${r.quantity ? ` · ${r.quantity} pièces` : ""}`, created_at: r.created_at, notify_status: r.notify_status, notify_error: r.notify_error, notify_attempts: r.notify_attempts, href: "/admin/fabrication/demandes" })),
    ...(t.data ?? []).map((r) => ({ kind: "ticket" as const, id: r.id, ref: "Contact", who: r.contact_name ?? "—", email: r.contact_email ?? "", what: `${r.category} · ${r.subject}`, created_at: r.created_at, notify_status: r.notify_status, notify_error: r.notify_error, notify_attempts: r.notify_attempts })),
  ].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const failed = rows.filter((r) => r.notify_status === "echec").length;
  const configured = !!notificationRecipient() && !!process.env.RESEND_API_KEY;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Demandes et messages</h1>
          <p className="mt-1 text-sm text-black/65">Chaque demande est enregistrée ici, même si sa notification par e-mail échoue.</p>
        </div>
        <ActionButton url="/api/admin/notifications" body={{ action: "test" }} label="Envoyer un e-mail de test" done="Test envoyé : vérifiez la boîte de réception." />
      </div>
      <p className={`rounded-xl px-4 py-3 text-sm ${configured ? "bg-kaki/10 text-kaki-dark" : "bg-orange/10 text-orange-dark"}`}>
        {configured ? "Notifications actives : destinataire et fournisseur d'envoi configurés." : `Notifications inactives : ${!notificationRecipient() ? "destinataire (CONTACT_NOTIFICATION_TO) " : ""}${!process.env.RESEND_API_KEY ? "clé du fournisseur d'envoi (RESEND_API_KEY) " : ""}à configurer sur Vercel.`}
        {failed > 0 && ` ${failed} notification(s) en échec ci-dessous.`}
      </p>
      {!rows.length ? <p className="rounded-2xl border border-dashed border-black/15 p-8 text-center text-black/65">Aucune demande pour l&apos;instant.</p> : (
        <ul className="space-y-3">
          {rows.map((r) => {
            const [label, cls] = STATUS[r.notify_status] ?? STATUS.en_attente;
            return (
              <li key={`${r.kind}-${r.id}`} className="card p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-bold">{r.ref} · {r.who}</p>
                  <span className="text-xs text-black/65">{fmtDate(r.created_at)}</span>
                </div>
                <p className="mt-1 text-sm text-black/75">{r.what}{r.email && <> · <a href={`mailto:${r.email}`} className="text-orange">{r.email}</a></>}</p>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${cls}`}>{label}{r.notify_attempts > 1 ? ` · ${r.notify_attempts} tentatives` : ""}</span>
                  {r.notify_status === "echec" && <><span className="text-xs text-black/65">{r.notify_error}</span><ActionButton url="/api/admin/notifications" body={{ action: "retry", kind: r.kind, id: r.id }} label="Relancer la notification" className="btn btn-ghost btn-sm" /></>}
                  {r.href && <a href={r.href} className="text-xs font-semibold text-orange">Voir le détail</a>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
