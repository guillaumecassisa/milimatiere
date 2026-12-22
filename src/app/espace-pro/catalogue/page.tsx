import Link from "next/link";
import { espaceContext, partnerProducts, skuMappings } from "@/lib/fulfillment/queries";
import { ProductBadge } from "@/components/fabrication/ui";
import { eur } from "@/lib/format";
import { SkuMapper } from "./sku-mapper";

export default async function Page() {
  const ctx = (await espaceContext())!;
  const [products, maps] = await Promise.all([partnerProducts(ctx.companyId!), skuMappings(ctx.companyId!)]);
  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-3xl font-bold sm:text-4xl">Catalogue privé</h1><p className="mt-2 max-w-[60ch] text-black/70">Vos références restent privées et ne servent qu&apos;à vos commandes. Parcours : brouillon, soumis, étude, devis, prototype éventuel, validé, actif.</p></div><Link href="/espace-pro/catalogue/nouveau" className="btn btn-orange btn-sm">Ajouter un produit</Link></div>
      {!products.length ? <p className="rounded-2xl border border-dashed border-black/15 p-8 text-center text-black/65">Votre catalogue est vide. Ajoutez votre premier produit pour le faire étudier par l&apos;atelier.</p> :
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{products.map((p) => (
          <li key={p.id}><Link href={`/espace-pro/catalogue/${p.id}`} className="card block h-full p-5 hover:border-anthracite">
            <div className="flex items-start justify-between gap-2"><span className="font-mono text-sm">{p.sku}</span><ProductBadge status={p.status} /></div>
            <p className="mt-2 font-display text-lg font-bold">{p.name}</p>
            <p className="mt-1 text-sm text-black/65">{[p.material, p.thickness, p.dimensions].filter(Boolean).join(" · ") || "Caractéristiques à préciser"}</p>
            <p className="mt-3 text-sm">{p.price_tiers.length ? `À partir de ${eur(Math.min(...p.price_tiers.map((t) => t.unit_ht)))} HT / pièce` : "Tarif après étude"}</p>
          </Link></li>))}</ul>}
      <section aria-labelledby="sku"><h2 id="sku" className="text-xl font-bold">Correspondance des SKU de votre boutique</h2>
        <p className="mt-1 max-w-[60ch] text-sm text-black/70">Si votre boutique utilise d&apos;autres SKU que votre catalogue Milimatiere, associez-les ici : les commandes reçues par e-mail ou CSV seront rapprochées automatiquement.</p>
        <SkuMapper maps={maps.map((m) => ({ shop_sku: m.shop_sku as string, product_id: m.product_id as string, platform: (m.platform as string) ?? null }))} products={products.filter((p) => p.status !== "archive").map((p) => ({ id: p.id, label: `${p.sku} · ${p.name}` }))} demo={ctx.demo} />
      </section>
    </div>
  );
}
