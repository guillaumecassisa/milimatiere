import Link from "next/link";
import { espaceContext, partnerProducts } from "@/lib/fulfillment/queries";
import { OrderForm } from "./order-form";

export default async function Page() {
  const ctx = (await espaceContext())!;
  const products = (await partnerProducts(ctx.companyId!)).filter((p) => p.status === "actif");
  return (
    <div>
      <Link href="/espace-pro/commandes" className="text-sm text-black/65 hover:text-orange">← Commandes</Link>
      <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Nouvelle commande</h1>
      {ctx.partner!.status !== "actif" ? <p className="mt-6 text-black/70">Les commandes s&apos;ouvrent une fois votre espace validé par l&apos;atelier.</p>
        : !products.length ? <p className="mt-6 rounded-2xl border border-dashed border-black/15 p-8 text-black/70">Aucune référence active dans votre catalogue. <Link href="/espace-pro/catalogue/nouveau" className="font-semibold text-orange">Ajoutez un produit</Link> : il pourra être commandé après validation par l&apos;atelier.</p>
        : <OrderForm products={products.map((p) => ({ id: p.id, sku: p.sku, name: p.name, variants: p.variants, fields: p.personalization_fields, tiers: p.price_tiers, perso: Number(p.personalization_ht), prep: Number(p.preparation_ht), pack: Number(p.packaging_ht), lead: p.lead_days_estimate }))} demo={ctx.demo} />}
    </div>
  );
}
