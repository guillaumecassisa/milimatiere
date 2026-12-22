// Catalogue privé : fiches produit, fichiers versionnés, correspondance des SKU boutique.
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/data/repo";
import { route } from "@/lib/fulfillment/http";
import { requirePartner, uploadPartnerFile, HttpError } from "@/lib/fulfillment/server";
import { checkFile, safeName } from "@/lib/fulfillment/files";

export const runtime = "nodejs";

const Field = z.object({ key: z.string().trim().regex(/^[a-z0-9_]{1,30}$/), label: z.string().trim().min(1).max(60), required: z.boolean(), max: z.number().int().positive().max(500).optional() });
const Save = z.object({
  action: z.literal("save"), id: z.string().uuid().optional(),
  sku: z.string().trim().regex(/^[A-Za-z0-9._\/-]{1,40}$/, "SKU : lettres, chiffres, . _ / -"), name: z.string().trim().min(2).max(160),
  process: z.string().trim().max(80).optional(), material: z.string().trim().max(120).optional(), thickness: z.string().trim().max(40).optional(), dimensions: z.string().trim().max(120).optional(),
  variants: z.array(z.object({ name: z.string().trim().max(40), values: z.array(z.string().trim().max(60)).max(30) })).max(5).default([]),
  personalization_fields: z.array(Field).max(10).default([]),
  assembly_instructions: z.string().trim().max(3000).optional(), packing_instructions: z.string().trim().max(3000).optional(),
});
const Simple = z.object({ action: z.enum(["submit", "archive"]), id: z.string().uuid() });
const MapSku = z.object({ action: z.literal("map_sku"), shop_sku: z.string().trim().min(1).max(80), product_id: z.string().uuid(), platform: z.string().max(40).optional() });
const UnmapSku = z.object({ action: z.literal("unmap_sku"), shop_sku: z.string().trim().min(1).max(80) });

const TECH = ["process", "material", "thickness", "dimensions", "personalization_fields"] as const;

async function own(companyId: string, id: string) {
  const { data } = await db().from("partner_products").select("*").eq("id", id).eq("company_id", companyId).maybeSingle();
  if (!data) throw new HttpError(404, "Référence introuvable.");
  return data;
}

export const POST = route(async (req) => {
  const ctx = await requirePartner();
  const cid = ctx.company.id;
  if ((req.headers.get("content-type") ?? "").includes("multipart/form-data")) {
    const form = await req.formData();
    const id = z.string().uuid().parse(form.get("product_id"));
    const kind = z.enum(["production", "photo_prototype", "source"]).parse(form.get("kind") ?? "production");
    const file = form.get("file");
    if (!(file instanceof File)) throw new HttpError(400, "Fichier manquant.");
    await own(cid, id);
    const bytes = new Uint8Array(await file.arrayBuffer());
    const c = checkFile(file.name, bytes);
    if (!c.ok) throw new HttpError(400, c.reason);
    const { data: last } = await db().from("partner_product_files").select("version").eq("product_id", id).eq("kind", kind).order("version", { ascending: false }).limit(1).maybeSingle();
    const path = await uploadPartnerFile(cid, `produits/${id}`, safeName(file.name), c.mime, bytes);
    const { error } = await db().from("partner_product_files").insert({ product_id: id, company_id: cid, version: (last?.version ?? 0) + 1, kind, path, name: file.name, size: file.size, mime: c.mime, uploaded_by: ctx.user.id });
    if (error) throw new Error(error.message);
    return NextResponse.json({ ok: true, version: (last?.version ?? 0) + 1 });
  }
  const body = await req.json();
  if (body?.action === "save") {
    const d = Save.parse(body);
    const { id, ...rest } = d;
    const fields = Object.fromEntries(Object.entries(rest).filter(([k]) => k !== "action")) as Omit<typeof rest, "action">;
    if (id) {
      const cur = await own(cid, id);
      if (cur.status === "archive") throw new HttpError(400, "Référence archivée.");
      const techChanged = ["valide", "actif"].includes(cur.status) && TECH.some((k) => JSON.stringify(cur[k] ?? null) !== JSON.stringify((fields as Record<string, unknown>)[k] ?? null));
      // une modification technique significative après validation renvoie la référence à l'étude
      const status = techChanged ? "soumis" : cur.status;
      const { error } = await db().from("partner_products").update({ ...fields, status, updated_at: new Date().toISOString() }).eq("id", id).eq("company_id", cid);
      if (error) throw new Error(error.code === "23505" ? "Ce SKU existe déjà dans votre catalogue." : error.message);
      return NextResponse.json({ ok: true, id, revalidation: techChanged });
    }
    const { data, error } = await db().from("partner_products").insert({ ...fields, company_id: cid }).select("id").single();
    if (error) throw new Error(error.code === "23505" ? "Ce SKU existe déjà dans votre catalogue." : error.message);
    return NextResponse.json({ ok: true, id: data.id });
  }
  if (body?.action === "map_sku") {
    const d = MapSku.parse(body);
    await own(cid, d.product_id);
    const { error } = await db().from("partner_sku_mappings").upsert({ company_id: cid, shop_sku: d.shop_sku, product_id: d.product_id, platform: d.platform ?? null });
    if (error) throw new Error(error.message);
    return NextResponse.json({ ok: true });
  }
  if (body?.action === "unmap_sku") {
    const d = UnmapSku.parse(body);
    await db().from("partner_sku_mappings").delete().eq("company_id", cid).eq("shop_sku", d.shop_sku);
    return NextResponse.json({ ok: true });
  }
  const d = Simple.parse(body);
  const cur = await own(cid, d.id);
  if (d.action === "submit") {
    if (cur.status !== "brouillon") throw new HttpError(400, "Seul un brouillon peut être soumis.");
    await db().from("partner_products").update({ status: "soumis", updated_at: new Date().toISOString() }).eq("id", d.id).eq("company_id", cid);
  } else {
    await db().from("partner_products").update({ status: "archive", updated_at: new Date().toISOString() }).eq("id", d.id).eq("company_id", cid);
  }
  return NextResponse.json({ ok: true });
});
