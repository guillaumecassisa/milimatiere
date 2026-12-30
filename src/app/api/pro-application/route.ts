import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { hasDatabase } from "@/lib/data/mode";
import { db } from "@/lib/data/repo";
import { sendEmail } from "@/lib/email";
import { rateLimit } from "@/lib/security/rate-limit";
import { currentUser } from "@/lib/auth/server";
import { submitProApplication, invalidDocs, type ProFile } from "@/lib/pro/application";
import { notificationRecipient } from "@/lib/notify";

const esc = (v: string) => v.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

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

  const files: ProFile[] = [];
  for (const f of fd.getAll("documents")) {
    if (f instanceof File && f.size) files.push({ name: f.name, type: f.type, bytes: new Uint8Array(await f.arrayBuffer()) });
  }
  const bad = invalidDocs(files);
  if (bad.length) return NextResponse.json({ error: `Justificatif refusé (PDF, PNG ou JPG, 10 Mo maximum) : ${bad.join(", ")}` }, { status: 400 });

  const sb = db();
  const user = await currentUser();
  const r = await submitProApplication({ ...p.data, services: fd.getAll("services").map(String) }, files, user?.id ?? null, {
    insertCompany: async (row) => sb.from("companies").insert(row).select("id").single(),
    upload: async (path, f) => sb.storage.from("cad-files").upload(path, f.bytes, { contentType: f.type }),
    insertApplication: async (row) => sb.from("pro_applications").insert(row).select("id").single(),
    insertMember: async (row) => sb.from("company_members").insert(row),
    removeFiles: async (paths) => sb.storage.from("cad-files").remove(paths),
    deleteApplication: async (id) => sb.from("pro_applications").delete().eq("id", id),
    deleteCompany: async (id) => sb.from("companies").delete().eq("id", id),
    newId: randomUUID,
  });
  if (!r.ok) {
    if (r.rollbackIncomplete) console.error(JSON.stringify({ evt: "pro_application_rollback_incomplete", step: r.step }));
    return NextResponse.json({ error: r.error }, { status: r.status });
  }

  // la demande est enregistrée ; la notification interne est facultative et n'est jamais annoncée au demandeur
  const to = notificationRecipient();
  if (to) await sendEmail(to, `Nouvelle demande de compte pro : ${p.data.legal_name}`, `<p>${esc(p.data.legal_name)} (SIRET ${esc(p.data.siret)}) — ${esc(p.data.contact_name)}</p><p>À traiter dans l'administration (comptes professionnels).</p>`, undefined, { replyTo: p.data.contact_email }).catch(() => null);
  return NextResponse.json({ ok: true });
}
