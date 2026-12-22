import Link from "next/link";
import { espaceContext } from "@/lib/fulfillment/queries";
import { ProductForm } from "../product-form";

export default async function Page() {
  const ctx = (await espaceContext())!;
  return (
    <div>
      <Link href="/espace-pro/catalogue" className="text-sm text-black/65 hover:text-orange">← Catalogue</Link>
      <h1 className="mb-6 mt-2 text-3xl font-bold sm:text-4xl">Ajouter un produit</h1>
      <ProductForm demo={ctx.demo} />
    </div>
  );
}
