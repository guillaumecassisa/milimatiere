// Notifications des formulaires : une seule notification par demande, échec consigné, adresse jamais exposée.
import { runNotify, demandeContent, ticketContent, type NotifyDeps } from "../src/lib/notify.ts";

let fail = 0;
const ok = (name: string, cond: boolean, info?: unknown) => { console.log(`${cond ? "OK " : "KO "} ${name}`); if (!cond) { fail++; if (info !== undefined) console.log(JSON.stringify(info, null, 2)); } };

function row() {
  const r = { notify_status: "en_attente", notify_attempts: 0, notify_error: null as string | null };
  const sent: { to: string; replyTo?: string }[] = [];
  const deps = (send: NotifyDeps["send"], recipient: string | null = "dest@example.test"): NotifyDeps => ({
    claim: async () => { if (!["en_attente", "echec"].includes(r.notify_status)) return null; r.notify_status = "envoi"; return { attempts: r.notify_attempts }; },
    finish: async (p) => { Object.assign(r, p); },
    send: async (to, c) => { sent.push({ to, replyTo: c.replyTo }); return send(to, c); },
    recipient,
  });
  return { r, sent, deps };
}
const c = ticketContent({ subject: "Test", category: "devis", name: "Client Test", email: "client@example.test", body: "Bonjour", files: 0 });

{
  const { r, sent, deps } = row();
  ok("succès : notification envoyée", (await runNotify(deps(async () => ({ sent: true })), c)) === "envoyee" && r.notify_status === "envoyee");
  ok("succès : Reply-To = e-mail du client", sent[0]?.replyTo === "client@example.test");
  ok("doublon : un second appel ne renvoie rien", (await runNotify(deps(async () => ({ sent: true })), c)) === "deja" && sent.length === 1);
}
{
  const { r, sent, deps } = row();
  await Promise.all([runNotify(deps(async () => ({ sent: true })), c), runNotify(deps(async () => ({ sent: true })), c)]);
  ok("appels simultanés : un seul envoi", sent.length === 1 && r.notify_status === "envoyee");
}
{
  const { r, deps } = row();
  ok("échec fournisseur : statut échec + motif", (await runNotify(deps(async () => ({ sent: false, reason: "Refus du fournisseur (403)" })), c)) === "echec" && r.notify_status === "echec" && r.notify_error === "Refus du fournisseur (403)");
  ok("relance après échec : envoyée, tentatives comptées", (await runNotify(deps(async () => ({ sent: true })), c)) === "envoyee" && r.notify_attempts === 2 && r.notify_error === null);
}
{
  const { r, deps } = row();
  await runNotify(deps(async () => { throw new Error("réseau coupé"); }), c);
  ok("exception réseau : demande conservée en échec", r.notify_status === "echec" && /réseau/.test(r.notify_error ?? ""));
}
{
  const { r, sent, deps } = row();
  await runNotify(deps(async () => ({ sent: true }), null), c);
  ok("sans destinataire : échec explicite, aucun envoi", r.notify_status === "echec" && sent.length === 0 && /CONTACT_NOTIFICATION_TO/.test(r.notify_error ?? ""));
}
{
  const d = demandeContent({ number: "FAD-2026-00001", contact_name: "A <b>", email: "x@example.test", project_type: "renfort", message: "<script>alert(1)</script>", files: [] });
  ok("contenu échappé (aucune balise injectée)", !d.html.includes("<script>") && !d.html.includes("A <b>"));
  ok("contenu : ne contient pas l'adresse de notification", !d.html.includes("dest@example.test"));
}
console.log(fail ? `\n${fail} ÉCHEC(S)` : "\nTous les tests de notification passent");
process.exit(fail ? 1 : 0);
