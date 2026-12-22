import Link from "next/link";
import { notFound } from "next/navigation";
import { espaceContext, partnerProducts } from "@/lib/fulfillment/queries";
import { ProductBadge, fmtDate } from "@/components/fabrication/ui";
import { ActionButton } from "@/components/fabrication/client";
import { eur } from "@/lib/format";
import { ProductForm, FileUpload } from "../product-form";

const KIND: Record<string, string> = { production: "Production", photo_prototype: "Photo de prototype", source: "Source" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = (await espaceContext())!;
  const p = (await partnerProducts(ctx.companyId!)).find((x) => x.id === id);
  if (!p) notFound();
  return (
    <div className="space-y-10">
      <div><Link href="/espace-pro/catalogue" className="text-sm text-black/65 hover:text-orange">← Catalogue</Link>
        <div className="mt-2 flex flex-wrap items-center gap-3"><h1 className="text-3xl font-bold">{p.name}</h1><ProductBadge status={p.status} /></div>
        <p className="mt-1 font-mono text-sm text-black/65">{p.sku}</p>
      </div>
      {p.status === "brouillon" && <div className="card flex flex-wrap items-center justify-between gap-4 p-5"><p className="max-w-[60ch] text-sm">Quand la fiche et les fichiers sont prêts, soumettez la référence : l&apos;atelier étudie la faisabilité et vous propose un tarif.</p><ActionButton url="/api/espace-pro/produits" body={{ action: "submit", id: p.id }} label="Soumettre à l'atelier" className="btn btn-orange btn-sm" /></div>}
      <section aria-labelledby="tarif" className="card p-5"><h2 id="tarif" className="font-bold">Tarif convenu</h2>
        {p.price_tiers.length ? <><table className="mt-3 text-sm"><thead><tr className="text-left text-black/65"><th className="pr-6 font-normal">À partir de</th><th className="font-normal">Prix unitaire HT</th></tr></thead><tbody>{[...p.price_tiers].sort((a, b) => a.min - b.min).map((t) => <tr key={t.min}><td className="tabular pr-6">{t.min} pièce{t.min > 1 ? "s" : ""}</td><td className="tabular">{eur(t.unit_ht)}</td></tr>)}</tbody></table>
          <p className="mt-3 text-sm text-black/70">Personnalisation : {eur(Number(p.personalization_ht))} / pièce · préparation : {eur(Number(p.preparation_ht))} / ligne · conditionnement : {eur(Number(p.packaging_ht))} / colis{p.lead_days_estimate ? ` · délai estimé : ${p.lead_days_estimate} jours ouvrés` : ""}</p></>
          : <p className="mt-2 text-sm text-black/65">Le tarif sera renseigné par l&apos;atelier après étude de la référence.</p>}
      </section>
      <section aria-labelledby="fichiers"><h2 id="fichiers" className="text-xl font-bold">Fichiers (versions)</h2>
        {p.files?.length ? <ul className="mt-3 divide-y divide-black/10 rounded-2xl border border-black/10 bg-white text-sm">{[...p.files].sort((a, b) => (a.kind + b.version).localeCompare(b.kind + a.version)).map((f) => <li key={f.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5"><span><span className="font-semibold">{KIND[f.kind]} v{f.version}</span> · {f.name} · {fmtDate(f.created_at)}{f.validated && <span className="ml-2 rounded-full bg-kaki/15 px-2 text-xs font-bold text-kaki-dark">validé</span>}</span><a href={`/api/espace-pro/fichier?path=${encodeURIComponent(f.path)}`} className="font-semibold text-orange">Télécharger</a></li>)}</ul> : <p className="mt-2 text-sm text-black/65">Aucun fichier pour l&apos;instant.</p>}
        <div className="mt-4"><FileUpload productId={p.id} demo={ctx.demo} /></div>
      </section>
      <section aria-labelledby="fiche"><h2 id="fiche" className="mb-4 text-xl font-bold">Fiche produit</h2><ProductForm init={p} demo={ctx.demo} /></section>
      {p.status !== "archive" && <ActionButton url="/api/espace-pro/produits" body={{ action: "archive", id: p.id }} label="Archiver la référence" confirm="Archiver cette référence ? Elle ne pourra plus être commandée." className="btn btn-ghost btn-sm" />}
    </div>
  );
}
