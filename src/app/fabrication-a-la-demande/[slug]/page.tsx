import type { Metadata } from "next";
import { withSeo } from "@/lib/seo/meta";
import { getCatalog } from "@/lib/data/repo";
import { priceIdeas } from "@/lib/fulfillment/price-examples";
import { IDEAS } from "@/lib/fulfillment/ideas";
import { ShapeGlyph } from "@/components/fabrication/shape-glyph";
import { eur } from "@/lib/format";
import { PrepareQuote } from "@/components/fabrication/prepare-quote";
import { CtaLink } from "@/components/fabrication/cta-link";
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
  return withSeo(`/fabrication-a-la-demande/${p.slug}`, { title: { absolute: p.title }, description: p.description, alternates: { canonical: `/fabrication-a-la-demande/${p.slug}` }, openGraph: { title: p.title, description: p.description, url: `/fabrication-a-la-demande/${p.slug}`, type: "website" } });
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = FAD_PAGES.find((x) => x.slug === slug);
  if (!p) notFound();
  const path = `/fabrication-a-la-demande/${p.slug}`;
  const makeable = p.makeable ? await makeableData() : null;
  return (
    <>
      <JsonLd data={[serviceJsonLd(p.h1, p.description, path), breadcrumbJsonLd([["Accueil", "/"], ["Fabrication à la demande", "/fabrication-a-la-demande"], [p.nav, path]]), faqJsonLd(p.faq)]} />
      <section className="bg-kaki-dark text-cream">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20">
          <nav aria-label="Fil d'Ariane" className="text-sm text-cream/75"><Link href="/" className="hover:text-cream">Accueil</Link> / <Link href="/fabrication-a-la-demande" className="hover:text-cream">Fabrication à la demande</Link> / <span>{p.nav}</span></nav>
          {p.hook && <p className="mt-6 max-w-3xl font-display text-xl font-bold text-orange sm:text-2xl">{p.hook}</p>}
          <h1 className={`${p.hook ? "mt-3" : "mt-6"} max-w-4xl text-4xl font-bold leading-[1.02] sm:text-6xl`}>{p.h1}</h1>
          <p className="mt-5 max-w-[60ch] text-lg text-cream/80">{p.intro}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <CtaLink>Demander un devis <ArrowRight size={16} /></CtaLink>
            {p.prepare && <Link href="#preparer-mon-devis" className="btn btn-ghost">Préparer mon devis</Link>}
            {!p.prepare && <Link href="/espace-pro" className="btn btn-ghost">Créer mon espace professionnel</Link>}
          </div>
        </div>
      </section>
      {makeable && <Makeable {...makeable} />}
      {p.blocks.map((b) => (
        <section key={b.h2} className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <h2 className="max-w-3xl text-3xl font-bold sm:text-4xl">{b.h2}</h2>
          {b.text && <p className="mt-5 max-w-[60ch] text-lg leading-relaxed text-black/70">{b.text}</p>}
          {b.items && <dl className="mt-8 grid gap-x-10 gap-y-6 md:grid-cols-2">{b.items.map(([t, d]) => <div key={t} className="border-t-2 border-anthracite pt-4"><dt className="font-display text-xl font-bold">{t}</dt><dd className="mt-1 text-black/70">{d}</dd></div>)}</dl>}
        </section>
      ))}
      {p.prepare && <PrepareQuote />}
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

const MAKEABLE = ["porte-cles", "plaque-de-porte", "suspension-hexagonale", "marque-place"];

async function makeableData() {
  const [{ rows, minOrderHT, estimate }, { materials }] = await Promise.all([priceIdeas(IDEAS.filter((i) => MAKEABLE.includes(i.slug))), getCatalog()]);
  const woods = materials.filter((m) => m.active && m.sourcing !== "sous-traitance").map((m) => m.name);
  return { rows, minOrderHT, woods, estimate };
}

function Makeable({ rows, minOrderHT, woods, estimate }: Awaited<ReturnType<typeof makeableData>>) {
  return (
    <section className="bg-sand">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <h2 className="max-w-3xl text-3xl font-bold sm:text-4xl">Que peut-on faire fabriquer ?</h2>
        <p className="mt-4 max-w-[62ch] text-lg text-black/70">Des pièces décoratives en bois massif, de 1 à 4 mm d&apos;épaisseur, jusqu&apos;au format A3 (420 × 297 mm). Essences disponibles : {woods.join(", ").toLowerCase()}.</p>
        <ul className="mt-8 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {rows.map((r) => {
            const p10 = r.prices[1];
            return (
              <li key={r.slug}>
                <div className="flex aspect-[4/3] items-center justify-center rounded-2xl bg-white"><ShapeGlyph shape={r.shape} /></div>
                <h3 className="mt-3 font-display text-lg font-bold">{r.name}</h3>
                <p className="text-xs text-black/65">{r.material} · {r.dims}</p>
                {p10 && <p className="mt-1 text-sm"><span className="tabular font-semibold">{eur(p10.orderHT)} HT</span> les 10, découpe seule{p10.minApplied ? ", minimum de commande appliqué" : ""}</p>}
              </li>
            );
          })}
        </ul>
        <p className="mt-6 max-w-[60ch] text-xs text-black/65">Silhouettes indicatives, pas des photos de réalisations. {estimate ? "Prix estimatifs (grille en cours de validation, confirmés avant paiement), " : "Prix au tarif public, "} hors livraison et hors TVA ; gravure chiffrée selon votre fichier ; minimum de {eur(minOrderHT)} HT par commande, toutes pièces confondues.</p>
        <ul className="mt-6 flex flex-wrap gap-3">
          {([["/matieres/tilleul", "Le tilleul en détail"], ["/decoupe-laser-bois", "Découpe laser bois"], ["/gravure-laser-bois", "Gravure laser bois"], ["/fabrication-a-la-demande/tarifs", "Tarifs"], ["/fabrication-a-la-demande/demande", "Demande professionnelle"]] as const).map(([h, l]) => <li key={h}><Link href={h} className="inline-flex items-center gap-2 rounded-full border border-anthracite/20 bg-white px-4 py-2 text-sm font-semibold hover:border-anthracite">{l} <ArrowRight size={14} /></Link></li>)}
        </ul>
      </div>
    </section>
  );
}
