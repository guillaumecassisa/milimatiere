// Parcours complets de réception d'e-mails, avec un stockage en mémoire.
import { processInbound, type Deps, type Partner, type InboundRecord } from "../src/lib/fulfillment/pipeline.ts";
import type { PartnerProduct } from "../src/lib/fulfillment/types.ts";

let fail = 0;
const ok = (name: string, cond: boolean, info?: unknown) => { console.log(`${cond ? "OK " : "KO "} ${name}`); if (!cond) { fail++; if (info !== undefined) console.log(JSON.stringify(info, null, 2)); } };

function makeStore(partnerOverrides: Partial<Partner> = {}) {
  const partner: Partner = { company_id: "c1", status: "actif", inbound_token: "atelierlumiere1", authorized_senders: ["vendeur@lumiere.fr"], member_emails: [], auto_validate: false, auto_max_amount: null, auto_max_qty: null, ...partnerOverrides };
  const catalog: PartnerProduct[] = [{ id: "p1", company_id: "c1", sku: "PLQ-001", name: "Plaque gravée", status: "actif", personalization_fields: [{ key: "prenom", label: "Prénom", required: true }], price_tiers: [{ min: 1, unit_ht: 9 }], personalization_ht: 1.5, preparation_ht: 0, packaging_ht: 1.2 }];
  const inbound = new Map<string, InboundRecord>(); const orders: { id: string; company_id: string; external_ref: string | null; status: string }[] = []; const files: string[] = [];
  let n = 0;
  const deps: Deps = {
    findPartnerByToken: async (t) => (t === partner.inbound_token ? partner : null),
    findPartnersBySender: async (e) => (partner.authorized_senders.includes(e) ? [partner] : []),
    inboundExists: async (m) => [...inbound.values()].some((r) => r.message_id === m),
    hashExists: async (c, h) => [...inbound.values()].some((r) => r.company_id === c && r.content_hash === h && r.status !== "erreur"),
    externalRefExists: async (c, ref) => orders.some((o) => o.company_id === c && o.external_ref === ref && o.status !== "annulee"),
    catalog: async () => catalog, skuMap: async () => ({}),
    storeAttachment: async (_c, name) => { const p = `inbound/c1/${name}`; files.push(p); return p; },
    saveInbound: async (r) => { const id = `in${++n}`; inbound.set(id, r); return id; },
    updateInbound: async (id, patch) => { inbound.set(id, { ...inbound.get(id)!, ...patch }); },
    createOrder: async (o) => { const id = `o${orders.length + 1}`; orders.push({ id, company_id: o.company_id, external_ref: o.external_ref, status: o.status }); return id; },
  };
  return { deps, inbound, orders, files, partner };
}

const body = (ref: string, perso = "Personnalisation : Thomas\n") => `Vous avez fait une vente sur Etsy !\nCommande n° ${ref}\n\nPlaque gravée\nSKU : PLQ-001\nQuantité : 1\n${perso}\nAdresse de livraison\nMarie Durand\n12 rue des Lilas\n13370 Mallemort\nFrance\n`;
const msg = (id: string, text: string, from = "Vendeur <vendeur@lumiere.fr>", to = ["commandes+atelierlumiere1@milimatiere.com"], attachments: { filename: string; content: Uint8Array }[] = []) => ({ messageId: id, from, to, subject: "Fwd: nouvelle vente", text, attachments });

