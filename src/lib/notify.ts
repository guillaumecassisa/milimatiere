import "server-only";
// Notification interne des nouvelles demandes (contact et devis professionnels).
// Destinataire : CONTACT_NOTIFICATION_TO, variable serveur uniquement — jamais renvoyée au navigateur.
import { db } from "./data/repo";
import { sendEmail } from "./email";

export type NotifyKind = "ticket" | "demande";
const TABLE: Record<NotifyKind, string> = { ticket: "tickets", demande: "partner_requests" };
const esc = (v: unknown) => String(v ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export const notificationRecipient = () => process.env.CONTACT_NOTIFICATION_TO || process.env.ADMIN_NOTIFICATION_EMAIL || process.env.FULFILLMENT_TEAM_EMAIL || null;
export const notificationsConfigured = () => !!(notificationRecipient() && process.env.RESEND_API_KEY);
const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");

export type NotifyContent = { subject: string; html: string; replyTo?: string };

/**
 * Envoie la notification d'une demande enregistrée, une seule fois.
 * La ligne est « réservée » (en_attente/echec → envoi) avant l'envoi : deux appels simultanés ne notifient pas deux fois.
 * En cas d'échec, la demande reste enregistrée avec le statut « echec » et le motif, visibles dans l'administration.
 */
export type NotifyDeps = {
  claim: () => Promise<{ attempts: number } | null>;
  finish: (patch: Record<string, unknown>) => Promise<void>;
  send: (to: string, c: NotifyContent) => Promise<{ sent: boolean; reason?: string }>;
  recipient: string | null;
};

/** Logique pure (testable) : réserver, envoyer, consigner le résultat. */
export async function runNotify(d: NotifyDeps, content: NotifyContent): Promise<"envoyee" | "echec" | "deja"> {
  const claimed = await d.claim();
  if (!claimed) return "deja";
  let r: { sent: boolean; reason?: string };
  try {
    r = d.recipient ? await d.send(d.recipient, content) : { sent: false, reason: "Destinataire non configuré (CONTACT_NOTIFICATION_TO absente)." };
  } catch (e) {
    r = { sent: false, reason: e instanceof Error ? e.message : "Échec inconnu." };
  }
  const attempts = claimed.attempts + 1;
  await d.finish(r.sent
    ? { notify_status: "envoyee", notify_error: null, notified_at: new Date().toISOString(), notify_attempts: attempts }
    : { notify_status: "echec", notify_error: r.reason ?? "Échec inconnu.", notify_attempts: attempts });
  return r.sent ? "envoyee" : "echec";
}

export async function notifyOnce(kind: NotifyKind, id: string, content: NotifyContent): Promise<"envoyee" | "echec" | "deja"> {
  const table = TABLE[kind];
  return runNotify({
    claim: async () => {
      const { data } = await db().from(table).update({ notify_status: "envoi" }).eq("id", id).in("notify_status", ["en_attente", "echec"]).select("notify_attempts").maybeSingle();
      return data ? { attempts: (data as { notify_attempts?: number }).notify_attempts ?? 0 } : null;
    },
    finish: async (patch) => { await db().from(table).update(patch).eq("id", id); },
    send: (to, c) => sendEmail(to, c.subject, c.html, undefined, { replyTo: c.replyTo, idempotencyKey: `${kind}-${id}` }),
    recipient: notificationRecipient(),
  }, content);
}

const frame = (title: string, rows: [string, unknown][], adminPath: string, extra = "") => `<div style="font-family:Arial,sans-serif;color:#242424;max-width:640px">
<div style="background:#30392A;padding:16px 22px;color:#FAF9F5;font-size:18px;font-weight:bold">MILIMATIERE — ${esc(title)}</div>
<table style="border-collapse:collapse;margin:18px 0;font-size:14px">${rows.filter(([, v]) => v != null && v !== "").map(([k, v]) => `<tr><td style="padding:4px 14px 4px 0;color:#666;vertical-align:top">${esc(k)}</td><td style="padding:4px 0">${esc(v)}</td></tr>`).join("")}</table>
${extra}<p><a href="${esc(siteUrl())}${adminPath}" style="background:#F47C32;color:#fff;padding:9px 16px;border-radius:18px;text-decoration:none">Ouvrir dans l'administration</a></p>
<p style="color:#888;font-size:12px">Répondre à cet e-mail écrit directement au demandeur.</p></div>`;

export function demandeContent(d: Record<string, unknown>): NotifyContent {
  return {
    subject: `Demande de devis ${d.number} — ${d.company_name || d.shop_name || d.contact_name}`,
    replyTo: String(d.email),
    html: frame(`Demande de devis ${d.number}`, [
      ["Contact", d.contact_name], ["E-mail", d.email], ["Téléphone", d.phone], ["Société", d.company_name], ["Boutique", d.shop_name], ["Plateforme", d.platform],
      ["Projet", d.project_type], ["Procédé", d.process], ["Matière", d.material], ["Épaisseur", d.thickness], ["Dimensions", d.dimensions], ["Quantité", d.quantity],
      ["Volume mensuel", d.monthly_volume], ["Date souhaitée", d.desired_date], ["Livraison", d.delivery_mode], ["Pays", d.ship_country], ["Prototype", d.prototype ? "oui" : null],
      ["Fichiers joints", Array.isArray(d.files) ? d.files.length : 0],
    ], "/admin/messages", d.message ? `<p style="white-space:pre-line;border-left:3px solid #F47C32;padding-left:12px">${esc(d.message)}</p>` : ""),
  };
}

export function ticketContent(t: { subject: string; category: string; name: string; email: string; body: string; reference?: string | null; files: number }): NotifyContent {
  return {
    subject: `[Contact · ${t.category}] ${t.subject}`,
    replyTo: t.email,
    html: frame("Nouveau message de contact", [["Nom", t.name], ["E-mail", t.email], ["Catégorie", t.category], ["Sujet", t.subject], ["Référence", t.reference], ["Pièces jointes", t.files]], "/admin/messages",
      `<p style="white-space:pre-line;border-left:3px solid #F47C32;padding-left:12px">${esc(t.body)}</p>`),
  };
}
