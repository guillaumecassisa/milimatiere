/**
 * Circuit de réception d'un e-mail de commande. Indépendant du stockage (dépendances injectées)
 * pour être testé de bout en bout. Le message n'est jamais perdu : il est enregistré avant
 * tout traitement, et une erreur le place en statut « erreur » avec possibilité de reprise.
 */
import { normalizeBody, parseOrderEmail, htmlToText } from "./email-parse";
import { evaluate, type Decision } from "./evaluate";
import { checkFile, contentHash, safeName } from "./files";
import type { Anomaly, Extraction, PartnerProduct } from "./types";

export type InboundMessage = {
  messageId: string; from: string; to: string[]; subject?: string | null;
  text?: string | null; html?: string | null;
  attachments: { filename: string; contentType?: string; content: Uint8Array }[];
};

export type Partner = {
  company_id: string; status: "en_attente" | "actif" | "suspendu"; inbound_token: string;
  authorized_senders: string[]; member_emails: string[];
  auto_validate: boolean; auto_max_amount: number | null; auto_max_qty: number | null;
};

export type InboundRecord = {
  message_id: string; content_hash: string; company_id: string | null; from_address: string; to_address: string;
  subject: string | null; text_body: string; attachments: { path: string | null; name: string; size: number; mime: string | null; accepted: boolean; reason?: string }[];
  raw_path?: string | null;
  status: "recu" | "commande_creee" | "informations_manquantes" | "etude_sku" | "doublon" | "expediteur_inconnu" | "rejete" | "erreur";
  parser: string | null; extraction: Extraction | null; confidence: number | null; anomalies: Anomaly[]; order_id: string | null; last_error?: string | null;
};

export type Deps = {
  findPartnerByToken(token: string): Promise<Partner | null>;
  findPartnersBySender(email: string): Promise<Partner[]>;
  inboundExists(messageId: string): Promise<boolean>;
  hashExists(companyId: string, hash: string): Promise<boolean>;
  externalRefExists(companyId: string, ref: string): Promise<boolean>;
  catalog(companyId: string): Promise<PartnerProduct[]>;
  skuMap(companyId: string): Promise<Record<string, string>>;
  storeAttachment(companyId: string | null, name: string, mime: string, bytes: Uint8Array): Promise<string>;
  saveInbound(rec: InboundRecord): Promise<string>;
  updateInbound(id: string, patch: Partial<InboundRecord>): Promise<void>;
  createOrder(o: { company_id: string; external_ref: string | null; status: "a_valider" | "informations_manquantes" | "acceptee"; status_reason: string | null; extraction: Extraction; decision: Decision; inbound_id: string }): Promise<string>;
  aiExtract?(body: string): Promise<{ extraction: Extraction; dropped: string[] } | null>;
};

export type Outcome = { inboundId: string | null; status: InboundRecord["status"]; orderId: string | null; anomalies: Anomaly[]; clarification?: string };

const addr = (s: string) => (s.match(/<([^>]+)>/)?.[1] ?? s).trim().toLowerCase();

export function tokenFrom(to: string[]): string | null {
  for (const t of to) { const m = addr(t).match(/^commandes\+([a-z0-9]{6,40})@/); if (m) return m[1]; }
  return null;
}

export function senderAuthorized(p: Partner, from: string) {
  const f = addr(from);
  return [...p.authorized_senders, ...p.member_emails].map((s) => s.toLowerCase().trim()).includes(f);
}

/** Conditions du mode automatique (désactivé par défaut, activable partenaire par partenaire). */
export function autoEligible(p: Partner, d: Decision, senderOk: boolean): boolean {
  if (!p.auto_validate || p.status !== "actif" || !senderOk) return false;
  if (d.status !== "a_valider" || d.parts_ht == null || d.anomalies.length) return false;
  const qty = d.lines.reduce((s, l) => s + l.quantity, 0);
  if (p.auto_max_qty != null && qty > p.auto_max_qty) return false;
  if (p.auto_max_amount != null && d.parts_ht > p.auto_max_amount) return false;
  return true;
}

