import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { hasDatabase } from "@/lib/data/mode";
import { db } from "@/lib/data/repo";
import { sendEmail } from "@/lib/email";
import { rateLimit } from "@/lib/security/rate-limit";
import { currentUser } from "@/lib/auth/server";

export const runtime = "nodejs";

const Schema = z.object({
  legal_name: z.string().min(2).max(160),
  trade_name: z.string().max(160).optional(),
  siret: z.string().regex(/^\d{14}$/),
  siren: z.string().regex(/^\d{9}$/).optional().or(z.literal("")),
  vat_number: z.string().max(20).optional(),
  legal_form: z.string().max(40).optional(),
  sector: z.string().max(60),
  contact_name: z.string().min(2).max(120),
  contact_email: z.string().email(),
  contact_phone: z.string().min(6).max(30),
  hq_address: z.string().min(5).max(300),
  billing_address: z.string().max(300).optional(),
  delivery_address: z.string().max(300).optional(),
  monthly_volume: z.string().max(60).optional(),
});

/** Contrôle de clé du SIRET (algorithme de Luhn). */
const luhn = (s: string) => [...s].reverse().reduce((sum, d, i) => { let n = +d; if (i % 2) { n *= 2; if (n > 9) n -= 9; } return sum + n; }, 0) % 10 === 0;

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (!rateLimit(`pro:${ip}`, 5, 3600_000)) return NextResponse.json({ error: "Trop de demandes." }, { status: 429 });
  const fd = await req.formData();
  const raw = Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string"));
  const p = Schema.safeParse(raw);
  if (!p.success) return NextResponse.json({ error: "Formulaire incomplet ou invalide (vérifiez le SIRET à 14 chiffres)." }, { status: 400 });
  if (!luhn(p.data.siret) && !p.data.siret.startsWith("356000000")) return NextResponse.json({ error: "Le numéro SIRET semble invalide." }, { status: 400 });
  if (p.data.siren && !p.data.siret.startsWith(p.data.siren)) return NextResponse.json({ error: "Le SIREN ne correspond pas au SIRET." }, { status: 400 });
  if (!hasDatabase()) return NextResponse.json({ error: "Les demandes de compte seront ouvertes dès la mise en service de la base de données." }, { status: 503 });

  const sb = db();
  const user = await currentUser();
  const services = fd.getAll("services").map(String);
  const company = await sb
    .from("companies")
    .insert({
      legal_name: p.data.legal_name, trade_name: p.data.trade_name, siret: p.data.siret, siren: p.data.siren || p.data.siret.slice(0, 9),
      vat_number: p.data.vat_number, legal_form: p.data.legal_form, sector: p.data.sector, hq_address: { text: p.data.hq_address },
      billing_address: p.data.billing_address ? { text: p.data.billing_address } : null, monthly_volume: p.data.monthly_volume, services, status: "demande_envoyee",
    })
    .select("id")
    .single();
  if (company.error) return NextResponse.json({ error: "Enregistrement impossible." }, { status: 500 });

  const docs: string[] = [];
  for (const f of fd.getAll("documents")) {
    if (!(f instanceof File) || !f.size) continue;
    if (f.size > 10 * 1024 * 1024 || !/\.(pdf|png|jpe?g)$/i.test(f.name)) continue;
    const path = `pro/${company.data.id}/${randomUUID()}-${f.name.replace(/[^\w.-]/g, "_")}`;
    const up = await sb.storage.from("cad-files").upload(path, new Uint8Array(await f.arrayBuffer()), { contentType: f.type });
    if (!up.error) docs.push(path);
  }
  await sb.from("pro_applications").insert({
    company_id: company.data.id, submitted_by: user?.id ?? null, contact_name: p.data.contact_name, contact_email: p.data.contact_email,
    contact_phone: p.data.contact_phone, delivery_address: p.data.delivery_address ? { text: p.data.delivery_address } : null, documents: docs,
  });
  if (user) await sb.from("company_members").insert({ company_id: company.data.id, user_id: user.id, role: "admin_entreprise", can_validate_orders: true, can_pay: true, can_see_invoices: true, can_manage_members: true });

  const notify = process.env.ADMIN_NOTIFICATION_EMAIL;
  if (notify) await sendEmail(notify, `Nouvelle demande de compte pro : ${p.data.legal_name}`, `<p>${p.data.legal_name} (SIRET ${p.data.siret}) — ${p.data.contact_name}, ${p.data.contact_email}</p>`);
  return NextResponse.json({ ok: true });
}
