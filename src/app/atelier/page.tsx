export const revalidate = 60;
import type { Metadata } from "next";
import { withSeo } from "@/lib/seo/meta";
import { PageHero, Section } from "@/components/page-hero";
import { getMachines } from "@/lib/data/repo";

const baseMetadata: Metadata = { title: { absolute: "L'atelier de découpe laser CO2 et fibre | Milimatiere" }, description: "L'atelier Milimatiere : lasers CO2 et fibre, contrôle technique des fichiers, nesting, finitions et contrôle qualité pour vos pièces découpées sur mesure.", alternates: { canonical: "/atelier" } };
export const generateMetadata = () => withSeo("/atelier", baseMetadata);

export default async function AtelierPage() {
  const machines = (await getMachines()).filter((m) => !m.subcontracted);
  return (
    <>
      <PageHero eyebrow="L'atelier" title="Là où vos fichiers deviennent matière." text="Préparation, découpe, gravure, finitions, contrôle qualité et emballage : chaque étape est réalisée et tracée à l'atelier." cta={false} />
      <Section eyebrow="Parc machines" title="Nos machines">
        <div className="grid gap-5 md:grid-cols-2">
          {machines.map((m) => (
            <div key={m.id} className="tex-steel rounded-3xl p-8 text-cream">
              <p className="eyebrow text-orange">{m.technology === "co2" ? "Laser CO2" : "Laser fibre"}</p>
              <h3 className="mt-2 text-2xl font-bold">{m.name}</h3>
              <p className="mt-3 text-cream/75">Zone utile {m.bedW} × {m.bedH} mm</p>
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
      <Section eyebrow="En images" title="L'atelier en photos">
        <div className="grid gap-4 sm:grid-cols-3">
          {["Machines", "Matières", "Pièces finies"].map((t) => (
            <div key={t} className="grid aspect-[4/3] place-items-center rounded-2xl border border-dashed border-kaki/30 bg-white text-sm text-black/65">Photo « {t} » — à ajouter depuis l&apos;administration</div>
          ))}
        </div>
      </Section>
    </>
  );
}