/** Message de demande de précision prêt à envoyer au partenaire (jamais envoyé automatiquement au client final). */
export function clarificationText(ref: string | null, anomalies: Anomaly[]): string {
  const items = anomalies.map((a) => `- ${a.message}`).join("\n");
  return `Bonjour,\n\nNous avons bien reçu la commande ${ref ? `n° ${ref}` : "que vous nous avez transmise"}, mais il nous manque les informations suivantes pour la préparer :\n${items}\n\nRépondez simplement à ce message avec les éléments manquants.\n\nL'atelier`;
}

function mergeExtraction(base: Extraction, ai: Extraction): Extraction {
  const pick = <T,>(a: T | null | undefined, b: T | null | undefined) => (a ?? b ?? null) as T | null;
  return {
    external_ref: pick(base.external_ref, ai.external_ref),
    items: base.items.length ? base.items : ai.items,
    recipient: Object.fromEntries(Object.keys(base.recipient).map((k) => [k, pick((base.recipient as Record<string, string | null>)[k], (ai.recipient as Record<string, string | null>)[k])])) as Extraction["recipient"],
    desired_date: pick(base.desired_date, ai.desired_date), shipping_method: pick(base.shipping_method, ai.shipping_method), notes: pick(base.notes, ai.notes),
  };
}

