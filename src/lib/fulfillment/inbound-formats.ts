// Formats de webhook entrants acceptés : générique JSON et Postmark Inbound.
import { z } from "zod";
import type { InboundMessage } from "./pipeline";

const Generic = z.object({
  messageId: z.string().min(1).max(500), from: z.string().max(500), to: z.union([z.string(), z.array(z.string())]),
  subject: z.string().max(1000).nullish(), text: z.string().max(500_000).nullish(), html: z.string().max(2_000_000).nullish(),
  attachments: z.array(z.object({ filename: z.string().max(255), contentType: z.string().max(120).optional(), contentBase64: z.string() })).max(20).default([]),
});
// format Postmark Inbound
const Postmark = z.object({
  MessageID: z.string(), From: z.string(), To: z.string().optional(), OriginalRecipient: z.string().optional(), Subject: z.string().nullish(),
  TextBody: z.string().nullish(), HtmlBody: z.string().nullish(),
  Headers: z.array(z.object({ Name: z.string(), Value: z.string() })).optional(),
  Attachments: z.array(z.object({ Name: z.string(), Content: z.string(), ContentType: z.string().optional() })).max(20).default([]),
});

export function toMessage(body: unknown): InboundMessage {
  const g = Generic.safeParse(body);
  if (g.success) return { messageId: g.data.messageId, from: g.data.from, to: ([] as string[]).concat(g.data.to), subject: g.data.subject, text: g.data.text, html: g.data.html, attachments: g.data.attachments.map((a) => ({ filename: a.filename, contentType: a.contentType, content: new Uint8Array(Buffer.from(a.contentBase64, "base64")) })) };
  const p = Postmark.parse(body);
  const mid = p.Headers?.find((h) => h.Name.toLowerCase() === "message-id")?.Value ?? p.MessageID;
  return { messageId: mid, from: p.From, to: [p.OriginalRecipient, ...(p.To ?? "").split(",")].filter(Boolean).map((s) => s!.trim()), subject: p.Subject, text: p.TextBody, html: p.HtmlBody, attachments: p.Attachments.map((a) => ({ filename: a.Name, contentType: a.ContentType, content: new Uint8Array(Buffer.from(a.Content, "base64")) })) };
}

