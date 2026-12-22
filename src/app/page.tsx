import Link from "next/link";
import { ArrowRight, Building2, Layers, PenTool, Ruler, ScanLine, ShieldCheck, Sparkles, Zap } from "lucide-react";
import { LaserHeroArt, MaterialSwatch, StepIcon } from "@/components/illustrations";
import { Faq, FAQ_ITEMS } from "@/components/faq";
import { JsonLd, faqJsonLd } from "@/components/json-ld";
import { seoMeta } from "@/lib/seo/meta";

export const generateMetadata = () =>
  seoMeta("/", {
    title: "Découpe laser bois sur mesure et gravure laser en ligne | Milimatiere",
    description: "Découpe et gravure laser sur mesure pour créateurs, architectes, maquettistes et industriels : prix immédiat sur le bois, devis pour l'inox, l'acier, l'alu et le plexiglas.",
  });

const FAMILIES = [
  { kind: "bois" as const, title: "Bois massifs", text: "Tilleul, chêne, noyer, hêtre, érable, merisier… de 1 à 4 mm.", href: "/matieres#bois-massif" },
  { kind: "metal" as const, title: "Aciers et inox", text: "Acier S235, S355, galvanisé, inox 304, 316L et brossé.", href: "/matieres#acier" },
  { kind: "plastique" as const, title: "Plexiglas", text: "PMMA coulé et extrudé, transparent, blanc, noir et couleurs.", href: "/matieres#plastiques" },
  { kind: "metal" as const, title: "Aluminium, laiton, cuivre", text: "Aluminiums 1050, 5754, 5083, 6082, laiton et cuivre.", href: "/matieres#aluminium" },
];

