export const revalidate = 60;
import { seoMeta } from "@/lib/seo/meta";
import { PageHero } from "@/components/page-hero";
import { getCatalog } from "@/lib/data/repo";
import { FAMILY_LABELS } from "@/lib/catalog/seed";
import { MaterialBrowser } from "./browser";

export const generateMetadata = () => seoMeta("/matieres", { title: "Banque de matières — bois, métaux, plastiques pour la découpe laser | Milimatiere", description: "Catalogue des matières pour la découpe et la gravure laser : bois massifs, contreplaqués, MDF, aciers, inox, aluminiums, PMMA, acryliques et plus." });

export default async function MatieresPage() {
  const { materials, source } = await getCatalog();
  const pub = materials.map((m) => ({
    id: m.id, name: m.name, family: m.family, subfamily: m.subfamily, grade: m.grade, color: m.color, finish: m.finish, density: m.density,
    description: m.description, operations: m.operations, technologies: m.technologies, active: m.active, isDemo: m.isDemo,
    thicknesses: m.thicknesses.map((t) => t.thickness),
  }));
  return (
    <>
      <PageHero eyebrow="Banque de matières" title="Choisissez la matière, nous maîtrisons la coupe." text="Familles, nuances, couleurs, épaisseurs et finitions. Les références marquées « commandable » sont validées par l'atelier ; les autres sont disponibles sur demande." />
      <MaterialBrowser materials={pub} families={FAMILY_LABELS} demo={source === "demo"} />
    </>
  );
}