// parcours nominal
{
  const s = makeStore();
  const o = await processInbound(msg("<a1>", body("3001")), s.deps);
  ok("import simple : commande créée « à valider »", o.status === "commande_creee" && s.orders[0]?.status === "a_valider", o);
  ok("import simple : jamais acceptée automatiquement par défaut", s.orders[0].status !== "acceptee");
  const again = await processInbound(msg("<a1>", body("3001")), s.deps);
  ok("doublon : même identifiant de message ignoré", again.status === "doublon" && s.orders.length === 1);
  const fwd = await processInbound(msg("<a2>", body("3001").split("\n").map((l) => `> ${l}`).join("\n")), s.deps);
  ok("doublon : même contenu retransféré détecté", fwd.status === "doublon" && s.orders.length === 1, fwd);
  const sameRef = await processInbound(msg("<a3>", body("3001") + "\nMerci !"), s.deps);
  ok("doublon : même commande boutique détectée", sameRef.status === "doublon" && s.orders.length === 1, sameRef);
}
// adresse incomplète (sans code postal ni ville) → en attente, rien de lancé
{
  const s = makeStore();
  const noCity = body("3010").replace("13370 Mallemort\n", "");
  const o = await processInbound(msg("<c1>", noCity), s.deps);
  ok("adresse incomplète : commande en attente d'informations", o.status === "informations_manquantes" && s.orders[0]?.status === "informations_manquantes", o);
  ok("adresse incomplète : ni production ni expédition", !s.orders.some((x) => ["acceptee", "en_production", "expediee"].includes(x.status)));
  ok("adresse incomplète : précision demandée", !!o.clarification && /adresse|postal|ville/i.test(o.clarification), o.clarification);
}
// mode automatique : une commande incomplète n'est jamais acceptée
{
  const s = makeStore({ auto_validate: true });
  const o = await processInbound(msg("<c2>", body("3011", "")), s.deps);
  ok("mode automatique + personnalisation manquante : pas acceptée", o.status === "informations_manquantes" && s.orders[0].status !== "acceptee");
}
// personnalisation manquante → commande en informations manquantes + demande de précision
{
  const s = makeStore();
  const o = await processInbound(msg("<b1>", body("3002", "")), s.deps);
  ok("personnalisation manquante : commande en attente d'informations", o.status === "informations_manquantes" && s.orders[0].status === "informations_manquantes");
  ok("personnalisation manquante : demande de précision préparée", !!o.clarification && o.clarification.includes("3002") && o.clarification.includes("Prénom"), o.clarification);
}
// SKU inconnu → étude, aucune commande
{
  const s = makeStore();
  const o = await processInbound(msg("<c1>", body("3003").replace("PLQ-001", "INCONNU-1")), s.deps);
  ok("SKU inconnu : étude ouverte, aucune commande créée", o.status === "etude_sku" && s.orders.length === 0);
}
// expéditeur non reconnu
{
  const s = makeStore();
  const o = await processInbound(msg("<d1>", body("3004"), "pirate@exemple.com"), s.deps);
  ok("expéditeur non autorisé : bloqué et conservé", o.status === "expediteur_inconnu" && s.orders.length === 0 && s.inbound.size === 1);
  const o2 = await processInbound(msg("<d2>", body("3005"), "inconnu@exemple.com", ["commandes@milimatiere.com"]), s.deps);
  ok("adresse générique + expéditeur inconnu : bloqué", o2.status === "expediteur_inconnu" && s.orders.length === 0);
  const o3 = await processInbound(msg("<d3>", body("3006"), "vendeur@lumiere.fr", ["commandes@milimatiere.com"]), s.deps);
  ok("adresse générique + expéditeur autorisé : partenaire identifié", o3.status === "commande_creee");
}
// fichier invalide
{
  const s = makeStore();
  const o = await processInbound(msg("<e1>", body("3007"), undefined, undefined, [{ filename: "design.png", content: new TextEncoder().encode("MZ fake") }, { filename: "logo.svg", content: new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'><path d='M0 0'/></svg>") }]), s.deps);
  const rec = s.inbound.get(o.inboundId!)!;
  ok("fichier invalide : refusé, fichier sain conservé en privé", rec.attachments.length === 2 && !rec.attachments[0].accepted && rec.attachments[1].accepted && s.files.length === 1, rec.attachments);
  ok("fichier invalide : commande mise en attente de vérification", o.status === "informations_manquantes", o);
}
// partenaire suspendu
{
  const s = makeStore({ status: "suspendu" });
  const o = await processInbound(msg("<f1>", body("3008")), s.deps);
  ok("partenaire suspendu : aucune commande", o.status === "expediteur_inconnu" && s.orders.length === 0);
}
// mode automatique (activé explicitement, plafonds respectés)
{
  const s = makeStore({ auto_validate: true, auto_max_amount: 50, auto_max_qty: 5 });
  await processInbound(msg("<g1>", body("3009")), s.deps);
  ok("mode automatique : commande prévalidée acceptée", s.orders[0].status === "acceptee");
  await processInbound(msg("<g2>", body("3010").replace("Quantité : 1", "Quantité : 9")), s.deps);
  ok("mode automatique : plafond de quantité → validation manuelle", s.orders[1].status === "a_valider");
}
// erreur de stockage → message conservé pour reprise
{
  const s = makeStore();
  s.deps.catalog = async () => { throw new Error("base indisponible"); };
  const o = await processInbound(msg("<h1>", body("3011")), s.deps);
  const rec = s.inbound.get(o.inboundId!)!;
  ok("erreur : message conservé avec statut erreur", o.status === "erreur" && rec.status === "erreur" && rec.last_error === "base indisponible");
  s.deps.catalog = async () => [{ id: "p1", company_id: "c1", sku: "PLQ-001", name: "Plaque", status: "actif", personalization_fields: [], price_tiers: [{ min: 1, unit_ht: 9 }], personalization_ht: 0, preparation_ht: 0, packaging_ht: 0 }];
  s.inbound.delete(o.inboundId!); // la reprise retraite le message conservé
  const retry = await processInbound(msg("<h1>", rec.text_body), s.deps);
  ok("reprise : le même message est traité une fois la panne levée", retry.status === "commande_creee");
}

console.log(fail ? `\n${fail} ÉCHEC(S)` : "\nTous les parcours d'import passent");
process.exit(fail ? 1 : 0);