export default function Home() {
  return (
    <>
      <JsonLd data={faqJsonLd(FAQ_ITEMS.slice(0, 5))} />
      {/* HERO */}
      <section className="relative overflow-hidden bg-kaki-dark text-cream">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-20 pt-14 sm:px-6 lg:grid-cols-2 lg:pt-20">
          <div className="rise">
            <h1 className="text-5xl font-bold leading-[0.95] sm:text-6xl lg:text-7xl">Donnez matière à vos idées.</h1>
            <p className="mt-6 max-w-xl text-lg text-cream/75">Découpe et gravure laser sur mesure, du bois à l&apos;inox. Importez votre fichier, choisissez votre matière et commandez vos pièces.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/devis" className="btn btn-orange text-base">Obtenir mon devis <ArrowRight size={18} /></Link>
              <Link href="/matieres" className="btn btn-ghost text-base text-cream">Découvrir nos matières</Link>
            </div>
            <p className="mt-10 font-display text-lg text-cream/75">Vos fichiers. Vos matières. Vos pièces.</p>
          </div>
          <div className="rise [animation-delay:.15s]">
            <LaserHeroArt />
          </div>
        </div>
      </section>

      {/* POUR QUI */}
      <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6">
        <h2 className="max-w-3xl text-4xl font-bold sm:text-5xl">Des pièces découpées pour chaque métier.</h2>
        <div className="mt-10 grid gap-x-10 gap-y-8 md:grid-cols-2 lg:grid-cols-4">
          {[
            ["Créateurs d'objets en bois", "Décorations, plaques gravées, prénoms et lettres en bois, de la pièce unique à la série.", [["/objets-bois-personnalises", "Objets en bois personnalisés"], ["/lettres-et-prenoms-en-bois", "Lettres et prénoms en bois"], ["/gravure-laser-bois", "Gravure laser bois"]]],
            ["Architectes et maquettistes", "Façades, planchers et courbes de niveau en tilleul, découpés au dixième pour vos maquettes.", [["/maquette-architecture", "Maquette d'architecture"], ["/decoupe-laser-bois", "Découpe laser bois"]]],
            ["Industrie et bureaux d'études", "Platines, équerres, brides et prototypes en acier, inox ou aluminium, sur devis.", [["/decoupe-laser-acier", "Découpe laser acier"], ["/decoupe-laser-inox", "Découpe laser inox"], ["/decoupe-laser-aluminium", "Découpe laser aluminium"]]],
            ["Décoration et agencement", "Panneaux ajourés, signalétique, lettres découpées et pièces sur mesure pour vos projets.", [["/decoupe-laser-bois", "Découpe bois sur mesure"], ["/gravure-laser", "Gravure laser"]]],
          ].map(([t, d, links]) => (
            <div key={t as string} className="border-t-2 border-anthracite pt-5">
              <h3 className="text-xl font-bold">{t as string}</h3>
              <p className="mt-2 text-black/65">{d as string}</p>
              <ul className="mt-3 space-y-1">
                {(links as string[][]).map(([href, label]) => <li key={href}><Link href={href} className="font-semibold text-orange underline-offset-4 hover:underline">{label}</Link></li>)}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* B2B : fabrication à la demande */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
        <div className="grid gap-6 rounded-3xl bg-anthracite p-8 text-cream sm:p-12 lg:grid-cols-[1.4fr_1fr] lg:items-end">
          <div>
            <h2 className="max-w-2xl text-3xl font-bold sm:text-4xl">Vous vendez, nous fabriquons et expédions.</h2>
            <p className="mt-4 max-w-[60ch] text-cream/80">Créateurs, marques et e-commerçants : confiez-nous la découpe, la gravure et la personnalisation de vos produits. Expédition directe à vos clients, en marque blanche, à l&apos;unité ou en série.</p>
          </div>
          <div className="flex flex-wrap gap-3 lg:justify-end">
            <Link href="/fabrication-a-la-demande" className="btn btn-orange">Fabrication à la demande</Link>
            <Link href="/fabrication-a-la-demande/demande" className="btn btn-ghost">Envoyer mon design</Link>
          </div>
        </div>
      </section>

      {/* TECHNOLOGIES */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <h2 className="max-w-2xl text-4xl font-bold sm:text-5xl">Deux lasers, un seul objectif : la pièce juste.</h2>
        <div className="mt-10 grid gap-8 md:grid-cols-3">
          {[
            { icon: Zap, t: "Laser fibre", d: "Découpe des métaux : aciers, inox, aluminiums, laiton et cuivre. Bords nets, tolérances serrées." },
            { icon: Sparkles, t: "Laser CO2", d: "Bois massifs et plexiglas : découpe précise et gravure fine, chants polis-flamme sur le PMMA." },
            { icon: PenTool, t: "Gravure et marquage", d: "Textes, logos, numérotation, photos : gravure vectorielle ou raster, sur bois, plexiglas et métal." },
          ].map(({ icon: Icon, t, d }) => (
            <div key={t} className="border-t-2 border-anthracite pt-5">
              <h3 className="flex items-center gap-3 text-2xl font-bold"><Icon size={22} className="shrink-0 text-kaki" />{t}</h3>
              <p className="mt-2 text-black/65">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* MATIERES */}
      <section className="bg-kaki py-20 text-cream">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <h2 className="max-w-2xl text-4xl font-bold sm:text-5xl">Des familles de matériaux pour chaque usage.</h2>
            </div>
            <Link href="/matieres" className="btn btn-ghost">Toutes les matières <ArrowRight size={16} /></Link>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {FAMILIES.map((f) => (
              <Link key={f.title} href={f.href} className="group overflow-hidden rounded-2xl bg-kaki-dark">
                <div className="h-40 overflow-hidden transition duration-500 group-hover:scale-105"><MaterialSwatch kind={f.kind} /></div>
                <div className="p-5">
                  <h3 className="text-xl font-bold">{f.title}</h3>
                  <p className="mt-1 text-sm text-cream/75">{f.text}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* FONCTIONNEMENT */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <h2 className="text-4xl font-bold sm:text-5xl">Du fichier à la livraison, en quatre étapes.</h2>
        <ol className="mt-10 grid gap-5 md:grid-cols-4">
          {[
            ["Importez", "Glissez vos DXF ou SVG, plusieurs à la fois. Le moteur analyse cotes, surface, contours et défauts."],
            ["Configurez", "Matière, épaisseur, finition, quantité : le prix, le poids et le délai se mettent à jour en direct."],
            ["Validez", "Téléchargez votre devis PDF, transformez-le en commande et payez en ligne en toute sécurité."],
            ["Recevez", "Suivez chaque étape de fabrication jusqu'à l'expédition ou le retrait à l'atelier."],
          ].map(([t, d], i) => (
            <li key={t} className="flex gap-4">
              <div className="shrink-0 text-kaki"><StepIcon n={i} /></div>
              <div>
                <h3 className="text-xl font-bold"><span className="tabular text-black/65">{i + 1}.</span> {t}</h3>
                <p className="mt-2 text-sm text-black/65">{d}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* PERSONNALISATION + REALISATIONS */}
      <section className="mx-auto grid max-w-7xl gap-6 px-4 pb-20 sm:px-6 lg:grid-cols-2">
        <div className="tex-steel overflow-hidden rounded-3xl p-10 text-cream">
          <h2 className="text-3xl font-bold sm:text-4xl">Pièce technique ou objet unique.</h2>
          <ul className="mt-6 space-y-3 text-cream/80">
            {["Prototypes, platines, équerres, carters", "Signalétique, plaques professionnelles, lettres découpées", "Objets décoratifs, cadeaux et gravures personnalisés", "Séries de quelques pièces à plusieurs milliers"].map((x) => (
              <li key={x} className="flex gap-3"><Ruler size={18} className="mt-0.5 shrink-0 text-orange" />{x}</li>
            ))}
          </ul>
          <Link href="/boutique" className="btn btn-orange mt-8">Voir la boutique</Link>
        </div>
        <div className="card flex flex-col justify-between p-10">
          <div>
            <h2 className="text-3xl font-bold sm:text-4xl">Nos réalisations, bientôt en images.</h2>
            <p className="mt-4 text-black/65">La galerie présente les pièces fabriquées à l&apos;atelier, publiées avec l&apos;accord de nos clients.</p>
          </div>
          <Link href="/realisations" className="mt-8 inline-flex items-center gap-2 font-display font-semibold text-orange">Voir les réalisations <ArrowRight size={16} /></Link>
        </div>
      </section>

      {/* PROS */}
      <section className="bg-anthracite py-20 text-cream">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-2">
          <div>
            <h2 className="text-4xl font-bold sm:text-5xl">Une plateforme pensée pour l&apos;industrie.</h2>
            <p className="mt-5 text-cream/70">Bureaux d&apos;études, artisans, architectes, designers, industriels et revendeurs : ouvrez un compte professionnel pour centraliser vos devis, vos factures et vos pièces récurrentes.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/professionnels/ouverture" className="btn btn-orange">Ouvrir un compte pro</Link>
              <Link href="/professionnels" className="btn btn-ghost">En savoir plus</Link>
            </div>
          </div>
          <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
            {[
              [Building2, "Multi-utilisateurs", "Rôles et droits : achats, bureau d'études, comptabilité."],
              [Layers, "Pièces récurrentes", "Bibliothèque de pièces et recommande en un clic."],
              [ScanLine, "Tarifs négociés", "Grilles HT, remises par matière et par volume."],
              [ShieldCheck, "Paiement adapté", "Virement et paiement différé après accord."],
            ].map(([Icon, t, d]) => {
              const I = Icon as typeof Building2;
              return (
                <div key={t as string} className="border-t border-cream/20 pt-4">
                  <p className="flex items-center gap-2 font-display text-lg font-bold"><I className="shrink-0 text-orange" size={20} />{t as string}</p>
                  <p className="mt-1 text-sm text-cream/75">{d as string}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ENGAGEMENTS */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <h2 className="text-4xl font-bold sm:text-5xl">Ce que nous nous engageons à faire.</h2>
        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {[
            ["Contrôle de chaque fichier", "Analyse automatique puis contrôle technique avant fabrication."],
            ["Matières validées", "Seules les références testées sur nos machines sont commandables."],
            ["Prix transparent", "Chaque option recalcule le prix ; aucun frais caché au paiement."],
            ["Confidentialité", "Vos fichiers restent privés et ne sont jamais publiés."],
          ].map(([t, d]) => (
            <div key={t} className="rounded-2xl border border-anthracite/15 bg-white p-6">
              <h3 className="text-lg font-bold">{t}</h3>
              <p className="mt-2 text-sm text-black/65">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-4xl px-4 pb-20 sm:px-6">
        <h2 className="text-center text-4xl font-bold">Questions fréquentes</h2>
        <div className="mt-8"><Faq items={FAQ_ITEMS.slice(0, 5)} /></div>
        <p className="mt-4 text-center"><Link href="/aide" className="font-semibold text-orange">Toute l&apos;aide →</Link></p>
      </section>

      {/* CTA */}
      <section className="px-4 pb-20 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 rounded-3xl bg-kaki-dark p-10 text-cream md:flex-row md:items-center md:p-14">
          <div>
            <h2 className="text-3xl font-bold sm:text-4xl">Un projet particulier ?</h2>
            <p className="mt-2 text-cream/70">Grande série, assemblage, matière spécifique : demandez un devis sur mesure.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/devis" className="btn btn-orange">Devis instantané</Link>
            <Link href="/contact?sujet=devis" className="btn btn-ghost">Devis sur mesure</Link>
          </div>
        </div>
      </section>
    </>
  );
}
