import Link from "next/link";
import { Markdown } from "@/lib/seo/markdown";
import { Faq } from "./faq";
import { JsonLd, faqJsonLd, breadcrumbJsonLd } from "./json-ld";
import { SITE_URL } from "@/lib/data/mode";
import type { PublishedContent } from "@/lib/seo/published";

export function PublishedArticle({ c, crumbs, showHeader = true }: { c: PublishedContent; crumbs: [string, string][]; showHeader?: boolean }) {
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <JsonLd data={[
        { "@context": "https://schema.org", "@type": c.kind === "article" ? "Article" : "WebPage", headline: c.h1, description: c.meta_description, url: `${SITE_URL}${c.slug}`, datePublished: c.published_at, dateModified: c.updated_at, inLanguage: "fr-FR", publisher: { "@id": `${SITE_URL}/#org` } },
        breadcrumbJsonLd(crumbs),
        ...(c.faq?.length ? [faqJsonLd(c.faq)] : []),
      ]} />
      {showHeader && (
        <>
          <nav className="text-sm text-black/50">{crumbs.slice(0, -1).map(([n, h]) => <span key={h}><Link href={h} className="hover:text-orange">{n}</Link> / </span>)}</nav>
          <h1 className="mt-4 text-4xl font-bold leading-tight sm:text-5xl">{c.h1}</h1>
          {c.kind === "article" && <p className="mt-3 text-sm text-black/50">Publié le {new Date(c.published_at).toLocaleDateString("fr-FR")}</p>}
        </>
      )}
      <div className="mt-6"><Markdown source={c.body_md} /></div>
      {c.faq?.length > 0 && <section className="mt-12"><h2 className="mb-5 text-2xl font-bold">Questions fréquentes</h2><Faq items={c.faq.map((f) => ({ ...f, cat: "" }))} /></section>}
      <div className="tex-grid-dark mt-12 rounded-3xl bg-kaki-dark p-8 text-cream">
        <p className="font-display text-2xl font-bold">Prêt à fabriquer ?</p>
        <p className="mt-2 text-cream/70">Importez votre fichier et obtenez votre prix instantanément.</p>
        <Link href="/devis" className="btn btn-orange mt-5">Obtenir mon devis</Link>
      </div>
    </article>
  );
}
