import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { hasDatabase } from "@/lib/data/mode";
import { db } from "@/lib/data/repo";
import { audit } from "@/lib/auth/server";
import { checkClaims, validateDraft } from "@/lib/seo/guardrails";
import { seoStaff } from "../../guard";

export const runtime = "nodejs";

const Body = z.object({
  action: z.enum(["save", "publish", "reject", "archive"]),
  note: z.string().max(1000).optional(),
  edits: z.object({ title: z.string().max(120), meta_description: z.string().max(300), h1: z.string().max(200), body_md: z.string().max(60_000), slug: z.string().max(200) }).partial().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const s = await seoStaff();
  if (!s.ok || !hasDatabase() || !s.userId) return NextResponse.json({ error: "Validation réservée au personnel, sur base de production." }, { status: 403 });
  const { id } = await params;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  const sb = db();
  const { data: d } = await sb.from("seo_drafts").select("*").eq("id", id).single();
  if (!d) return NextResponse.json({ error: "Introuvable" }, { status: 404 });
  const merged = { ...d, ...p.data.edits };
  const patch: Record<string, unknown> = { ...p.data.edits, updated_at: new Date().toISOString(), review_note: p.data.note ?? d.review_note };
  if (p.data.edits) patch.claims = checkClaims([merged.title, merged.meta_description, merged.h1, merged.body_md].join("\n"));

  if (p.data.action === "publish") {
    const errs = validateDraft({ kind: merged.kind, title: merged.title, meta_description: merged.meta_description, slug: merged.slug, body_markdown: merged.body_md });
    const blocking = checkClaims([merged.title, merged.meta_description, merged.h1, merged.body_md].join("\n")).filter((c) => c.level === "block");
    if (merged.kind === "plan") errs.push("Un plan éditorial ne se publie pas : il sert de feuille de route.");
    if (errs.length || blocking.length) return NextResponse.json({ error: [...errs, ...blocking.map((b) => `Affirmation interdite : « ${b.match} »`)].join(" ") }, { status: 422 });
    await sb.from("seo_drafts").update({ status: "archive" }).eq("kind", merged.kind).eq("slug", merged.slug).eq("status", "publie");
    Object.assign(patch, { status: "publie", published_at: new Date().toISOString(), reviewed_by: s.userId, reviewed_at: new Date().toISOString() });
  } else if (p.data.action === "reject") Object.assign(patch, { status: "rejete", reviewed_by: s.userId, reviewed_at: new Date().toISOString() });
  else if (p.data.action === "archive") patch.status = "archive";

  const { error } = await sb.from("seo_drafts").update(patch).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await audit(s.userId, `seo_${p.data.action}`, "seo_drafts", id, { slug: merged.slug });
  if (p.data.action === "publish") {
    revalidatePath(merged.slug.split("#")[0] || "/");
    revalidatePath("/blog");
    revalidatePath("/sitemap.xml");
  }
  return NextResponse.json({ ok: true });
}
