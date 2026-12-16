import { seoMeta } from "@/lib/seo/meta";
import { JsonLd, serviceJsonLd, breadcrumbJsonLd } from "@/components/json-ld";
import { PageHero, Section } from "@/components/page-hero";

export const generateMetadata = () => seoMeta("/gravure-laser", { title: "Gravure laser personnalisée sur bois et métal | Milimatiere", description: "Gravure laser personnalisée de textes, logos et images sur bois, acrylique, aluminium anodisé, inox, verre et ardoise. Devis en ligne." });

export default function GravurePage() {
  return (
    <>
      <JsonLd data={[serviceJsonLd("Gravure laser personnalisée", "Gravure laser de textes, logos et images sur bois, acrylique, métal, verre et ardoise.", "/gravure-laser"), breadcrumbJsonLd([["Accueil", "/"], ["Gravure laser personnalisée", "/gravure-laser"]])]} />
      <PageHero eyebrow="Gravure laser" title="Marquez la matière, durablement." text="Logos, textes, numérotation, photographies : la gravure laser personnalise vos pièces sans encre ni étiquette." />
      <Section eyebrow="Deux modes" title="Vectoriel ou raster">
        <div className="grid gap-5 md:grid-cols-2">
          <div className="card p-7">
            <h3 className="text-2xl font-bold">Gravure vectorielle</h3>
            <p className="mt-3 text-black/65">Le laser suit les tracés de votre DXF ou SVG : traits fins, contours de lettres, repères. Calculée à la longueur de tracé.</p>
          </div>
          <div className="card p-7">
            <h3 className="text-2xl font-bold">Gravure raster</h3>
            <p className="mt-3 text-black/65">Balayage ligne à ligne d&apos;une image PNG ou JPG : aplats, dégradés, photos. Calculée à la surface gravée.</p>
          </div>
        </div>
      </Section>
      <Section eyebrow="Supports" title="Ce qui se grave bien">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ["Bois et contreplaqués", "Gravure brune contrastée, profondeur réglable."],
            ["Acrylique", "Gravure blanche givrée, idéale en rétro-éclairage."],
            ["Aluminium anodisé", "Révélation du métal blanc sous l'anodisation."],
            ["Inox et acier", "Marquage au laser fibre, sombre et indélébile."],
            ["Plastique bicouche", "Plaques et signalétique : la gravure révèle la sous-couche."],
            ["Verre, ardoise, pierre", "Dépolissage ou marquage, en gravure uniquement."],
          ].map(([t, d]) => <div key={t} className="card p-6"><h3 className="text-lg font-bold">{t}</h3><p className="mt-2 text-sm text-black/65">{d}</p></div>)}
        </div>
      </Section>
    </>
  );
}
