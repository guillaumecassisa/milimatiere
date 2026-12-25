import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { hasDatabase } from "@/lib/data/mode";
import { db } from "@/lib/data/repo";
import { currentUser } from "@/lib/auth/server";
import { notifyOnce, ticketContent } from "@/lib/notify";
import { rateLimit } from "@/lib/security/rate-limit";

export const runtime = "nodejs";

const S = z.object({
  name: z.string().min(2).max(120), email: z.string().email(), subject: z.string().min(2).max(200), body: z.string().min(5).max(8000),
  category: z.enum(["fichier", "technique", "devis", "modification", "livraison", "facturation", "reclamation"]), reference: z.string().max(40).optional(),
  website: z.string().max(0).optional(), submission_id: z.string().uuid().optional(),
});

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (!rateLimit(`ticket:${ip}`, 10, 3600_000)) return NextResponse.json({ error: "Trop de messages envoyés." }, { status: 429 });
  const fd = await req.formData();
  const p = S.safeParse(Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string")));
  if (!p.success) return NextResponse.json({ error: "Formulaire incomplet." }, { status: 400 });
  if (!hasDatabase()) return NextResponse.json({ error: "La messagerie sera ouverte à la mise en service de la base de données." }, { status: 503 });
  const sb = db();
  if (p.data.submission_id) {
    const prev = await sb.from("tickets").select("id").eq("submission_id", p.data.submission_id).maybeSingle();
    if (prev.data) return NextResponse.json({ ok: true });
  }
  const user = await currentUser();
  let orderId: string | null = null;
  if (p.data.reference?.startsWith("CMD-") && user) {
    const o = await sb.from("orders").select("id").eq("number", p.data.reference).eq("owner_id", user.id).maybeSingle();
    orderId = o.data?.id ?? null;
  }
  const t = await sb.from("tickets").insert({ owner_id: user?.id ?? null, order_id: orderId, category: p.data.category, subject: p.data.subject, contact_name: p.data.name, contact_email: p.data.email, submission_id: p.data.submission_id ?? null }).select("id").single();
  if (t.error) return t.error.code === "23505" ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Enregistrement impossible." }, { status: 500 });
  const att: string[] = [];
  for (const f of fd.getAll("files")) {
    if (!(f instanceof File) || !f.size || f.size > 10 * 1024 * 1024) continue;
    const path = `tickets/${t.data.id}/${randomUUID()}-${f.name.replace(/[^\w.-]/g, "_")}`;
    if (!(await sb.storage.from("cad-files").upload(path, new Uint8Array(await f.arrayBuffer()))).error) att.push(path);
  }
  await sb.from("ticket_messages").insert({ ticket_id: t.data.id, author_id: user?.id ?? null, body: `${p.data.name} <${p.data.email}>\n\n${p.data.body}`, attachments: att });
  await notifyOnce("ticket", t.data.id, ticketContent({ ...p.data, files: att.length })).catch(() => null);
  return NextResponse.json({ ok: true });
}
