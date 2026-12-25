// Administration : relancer une notification en échec, ou envoyer un test synthétique au destinataire configuré.
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/data/repo";
import { route } from "@/lib/fulfillment/http";
import { requireStaffHttp, HttpError } from "@/lib/fulfillment/server";
import { notifyOnce, demandeContent, ticketContent, notificationRecipient } from "@/lib/notify";
import { sendEmail } from "@/lib/email";

export const runtime = "nodejs";
const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("retry"), kind: z.enum(["ticket", "demande"]), id: z.string().uuid() }),
  z.object({ action: z.literal("test") }),
]);

export const POST = route(async (req) => {
  await requireStaffHttp();
  const b = Body.parse(await req.json());
  if (b.action === "test") {
    const to = notificationRecipient();
    if (!to) throw new HttpError(400, "Destinataire non configuré (CONTACT_NOTIFICATION_TO).");
    const r = await sendEmail(to, "[TEST] Notification des formulaires Milimatiere", `<p>Message de test envoyé depuis l'administration le ${new Date().toLocaleString("fr-FR", { timeZone: "Europe/Paris" })}.</p><p>Aucune demande client n'est concernée.</p>`, undefined, { replyTo: "test@example.com" });
    if (!r.sent) throw new HttpError(502, r.reason ?? "Échec de l'envoi.");
    return NextResponse.json({ ok: true }); // l'adresse du destinataire n'est jamais renvoyée
  }
  if (b.kind === "demande") {
    const { data } = await db().from("partner_requests").select("*").eq("id", b.id).single();
    if (!data) throw new HttpError(404, "Demande introuvable.");
    return NextResponse.json({ status: await notifyOnce("demande", b.id, demandeContent(data)) });
  }
  const { data: t } = await db().from("tickets").select("id, subject, category, contact_name, contact_email, ticket_messages(body, attachments)").eq("id", b.id).single();
  if (!t) throw new HttpError(404, "Message introuvable.");
  const first = (t.ticket_messages as { body: string; attachments: string[] | null }[])?.[0];
  const status = await notifyOnce("ticket", b.id, ticketContent({ subject: t.subject, category: t.category, name: t.contact_name ?? "", email: t.contact_email ?? "", body: first?.body ?? "", files: first?.attachments?.length ?? 0 }));
  return NextResponse.json({ status });
});
