import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { publishedBySlug } from "@/lib/seo/published";
import { PublishedArticle } from "@/components/published-article";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = await publishedBySlug(`/decoupe-laser/${slug}`, "landing");
  return c ? { title: { absolute: c.title }, description: c.meta_description, alternates: { canonical: c.slug } } : {};
}

export default async function Landing({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = await publishedBySlug(`/decoupe-laser/${slug}`, "landing");
  if (!c) notFound();
  return <PublishedArticle c={c} crumbs={[["Accueil", "/"], ["Découpe laser", "/decoupe-laser"], [c.h1, c.slug]]} />;
}
