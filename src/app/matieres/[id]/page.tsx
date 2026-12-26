import type { Metadata } from "next";
import { withSeo } from "@/lib/seo/meta";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCatalog } from "@/lib/data/repo";
import { FAMILY_LABELS } from "@/lib/catalog/seed";
import { MaterialSwatch } from "@/components/illustrations";
import { num } from "@/lib/format";
import { JsonLd, serviceJsonLd, breadcrumbJsonLd } from "@/components/json-ld";
import { publishedBySlug } from "@/lib/seo/published";
import { PublishedArticle } from "@/components/published-article";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const { materials } = await getCatalog();
  const m = materials.find((x) => x.id === id);
  const extra = m ? await publishedBySlug(`/matieres/${m.id}`, "landing") : null;
  if (m && extra) return { title: { absolute: extra.title }, description: extra.meta_description, alternates: { canonical: `/matieres/${m.id}` } };
  return m ? withSeo(`/matieres/${m.id}`, { title: `Découpe laser ${m.name} sur mesure`, description: `${m.name} pour la découpe et la gravure laser : ${m.thicknesses.length} épaisseurs de ${m.thicknesses[0]?.thickness} à ${m.thicknesses[m.thicknesses.length - 1]?.thickness} mm, ${m.sourcing === "sous-traitance" ? "étude et devis ferme à partir de votre plan" : "tolérances et devis en ligne instantané"}.`, alternates: { canonical: `/matieres/${m.id}` } }) : {};
}

export default async function MaterialPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { materials } = await getCatalog();
  const m = materials.find((x) => x.id === id);
  if (!m) notFound();
  const extra = await publishedBySlug(`/matieres/${m.id}`, "landing");
  const sub = m.sourcing === "sous-traitance";
  const metalLabel: Record<string, string> = { inox: "inox", acier: "acier", aluminium: "aluminium" };
  const quoteHref = metalLabel[m.family] ? `/devis-metal?matiere=${metalLabel[m.family]}` : `/contact?sujet=devis&matiere=${m.id}`;
  const kind = ["acier", "inox", "aluminium", "autres-metaux"].includes(m.family) ? "metal" : m.family === "plastiques" ? "plastique" : m.family === "autres" ? "autres" : "bois";
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <JsonLd data={[serviceJsonLd(`Découpe laser ${m.name}`, m.description, `/matieres/${m.id}`), breadcrumbJsonLd([["Accueil", "/"], ["Matières", "/matieres"], [m.name, `/matieres/${m.id}`]])]} />
      <Link href="/matieres" className="text-sm text-black/65 hover:text-orange">← Banque de matières</Link>
      <div className="mt-6 grid gap-10 lg:grid-cols-2">
        <div className="h-72 overflow-hidden rounded-3xl lg:h-full"><MaterialSwatch kind={kind} /></div>
        <div>
          <h1 className="text-4xl font-bold sm:text-5xl">{m.name}</h1>
          <p className="mt-2 text-black/65">{FAMILY_LABELS[m.family]} · {m.subfamily}</p>
          <span className={`mt-4 inline-block rounded-full px-3 py-1 text-xs font-bold ${m.active && !sub ? "bg-kaki text-cream" : "bg-sand"}`}>{sub ? "Étude sur devis" : m.active ? "Commandable en ligne" : "Disponible sur demande"}</span>
          <p className="mt-5 text-lg text-black/70">{m.description}</p>
          <dl className="mt-6 grid grid-cols-2 gap-3 text-sm">
            {[
              ["Nuance", m.grade ?? "—"], ["Couleur", m.color ?? "—"], ["Finition", m.finish ?? "—"], ["Masse volumique", `${num(m.density, 0)} kg/m³`],
              ["Opérations", m.operations.map((o) => (o === "cut" ? "découpe" : "gravure")).join(", ")], ["Technologie", m.technologies.map((t) => (t === "co2" ? "laser CO2" : "laser fibre")).join(", ")],
            ].map(([k, v]) => <div key={k} className="rounded-xl bg-white p-3"><dt className="text-black/65">{k}</dt><dd className="font-semibold">{v}</dd></div>)}
          </dl>
          <h2 className="mt-8 text-xl font-bold">{sub ? "Épaisseurs étudiées sur devis" : "Épaisseurs"}</h2>
          {sub && <p className="mt-1 text-sm text-black/65">Indicatives : la faisabilité, l&apos;épaisseur et la tolérance sont confirmées à l&apos;étude de votre plan.</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            {m.thicknesses.map((t) => <span key={t.id} className="rounded-lg border border-black/10 bg-white px-3 py-1.5 text-sm font-semibold">{num(t.thickness, 2)} mm {!sub && <span className="font-normal text-black/65">±{num(t.tolerance, 2)}</span>}</span>)}
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            {m.active && !sub ? <Link href="/devis" className="btn btn-orange">Devis avec cette matière</Link> : <Link href={quoteHref} className="btn btn-orange">Demander un devis</Link>}
          </div>
          {m.isDemo && <p className="mt-4 text-xs text-orange-dark">Paramètres de démonstration en attente de validation.</p>}
        </div>
      </div>
      {extra && <PublishedArticle c={extra} crumbs={[["Accueil", "/"], ["Matières", "/matieres"], [m.name, `/matieres/${m.id}`]]} showHeader={false} />}
    </div>
  );
}