export async function processInbound(msg: InboundMessage, deps: Deps): Promise<Outcome> {
  if (!msg.messageId) throw new Error("Identifiant de message manquant.");
  if (await deps.inboundExists(msg.messageId)) return { inboundId: null, status: "doublon", orderId: null, anomalies: [{ code: "doublon_message", message: "Ce message a déjà été reçu." }] };

  const bodyText = msg.text?.trim() ? msg.text : htmlToText(msg.html ?? "");
  const body = normalizeBody(bodyText);

  // 1. identification du partenaire et de l'expéditeur
  const token = tokenFrom(msg.to);
  let partner: Partner | null = token ? await deps.findPartnerByToken(token) : null;
  if (!partner && !token) { const ps = await deps.findPartnersBySender(addr(msg.from)); if (ps.length === 1) partner = ps[0]; }
  const senderOk = !!partner && senderAuthorized(partner, msg.from);
  const base: InboundRecord = {
    message_id: msg.messageId, content_hash: contentHash(partner?.company_id ?? "inconnu", body), company_id: partner?.company_id ?? null,
    from_address: addr(msg.from), to_address: msg.to.join(", "), subject: msg.subject ?? null, text_body: body.slice(0, 100_000),
    attachments: [], status: "recu", parser: null, extraction: null, confidence: null, anomalies: [], order_id: null,
  };

  if (!partner || !senderOk || partner.status !== "actif") {
    const why = !partner ? "Destinataire ou expéditeur non rattaché à un partenaire." : !senderOk ? `Expéditeur ${addr(msg.from)} non autorisé pour ce partenaire.` : "Partenaire non actif.";
    const id = await deps.saveInbound({ ...base, status: "expediteur_inconnu", anomalies: [{ code: "expediteur_inconnu", message: why }] });
    return { inboundId: id, status: "expediteur_inconnu", orderId: null, anomalies: [{ code: "expediteur_inconnu", message: why }] };
  }
  const cid = partner.company_id;
  if (await deps.hashExists(cid, base.content_hash)) {
    const id = await deps.saveInbound({ ...base, status: "doublon", anomalies: [{ code: "doublon_contenu", message: "Le même contenu a déjà été transféré." }] });
    return { inboundId: id, status: "doublon", orderId: null, anomalies: [{ code: "doublon_contenu", message: "Le même contenu a déjà été transféré." }] };
  }

  // 2. enregistrement immédiat (le message n'est jamais perdu)
  const inboundId = await deps.saveInbound(base);
  try {
    const anomalies: Anomaly[] = [];
    const atts: InboundRecord["attachments"] = [];
    for (const a of msg.attachments.slice(0, 15)) {
      const c = checkFile(a.filename, a.content);
      if (c.ok) atts.push({ path: await deps.storeAttachment(cid, safeName(a.filename), c.mime, a.content), name: a.filename, size: a.content.byteLength, mime: c.mime, accepted: true });
      else { atts.push({ path: null, name: a.filename, size: a.content.byteLength, mime: a.contentType ?? null, accepted: false, reason: c.reason }); anomalies.push({ code: "fichier_invalide", message: `${a.filename} : ${c.reason}` }); }
    }

    // 3. extraction déterministe, IA uniquement en secours et si activée
    const parsed = parseOrderEmail({ subject: msg.subject, text: body });
    let extraction = parsed.extraction; let parser = parsed.parser; let confidence = parsed.confidence;
    if ((confidence < 0.6 || !extraction.items.length) && deps.aiExtract) {
      const ai = await deps.aiExtract(body);
      if (ai) { extraction = mergeExtraction(extraction, ai.extraction); parser = `${parser}+ia`; if (ai.dropped.length) anomalies.push({ code: "ia_valeurs_ecartees", message: `Valeurs proposées par l'IA mais absentes du message, écartées : ${ai.dropped.join(", ")}.` }); confidence = Math.min(confidence + 0.2, 0.9); }
    }
    for (const a of parsed.anomalies) if (a.code === "adresse_ambigue") anomalies.push(a);

    // 4. anti-doublon fonctionnel (même commande boutique déjà reçue)
    if (extraction.external_ref && (await deps.externalRefExists(cid, extraction.external_ref))) {
      const an = [{ code: "doublon_commande", message: `La commande boutique ${extraction.external_ref} existe déjà.` }];
      await deps.updateInbound(inboundId, { status: "doublon", attachments: atts, parser, extraction, confidence, anomalies: an });
      return { inboundId, status: "doublon", orderId: null, anomalies: an };
    }

    // 5. correspondance catalogue et décision
    const decision = evaluate(extraction, await deps.catalog(cid), await deps.skuMap(cid));
    const all = [...anomalies, ...decision.anomalies];
    if (decision.status === "etude_sku") {
      await deps.updateInbound(inboundId, { status: "etude_sku", attachments: atts, parser, extraction, confidence, anomalies: all });
      return { inboundId, status: "etude_sku", orderId: null, anomalies: all };
    }
    const blocking = all.some((a) => a.code === "adresse_ambigue" || a.code === "fichier_invalide");
    const st = decision.status === "a_valider" && !blocking ? (autoEligible(partner, decision, senderOk) ? "acceptee" : "a_valider") : "informations_manquantes";
    const orderId = await deps.createOrder({
      company_id: cid, external_ref: extraction.external_ref, status: st,
      status_reason: st === "acceptee" ? "Validation automatique (partenaire et référence prévalidés)." : st === "informations_manquantes" ? all.map((a) => a.message).join(" ") : null,
      extraction, decision, inbound_id: inboundId,
    });
    const inboundStatus = st === "informations_manquantes" ? "informations_manquantes" : "commande_creee";
    await deps.updateInbound(inboundId, { status: inboundStatus, attachments: atts, parser, extraction, confidence, anomalies: all, order_id: orderId });
    return { inboundId, status: inboundStatus, orderId, anomalies: all, clarification: st === "informations_manquantes" ? clarificationText(extraction.external_ref, all) : undefined };
  } catch (e) {
    await deps.updateInbound(inboundId, { status: "erreur", last_error: e instanceof Error ? e.message : String(e) });
    return { inboundId, status: "erreur", orderId: null, anomalies: [{ code: "erreur", message: "Traitement interrompu : message conservé pour reprise." }] };
  }
}
