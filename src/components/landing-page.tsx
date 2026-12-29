import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { CtaLink } from "@/components/fabrication/cta-link";
import { JsonLd, serviceJsonLd, breadcrumbJsonLd, faqJsonLd } from "@/components/json-ld";
import { Faq } from "@/components/faq";
import { LANDINGS, type Landing } from "@/lib/seo/landings";

export function LandingPage({ l }: { l: Landing }) {
  const related = l.related.map((s) => LANDINGS.find((x) => x.slug === s)).filter(Boolean) as Landing[];
  return (
    <>
      <JsonLd data={[serviceJsonLd(l.h1, l.description, l.slug), breadcrumbJsonLd([["Accueil", "/"], [l.nav, l.slug]]), faqJsonLd(l.faq)]} />
      <section className="bg-kaki-dark text-cream">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20">
          <nav aria-label="Fil d'Ariane" className="text-sm text-cream/75"><Link href="/" className="hover:text-cream">Accueil</Link> / <span>{l.nav}</span></nav>
          <h1 className="mt-6 max-w-4xl text-4xl font-bold leading-[1.02] sm:text-6xl">{l.h1}</h1>
          <p className="mt-5 max-w-[60ch] text-lg text-cream/80">{l.intro}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            {l.metalQuote ? <CtaLink href={`/devis-metal?matiere=${encodeURIComponent(l.metalQuote.material.toLowerCase())}`}>Demander un devis <ArrowRight size={16} /></CtaLink>
              : <Link href="/devis" className="btn btn-orange">{l.instant ? "Calculer mon prix" : "Demander un devis"} <ArrowRight size={16} /></Link>}
            <Link href="/matieres" className="btn btn-ghost">Voir les matières</Link>
          </div>
          <p className="mt-6 text-sm text-cream/75">{l.instant ? "Prix immédiat pour les pièces jusqu'au format A3." : "Étude et chiffrage sur devis à partir de votre plan."} Pour : {l.audience.toLowerCase()}.</p>
        </div>
      </section>

      {l.blocks.map((b) => (
        <section key={b.h2} className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <h2 className="max-w-3xl text-3xl font-bold sm:text-4xl">{b.h2}</h2>
          {b.text && <p className="mt-5 max-w-[60ch] text-lg leading-relaxed text-black/70">{b.text}</p>}
          {b.items && (
            <dl className="mt-8 grid gap-x-10 gap-y-6 md:grid-cols-2">
              {b.items.map(([t, d]) => (
                <div key={t} className="border-t-2 border-anthracite pt-4">
                  <dt className="font-display text-xl font-bold">{t}</dt>
                  <dd className="mt-1 text-black/70">{d}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>
      ))}

      {l.metalQuote && (
        <section id="preparer-mon-devis" className="bg-sand">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
            <h2 className="max-w-3xl text-3xl font-bold sm:text-4xl">Préparer votre demande de devis</h2>
            <ul className="mt-8 grid gap-x-10 gap-y-5 md:grid-cols-2">
              {l.metalQuote.checklist.map(([t, d]) => <li key={t} className="flex gap-3"><Check size={20} className="mt-0.5 shrink-0 text-kaki" aria-hidden /><div><p className="font-semibold">{t}</p><p className="text-sm text-black/70">{d}</p></div></li>)}
            </ul>
            <CtaLink href={`/devis-metal?matiere=${encodeURIComponent(l.metalQuote.material.toLowerCase())}`} className="btn btn-orange mt-8">Demander un devis {l.metalQuote.material.toLowerCase()}</CtaLink>
          </div>
        </section>
      )}

      <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
        <h2 className="text-3xl font-bold sm:text-4xl">Questions fréquentes</h2>
        <div className="mt-8"><Faq items={l.faq.map((f) => ({ ...f, cat: "" }))} /></div>
      </section>

      {(related.length > 0 || l.extraLinks?.length) && (
        <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
          <h2 className="text-2xl font-bold">Voir aussi</h2>
          <ul className="mt-5 flex flex-wrap gap-3">
            {[...related.map((r) => [r.slug, r.nav] as [string, string]), ...(l.extraLinks ?? [])].map(([href, label]) => (
              <li key={href}><Link href={href} className="inline-flex items-center gap-2 rounded-full border border-anthracite/20 bg-white px-4 py-2 font-semibold hover:border-anthracite">{label} <ArrowRight size={14} /></Link></li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
