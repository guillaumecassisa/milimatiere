import type { Metadata } from "next";
import { withSeo } from "@/lib/seo/meta";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { JsonLd, serviceJsonLd, breadcrumbJsonLd, faqJsonLd } from "@/components/json-ld";
import { Faq } from "@/components/faq";
import { FAD_PAGES } from "@/lib/fulfillment/content";

export const dynamicParams = false;
export const generateStaticParams = () => FAD_PAGES.map((p) => ({ slug: p.slug }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = FAD_PAGES.find((x) => x.slug === slug);
  if (!p) return {};
  return withSeo(`/fabrication-a-la-demande/${p.slug}`, { title: { absolute: p.title }, description: p.description, alternates: { canonical: `/fabrication-a-la-demande/${p.slug}` } });
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = FAD_PAGES.find((x) => x.slug === slug);
  if (!p) notFound();
  const path = `/fabrication-a-la-demande/${p.slug}`;
  return (
    <>
      <JsonLd data={[serviceJsonLd(p.h1, p.description, path), breadcrumbJsonLd([["Accueil", "/"], ["Fabrication à la demande", "/fabrication-a-la-demande"], [p.nav, path]]), faqJsonLd(p.faq)]} />
      <section className="bg-kaki-dark text-cream">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20">
          <nav aria-label="Fil d'Ariane" className="text-sm text-cream/75"><Link href="/" className="hover:text-cream">Accueil</Link> / <Link href="/fabrication-a-la-demande" className="hover:text-cream">Fabrication à la demande</Link> / <span>{p.nav}</span></nav>
          <h1 className="mt-6 max-w-4xl text-4xl font-bold leading-[1.02] sm:text-6xl">{p.h1}</h1>
          <p className="mt-5 max-w-[60ch] text-lg text-cream/80">{p.intro}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/fabrication-a-la-demande/demande" className="btn btn-orange">Demander un devis <ArrowRight size={16} /></Link>
            <Link href="/espace-pro" className="btn btn-ghost">Créer mon espace professionnel</Link>
          </div>
        </div>
      </section>
      {p.blocks.map((b) => (
        <section key={b.h2} className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <h2 className="max-w-3xl text-3xl font-bold sm:text-4xl">{b.h2}</h2>
          {b.text && <p className="mt-5 max-w-[60ch] text-lg leading-relaxed text-black/70">{b.text}</p>}
          {b.items && <dl className="mt-8 grid gap-x-10 gap-y-6 md:grid-cols-2">{b.items.map(([t, d]) => <div key={t} className="border-t-2 border-anthracite pt-4"><dt className="font-display text-xl font-bold">{t}</dt><dd className="mt-1 text-black/70">{d}</dd></div>)}</dl>}
        </section>
      ))}
      <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
        <h2 className="text-3xl font-bold sm:text-4xl">Questions fréquentes</h2>
        <div className="mt-8"><Faq items={p.faq.map((f) => ({ ...f, cat: "" }))} /></div>
      </section>
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <h2 className="text-2xl font-bold">Voir aussi</h2>
        <ul className="mt-5 flex flex-wrap gap-3">
          {[{ slug: "", nav: "Fabrication à la demande" }, ...FAD_PAGES.filter((x) => x.slug !== p.slug)].map((x) => <li key={x.slug}><Link href={`/fabrication-a-la-demande${x.slug ? `/${x.slug}` : ""}`} className="inline-flex items-center gap-2 rounded-full border border-anthracite/20 bg-white px-4 py-2 font-semibold hover:border-anthracite">{x.nav} <ArrowRight size={14} /></Link></li>)}
        </ul>
      </section>
    </>
  );
}
