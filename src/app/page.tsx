import Link from "next/link";
import { ArrowRight, Building2, Layers, PenTool, Ruler, ScanLine, ShieldCheck, Sparkles, Zap } from "lucide-react";
import { LaserHeroArt, MaterialSwatch, StepIcon } from "@/components/illustrations";
import { Faq, FAQ_ITEMS } from "@/components/faq";
import { JsonLd, faqJsonLd } from "@/components/json-ld";
import { seoMeta } from "@/lib/seo/meta";

export const generateMetadata = () =>
  seoMeta("/", {
    title: "Découpe laser sur mesure et gravure laser en ligne | Milimatiere",
    description: "Découpe laser et gravure laser sur mesure : importez votre DXF, choisissez bois, inox, aluminium ou plexiglas et obtenez votre devis instantané en ligne.",
  });

const FAMILIES = [
  { kind: "bois" as const, title: "Bois et dérivés", text: "Bois massifs, contreplaqués, MDF, placages, liège.", href: "/matieres#bois-massif" },
  { kind: "metal" as const, title: "Métaux", text: "Aciers, inox, aluminiums, laiton, cuivre, titane.", href: "/matieres#acier" },
  { kind: "plastique" as const, title: "Plastiques", text: "PMMA coulé et extrudé, acryliques à effets, PETG.", href: "/matieres#plastiques" },
  { kind: "autres" as const, title: "Autres matières", text: "Carton, cuir, feutrine, ardoise, verre (gravure).", href: "/matieres#autres" },
];

