import "server-only";

// E-mails transactionnels via l'API Resend (offre gratuite) si RESEND_API_KEY est défini.
// Expéditeur : EMAIL_FROM (domaine vérifié chez Resend) ; à défaut, l'adresse de test de Resend,
// qui ne livre qu'à l'adresse du titulaire du compte Resend (suffisant pour les notifications internes).
export const DEFAULT_FROM = "Milimatiere <onboarding@resend.dev>";
export async function sendEmail(
  to: string, subject: string, html: string,
  attachments?: { filename: string; content: string }[],
  opts: { replyTo?: string; idempotencyKey?: string } = {},
): Promise<{ sent: boolean; reason?: string }> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { sent: false, reason: "Fournisseur d'envoi non configuré (RESEND_API_KEY absente)." };
  const from = process.env.EMAIL_FROM || DEFAULT_FROM;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", ...(opts.idempotencyKey ? { "Idempotency-Key": opts.idempotencyKey } : {}) },
      body: JSON.stringify({ from, to, subject, html, attachments, ...(opts.replyTo ? { reply_to: opts.replyTo } : {}) }),
      signal: AbortSignal.timeout(10_000),
    });
    if (res.ok) return { sent: true };
    const j = (await res.json().catch(() => ({}))) as { message?: string; name?: string };
    // message du fournisseur, sans jamais y recopier d'adresse
    return { sent: false, reason: `Refus du fournisseur (${res.status}) : ${String(j.message ?? j.name ?? "erreur inconnue").replace(/[\w.+-]+@[\w.-]+/g, "[adresse]").slice(0, 300)}` };
  } catch (e) {
    return { sent: false, reason: `Envoi impossible : ${e instanceof Error ? e.message : "erreur réseau"}`.slice(0, 300) };
  }
}

export const ORDER_STATUS_LABEL: Record<string, string> = {
  devis_valide: "Devis validé",
  attente_paiement: "En attente de paiement",
  paiement_confirme: "Paiement confirmé",
  controle_technique: "Contrôle technique",
  matiere: "Matière disponible ou en approvisionnement",
  preparation: "Préparation de production",
  fabrication: "Découpe ou gravure en cours",
  finitions: "Finitions",
  controle_qualite: "Contrôle qualité",
  emballage: "Emballage",
  expedition: "Expédition",
  livree: "Livraison",
  annulee: "Annulée",
};

export function orderStatusEmail(orderNumber: string, status: string, url: string) {
  const label = ORDER_STATUS_LABEL[status] ?? status;
  return {
    subject: `Commande ${orderNumber} — ${label}`,
    html: `<div style="font-family:Arial,sans-serif;color:#242424"><div style="background:#30392A;padding:18px 24px;color:#FAF9F5;font-size:20px;font-weight:bold">MILIMATIERE</div>
<div style="padding:24px"><p>Votre commande <strong>${orderNumber}</strong> vient de passer à l'étape :</p>
<p style="font-size:18px;color:#F47C32;font-weight:bold">${label}</p>
<p><a href="${url}" style="background:#F47C32;color:white;padding:10px 18px;border-radius:20px;text-decoration:none">Suivre ma commande</a></p></div></div>`,
  };
}
