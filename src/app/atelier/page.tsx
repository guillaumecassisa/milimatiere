export const revalidate = 60;
import type { Metadata } from "next";
import { withSeo } from "@/lib/seo/meta";
import { PageHero, Section } from "@/components/page-hero";
import { getMachines } from "@/lib/data/repo";

const baseMetadata: Metadata = { title: { absolute: "L'atelier de découpe et gravure laser bois à Mallemort | Milimatiere" }, description: "L'atelier Milimatiere à Mallemort : découpe et gravure laser CO2 du tilleul et des bois massifs de 1 à 4 mm, contrôle des fichiers et contrôle qualité avant expédition.", alternates: { canonical: "/atelier" } };
export const generateMetadata = () => withSeo("/atelier", baseMetadata);

export default async function AtelierPage() {
  const machines = (await getMachines()).filter((m) => !m.subcontracted);
  return (
    <>
      <PageHero eyebrow="L'atelier" title="Là où vos fichiers deviennent matière." text="À Mallemort, dans les Bouches-du-Rhône : découpe et gravure laser du tilleul et des bois massifs de 1 à 4 mm, jusqu'au format A3. Les autres matières sont réalisées sur devis." cta={false} />
      <Section eyebrow="Parc machines" title="Nos machines">
        <div className="grid gap-5 md:grid-cols-2">
          {machines.map((m) => (
            <div key={m.id} className="tex-steel rounded-3xl p-8 text-cream">
              <p className="eyebrow text-orange">{m.technology === "co2" ? "Laser CO2" : "Laser fibre"}</p>
              <h3 className="mt-2 text-2xl font-bold">Découpe et gravure du bois</h3>
              <p className="mt-3 text-cream/75">Format de travail : {m.bedW} × {m.bedH} mm (A3)</p>
              {m.isDemo && <p className="mt-4 text-xs text-orange">Fiche de démonstration : caractéristiques réelles à renseigner dans l&apos;administration.</p>}
            </div>
          ))}
        </div>
      </Section>
      <Section eyebrow="Méthode" title="Notre processus de fabrication">
        <ol className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
          {["Contrôle technique du fichier", "Préparation et nesting", "Découpe ou gravure", "Finitions", "Contrôle qualité", "Emballage et expédition"].map((s, i) => (
            <li key={s} className="card p-5"><span className="font-display text-3xl font-bold text-orange">{String(i + 1).padStart(2, "0")}</span><p className="mt-2 text-sm font-semibold">{s}</p></li>
          ))}
        </ol>
      </Section>
      {/* galerie photo : affichée seulement avec de vraies photos de l'atelier */}
    </>
  );
}
