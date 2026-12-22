import type { Metadata } from "next";
import { withSeo } from "@/lib/seo/meta";
import Link from "next/link";
import { PageHero } from "@/components/page-hero";
import { publishedList } from "@/lib/seo/published";

export const revalidate = 300;
const baseMetadata: Metadata = { title: "Blog — conseils découpe et gravure laser", description: "Guides pratiques pour réussir vos pièces en découpe et gravure laser : préparation des fichiers DXF, choix des matières, finitions.", alternates: { canonical: "/blog" } };
export const generateMetadata = () => withSeo("/blog", baseMetadata);

export default async function BlogPage() {
  const posts = await publishedList("article");
  return (
    <>
      <PageHero eyebrow="Blog" title="Conseils d'atelier pour des pièces réussies." cta={false} dark={false} />
      <div className="mx-auto grid max-w-7xl gap-5 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-3">
        {posts.map((p) => (
          <Link key={p.id} href={p.slug} className="card group p-6 transition hover:-translate-y-0.5 hover:shadow-lg">
            <p className="text-xs text-black/65">{new Date(p.published_at).toLocaleDateString("fr-FR")}</p>
            <h2 className="mt-2 font-display text-xl font-bold group-hover:text-orange">{p.h1}</h2>
            <p className="mt-2 line-clamp-3 text-sm text-black/65">{p.meta_description}</p>
          </Link>
        ))}
        {!posts.length && <p className="card p-8 text-black/65 sm:col-span-2 lg:col-span-3">Les premiers articles arrivent bientôt.</p>}
      </div>
    </>
  );
}