export default function Home() {
  return (
    <>
      <JsonLd data={faqJsonLd(FAQ_ITEMS.slice(0, 5))} />
      {/* HERO */}
      <section className="tex-grid-dark relative overflow-hidden bg-kaki-dark text-cream">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-20 pt-14 sm:px-6 lg:grid-cols-2 lg:pt-20">
          <div className="rise">
            <p className="eyebrow text-orange">Découpe & gravure laser à la demande</p>
            <h1 className="mt-5 text-5xl font-bold leading-[0.95] sm:text-6xl lg:text-7xl">Donnez matière à vos idées.</h1>
            <p className="mt-6 max-w-xl text-lg text-cream/75">Importez votre fichier, choisissez votre matière et commandez vos pièces sur mesure.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/devis" className="btn btn-orange text-base">Obtenir mon devis instantané <ArrowRight size={18} /></Link>
              <Link href="/matieres" className="btn btn-ghost text-base text-cream">Découvrir nos matières</Link>
            </div>
            <p className="mt-10 font-display text-sm uppercase tracking-[0.2em] text-cream/50">Vos fichiers. Vos matières. Vos pièces.</p>
          </div>
          <div className="rise [animation-delay:.15s]">
            <LaserHeroArt />
          </div>
        </div>
      </section>

      {/* TECHNOLOGIES */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <p className="eyebrow text-kaki">Technologies</p>
        <h2 className="mt-3 max-w-2xl text-4xl font-bold sm:text-5xl">Deux lasers, un seul objectif : la pièce juste.</h2>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {[
            { icon: Zap, t: "Laser fibre", d: "Découpe des métaux : aciers, inox, aluminiums, laiton et cuivre selon faisabilité. Bords nets, tolérances serrées." },
            { icon: Sparkles, t: "Laser CO2", d: "Bois, contreplaqués, MDF, PMMA, carton, cuir : découpe précise et gravure fine, chants polis-flamme sur l'acrylique." },
            { icon: PenTool, t: "Gravure et marquage", d: "Textes, logos, numérotation, photos : gravure vectorielle ou raster, marquage sur métal, verre, ardoise et pierre." },
          ].map(({ icon: Icon, t, d }) => (
            <div key={t} className="card p-7 transition hover:-translate-y-1 hover:shadow-xl">
              <div className="grid h-12 w-12 place-items-center rounded-xl bg-kaki text-cream"><Icon size={22} /></div>
              <h3 className="mt-5 text-2xl font-bold">{t}</h3>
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
              <p className="eyebrow text-orange">Banque de matières</p>
              <h2 className="mt-3 max-w-2xl text-4xl font-bold sm:text-5xl">Des familles de matériaux pour chaque usage.</h2>
            </div>
            <Link href="/matieres" className="btn btn-ghost">Toutes les matières <ArrowRight size={16} /></Link>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {FAMILIES.map((f) => (
              <Link key={f.title} href={f.href} className="group overflow-hidden rounded-2xl bg-kaki-dark">
                <div className="h-40 overflow-hidden transition duration-500 group-hover:scale-105"><MaterialSwatch kind={f.kind} /></div>
                <div className="p-5">
                  <h3 className="text-xl font-bold">{f.title}</h3>
                  <p className="mt-1 text-sm text-cream/65">{f.text}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* FONCTIONNEMENT */}
      <section className="tex-grid mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <p className="eyebrow text-kaki">Fonctionnement</p>
        <h2 className="mt-3 text-4xl font-bold sm:text-5xl">Du fichier à la livraison, en quatre étapes.</h2>
        <ol className="mt-10 grid gap-5 md:grid-cols-4">
          {[
            ["Importez", "Glissez vos DXF ou SVG, plusieurs à la fois. Le moteur analyse cotes, surface, contours et défauts."],
            ["Configurez", "Matière, épaisseur, finition, quantité : le prix, le poids et le délai se mettent à jour en direct."],
            ["Validez", "Téléchargez votre devis PDF, transformez-le en commande et payez en ligne en toute sécurité."],
            ["Recevez", "Suivez chaque étape de fabrication jusqu'à l'expédition ou le retrait à l'atelier."],
          ].map(([t, d], i) => (
            <li key={t} className="card relative p-6">
              <span className="font-display text-6xl font-bold text-orange/15">0{i + 1}</span>
              <div className="mt-2 text-orange"><StepIcon n={i} /></div>
              <h3 className="mt-3 text-xl font-bold">{t}</h3>
              <p className="mt-2 text-sm text-black/65">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* PERSONNALISATION + REALISATIONS */}
      <section className="mx-auto grid max-w-7xl gap-6 px-4 pb-20 sm:px-6 lg:grid-cols-2">
        <div className="tex-steel overflow-hidden rounded-3xl p-10 text-cream">
          <p className="eyebrow text-orange">Personnalisation</p>
          <h2 className="mt-3 text-3xl font-bold sm:text-4xl">Pièce technique ou objet unique.</h2>
          <ul className="mt-6 space-y-3 text-cream/80">
            {["Prototypes, platines, équerres, carters", "Signalétique, plaques professionnelles, lettres découpées", "Objets décoratifs, cadeaux et gravures personnalisés", "Séries de quelques pièces à plusieurs milliers"].map((x) => (
              <li key={x} className="flex gap-3"><Ruler size={18} className="mt-0.5 shrink-0 text-orange" />{x}</li>
            ))}
          </ul>
          <Link href="/boutique" className="btn btn-orange mt-8">Voir la boutique</Link>
        </div>
        <div className="card flex flex-col justify-between p-10">
          <div>
            <p className="eyebrow text-kaki">Créations et réalisations</p>
            <h2 className="mt-3 text-3xl font-bold sm:text-4xl">Nos réalisations, bientôt en images.</h2>
            <p className="mt-4 text-black/65">La galerie présente les pièces fabriquées à l&apos;atelier, publiées avec l&apos;accord de nos clients.</p>
          </div>
          <Link href="/realisations" className="mt-8 inline-flex items-center gap-2 font-display font-semibold text-orange">Voir les réalisations <ArrowRight size={16} /></Link>
        </div>
      </section>

      {/* PROS */}
      <section className="bg-anthracite py-20 text-cream">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-2">
          <div>
            <p className="eyebrow text-orange">Services professionnels</p>
            <h2 className="mt-3 text-4xl font-bold sm:text-5xl">Une plateforme pensée pour l&apos;industrie.</h2>
            <p className="mt-5 text-cream/70">Bureaux d&apos;études, artisans, architectes, designers, industriels et revendeurs : ouvrez un compte professionnel pour centraliser vos devis, vos factures et vos pièces récurrentes.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/professionnels/ouverture" className="btn btn-orange">Ouvrir un compte pro</Link>
              <Link href="/professionnels" className="btn btn-ghost">En savoir plus</Link>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              [Building2, "Multi-utilisateurs", "Rôles et droits : achats, bureau d'études, comptabilité."],
              [Layers, "Pièces récurrentes", "Bibliothèque de pièces et recommande en un clic."],
              [ScanLine, "Tarifs négociés", "Grilles HT, remises par matière et par volume."],
              [ShieldCheck, "Paiement adapté", "Virement et paiement différé après accord."],
            ].map(([Icon, t, d]) => {
              const I = Icon as typeof Building2;
              return (
                <div key={t as string} className="rounded-2xl border border-cream/10 bg-cream/5 p-5">
                  <I className="text-orange" size={22} />
                  <p className="mt-3 font-display text-lg font-bold">{t as string}</p>
                  <p className="mt-1 text-sm text-cream/60">{d as string}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ENGAGEMENTS */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <p className="eyebrow text-kaki">Engagements qualité</p>
        <h2 className="mt-3 text-4xl font-bold sm:text-5xl">Ce que nous nous engageons à faire.</h2>
        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {[
            ["Contrôle de chaque fichier", "Analyse automatique puis contrôle technique avant fabrication."],
            ["Matières validées", "Seules les références testées sur nos machines sont commandables."],
            ["Prix transparent", "Chaque option recalcule le prix ; aucun frais caché au paiement."],
            ["Confidentialité", "Vos fichiers restent privés et ne sont jamais publiés."],
          ].map(([t, d]) => (
            <div key={t} className="border-l-4 border-orange bg-white p-6">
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
        <div className="tex-grid-dark mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 rounded-3xl bg-kaki-dark p-10 text-cream md:flex-row md:items-center md:p-14">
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
