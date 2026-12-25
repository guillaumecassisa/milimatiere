// Formulaire public de qualification / demande de devis « Fabrication à la demande ».
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/data/repo";
import { rateLimit } from "@/lib/security/rate-limit";
import { notifyOnce, demandeContent } from "@/lib/notify";
import { currentUser } from "@/lib/auth/server";
import { route, ip } from "@/lib/fulfillment/http";
import { checkFile, safeName, MAX_FILES_PER_REQUEST } from "@/lib/fulfillment/files";
import { uploadPartnerFile, HttpError } from "@/lib/fulfillment/server";

export const runtime = "nodejs";

const opt = (max: number) => z.string().trim().max(max).optional().transform((v) => v || null);
const Schema = z.object({
  contact_name: z.string().trim().min(2).max(120),
  company_name: opt(160), shop_name: opt(160),
  email: z.string().trim().email().max(160),
  phone: opt(30),
  siret: z.string().trim().regex(/^\d{14}$/, "SIRET : 14 chiffres").optional().or(z.literal("")).transform((v) => v || null),
  shop_url: z.string().trim().url().max(300).optional().or(z.literal("")).transform((v) => v || null),
  platform: opt(60), ship_country: opt(60),
  project_type: z.enum(["renfort", "regulier", "nouveau"]),
  process: opt(80), material: opt(120), dimensions: opt(120), thickness: opt(40),
  quantity: z.coerce.number().int().min(1).max(1_000_000).optional().or(z.literal("")).transform((v) => (v === "" ? null : v ?? null)),
  variants: opt(500), personalization: opt(500), frequency: opt(60), monthly_volume: opt(60),
  desired_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")).transform((v) => v || null),
  packaging: z.enum(["neutre", "personnalise", "standard"]).optional(),
  delivery_mode: z.enum(["directe", "groupee"]).optional(),
  prototype: z.enum(["oui", "non"]).optional().transform((v) => v === "oui"),
  message: opt(3000),
  rights_confirmed: z.literal("oui", { message: "La confirmation des droits sur les designs est obligatoire." }),
  website: z.string().max(0).optional(), // pot de miel anti-robots
  submission_id: z.string().uuid().optional(), // identifiant d'envoi : un double clic ne crée pas deux demandes
});

export const POST = route(async (req) => {
  if (!rateLimit(`fad:${ip(req)}`, 5, 10 * 60_000)) throw new HttpError(429, "Trop de demandes envoyées. Réessayez dans quelques minutes.");
  const form = await req.formData();
  const fields = Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string")) as Record<string, string>;
  const data = Schema.parse(fields);
  if (data.submission_id) {
    const prev = await db().from("partner_requests").select("number").eq("submission_id", data.submission_id).maybeSingle();
    if (prev.data) return NextResponse.json({ number: prev.data.number });
  }
  const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length > MAX_FILES_PER_REQUEST) throw new HttpError(400, `${MAX_FILES_PER_REQUEST} fichiers maximum.`);
  const checked = await Promise.all(files.map(async (f) => ({ f, bytes: new Uint8Array(await f.arrayBuffer()) })));
  const refused = checked.map(({ f, bytes }) => ({ name: f.name, c: checkFile(f.name, bytes) })).filter((x) => !x.c.ok);
  if (refused.length) throw new HttpError(400, refused.map((r) => `${r.name} : ${(r.c as { reason: string }).reason}`).join(" "));
  const stored = [];
  for (const { f, bytes } of checked) {
    const c = checkFile(f.name, bytes) as { ok: true; mime: string };
    stored.push({ path: await uploadPartnerFile(null, "demandes", safeName(f.name), c.mime, bytes), name: f.name, size: f.size, type: c.mime });
  }
  const user = await currentUser();
  let company_id: string | null = null;
  if (user) company_id = (await db().from("company_members").select("company_id").eq("user_id", user.id).limit(1).maybeSingle()).data?.company_id ?? null;
  const row = Object.fromEntries(Object.entries(data).filter(([k]) => k !== "website"));
  const { data: ins, error } = await db().from("partner_requests").insert({ ...row, rights_confirmed: true, files: stored, company_id }).select("id, number").single();
  if (error) {
    // course entre deux envois identiques : on renvoie la demande déjà enregistrée
    if (error.code === "23505" && data.submission_id) {
      const prev = await db().from("partner_requests").select("number").eq("submission_id", data.submission_id).maybeSingle();
      if (prev.data) return NextResponse.json({ number: prev.data.number });
    }
    throw new Error("Enregistrement impossible.");
  }
  // la demande est enregistrée : un échec de notification n'empêche pas la réponse, il est visible dans l'administration
  await notifyOnce("demande", ins.id, demandeContent({ ...row, number: ins.number, files: stored })).catch(() => null);
  return NextResponse.json({ number: ins.number });
});
