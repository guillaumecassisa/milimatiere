export const revalidate = 60;
import type { Metadata } from "next";
import { withSeo } from "@/lib/seo/meta";
import { PageHero } from "@/components/page-hero";
import { hasDatabase } from "@/lib/data/mode";
import { db } from "@/lib/data/repo";
import { Personalizer } from "./personalizer";

const baseMetadata: Metadata = { title: { absolute: "Boutique : plaques et objets gravés au laser | Milimatiere" }, description: "Plaques professionnelles, signalétique, lettres découpées, cadeaux et décoration : des créations en gravure et découpe laser à personnaliser en ligne.", alternates: { canonical: "/boutique" } };
export const generateMetadata = () => withSeo("/boutique", baseMetadata);

const CATS = ["Cadeaux personnalisés", "Porte-clés", "Objets décoratifs", "Signalétique", "Plaques professionnelles", "Lettres découpées", "Décoration murale", "Mariage", "Naissance", "Trophées", "Objets publicitaires", "Accessoires"];

export default async function BoutiquePage() {
  let products: { slug: string; name: string; category: string; description: string | null }[] = [];
  if (hasDatabase()) {
    const { data } = await db().from("shop_products").select("slug, name, category, description").eq("active", true);
    products = data ?? [];
  }
  return (
    <>
      <PageHero eyebrow="Boutique" title="Des créations prêtes à personnaliser." text="Choisissez un modèle, adaptez le texte, la matière et les dimensions : la pièce est fabriquée pour vous." cta={false} />
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="flex flex-wrap gap-2">
          {CATS.map((c) => {
            const n = products.filter((p) => p.category === c).length;
            return <span key={c} className={`rounded-full border px-4 py-2 text-sm ${n ? "border-kaki bg-white font-semibold" : "border-black/10 text-black/65"}`}>{c}{n ? ` (${n})` : ""}</span>;
          })}
        </div>
        {products.length === 0 && <p className="mt-4 text-sm text-black/65">Le catalogue de la boutique se remplit depuis l&apos;administration. En attendant, essayez le personnaliseur ci-dessous.</p>}
        <div className="mt-10"><Personalizer /></div>
      </div>
    </>
  );
}
