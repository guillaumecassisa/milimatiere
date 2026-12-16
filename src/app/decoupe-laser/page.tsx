export const revalidate = 60;
import { seoMeta } from "@/lib/seo/meta";
import { JsonLd, serviceJsonLd, breadcrumbJsonLd } from "@/components/json-ld";
import Link from "next/link";
import { PageHero, Section } from "@/components/page-hero";
import { getCatalog } from "@/lib/data/repo";
import { FAMILY_LABELS } from "@/lib/catalog/seed";
import { num } from "@/lib/format";

export const generateMetadata = () => seoMeta("/decoupe-laser", { title: "Découpe laser sur mesure — bois, inox, aluminium, plexiglas | Milimatiere", description: "Découpe laser professionnelle de vos pièces DXF : métaux au laser fibre, bois et plastiques au laser CO2. Prix instantané sur les bois, devis pour les métaux et plastiques." });

export default async function DecoupePage() {
  const { materials } = await getCatalog();
  const byFam = Object.entries(FAMILY_LABELS).map(([fam, label]) => {
    const ms = materials.filter((m) => m.family === fam && m.operations.includes("cut"));
    const ths = ms.flatMap((m) => m.thicknesses.map((t) => t.thickness));
    return { fam, label, count: ms.length, min: Math.min(...ths), max: Math.max(...ths) };
  }).filter((f) => f.count);
  return (
    <>
      <JsonLd data={[serviceJsonLd("Découpe laser sur mesure", "Découpe laser de pièces sur mesure à partir de fichiers DXF ou SVG : métaux au laser fibre, bois et plastiques au laser CO2.", "/decoupe-laser"), breadcrumbJsonLd([["Accueil", "/"], ["Découpe laser sur mesure", "/decoupe-laser"]])]} />
      <PageHero eyebrow="Découpe laser" title="Des pièces découpées au dixième, de l'unité à la série." text="Importez votre DXF : le moteur d'analyse mesure la longueur de découpe, compte les amorçages, détecte les défauts et calcule votre prix instantanément sur les bois massifs ; les autres matières sont chiffrées sur devis." />
      <Section eyebrow="Technologies" title="Le bon laser pour chaque matière">
        <div className="grid gap-5 md:grid-cols-2">
          <div className="card p-7">
            <h3 className="text-2xl font-bold">Laser fibre — métaux</h3>
            <p className="mt-3 text-black/65">Aciers de construction, inox, aluminiums, laiton et cuivre. Découpe sous gaz d&apos;assistance pour des chants propres et des tolérances serrées.</p>
          </div>
          <div className="card p-7">
            <h3 className="text-2xl font-bold">Laser CO2 — bois massifs et plexiglas</h3>
            <p className="mt-3 text-black/65">Bois massifs de 1 à 4 mm (tilleul, chêne, noyer, hêtre…) et plexiglas. Chants polis-flamme sur le PMMA coulé.</p>
          </div>
        </div>
      </Section>
      <Section eyebrow="Capacités" title="Matières et épaisseurs au catalogue">
        <div className="overflow-hidden rounded-2xl border border-black/10 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-sand text-left"><tr><th className="p-4">Famille</th><th className="p-4">Références</th><th className="p-4">Épaisseurs</th><th className="p-4" /></tr></thead>
            <tbody>
              {byFam.map((f) => (
                <tr key={f.fam} className="border-t border-black/5">
                  <td className="p-4 font-semibold">{f.label}</td>
                  <td className="p-4">{f.count}</td>
                  <td className="p-4">{num(f.min, 2)} à {num(f.max, 2)} mm</td>
                  <td className="p-4 text-right"><Link className="font-semibold text-orange" href={`/matieres#${f.fam}`}>Détail →</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-black/50">Seules les références validées par l&apos;atelier sont commandables en ligne ; les autres sont disponibles sur demande.</p>
      </Section>
      <Section eyebrow="Préparer son fichier" title="Les règles d'un DXF fabricable">
        <ul className="grid gap-4 md:grid-cols-2">
          {[
            "Échelle 1:1, unités renseignées (millimètres recommandés).",
            "Contours fermés : un contour ouvert empêche de détacher la pièce.",
            "Aucun doublon ni chevauchement de tracés.",
            "Textes convertis en contours, détails pas plus fins que l'épaisseur pour les métaux.",
            "Gravure sur un calque nommé « GRAVURE ».",
            "Une pièce par fichier, ou plusieurs pièces séparées pour un même devis.",
          ].map((r) => <li key={r} className="card p-5 text-black/75">{r}</li>)}
        </ul>
      </Section>
    </>
  );
}
