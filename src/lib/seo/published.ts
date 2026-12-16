import "server-only";
import { hasDatabase } from "../data/mode";
import { db } from "../data/repo";

export type PublishedContent = { id: string; kind: string; slug: string; title: string; meta_description: string; h1: string; body_md: string; faq: { q: string; a: string }[]; published_at: string; updated_at: string; target_keyword: string | null };

const COLS = "id, kind, slug, title, meta_description, h1, body_md, faq, published_at, updated_at, target_keyword";

export async function publishedBySlug(slug: string, kind?: string): Promise<PublishedContent | null> {
  if (!hasDatabase()) return null;
  try {
    let q = db().from("seo_drafts").select(COLS).eq("slug", slug).eq("status", "publie");
    if (kind) q = q.eq("kind", kind);
    else q = q.in("kind", ["landing", "article"]);
    const { data } = await q.limit(1).maybeSingle();
    return (data as PublishedContent) ?? null;
  } catch {
    return null;
  }
}

export async function publishedList(kind: "article" | "landing"): Promise<PublishedContent[]> {
  if (!hasDatabase()) return [];
  try {
    const { data } = await db().from("seo_drafts").select(COLS).eq("kind", kind).eq("status", "publie").order("published_at", { ascending: false });
    return (data as PublishedContent[]) ?? [];
  } catch {
    return [];
  }
}
