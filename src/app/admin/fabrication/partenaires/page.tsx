export const dynamic = "force-dynamic";
import { adminPartners, adminProductsToReview, moduleAvailable, localDemo } from "@/lib/fulfillment/queries";
import { inboundAddress } from "@/lib/fulfillment/server";
import { NeedsDatabase } from "@/components/page-hero";
import { ProductBadge, fmtDate } from "@/components/fabrication/ui";
import { FabTabs } from "../tabs";
import { PartnerForm, ProductReview } from "./forms";

export default async function Page() {
  if (!moduleAvailable()) return <NeedsDatabase what="Partenaires" />;
  const [partners, products] = await Promise.all([adminPartners(), adminProductsToReview()]);
  const demo = localDemo();
  return (
    <div className="space-y-10">
      <FabTabs active="partenaires" />
      <section><h2 className="text-xl font-bold">Partenaires</h2>
        {!partners.length ? <p className="mt-3 text-sm text-black/65">Aucun partenaire inscrit.</p> :
          <ul className="mt-3 space-y-3">{partners.map((p) => (
            <li key={p.company_id as string} className="card p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2"><p className="font-display text-lg font-bold">{(p.companies as { legal_name: string }).legal_name}{p.shop_name ? ` · ${p.shop_name}` : ""}</p><span className="text-xs text-black/65">inscrit le {fmtDate(p.created_at as string)}{(p.companies as { siret: string | null }).siret ? ` · SIRET ${(p.companies as { siret: string }).siret}` : ""}</span></div>
              <p className="mt-1 text-sm text-black/70">{(p.platforms as string[]).join(", ") || "plateforme non précisée"}{p.shop_url ? <> · <a href={p.shop_url as string} target="_blank" rel="noopener noreferrer" className="text-orange">boutique</a></> : null} · adresse de transfert : <span className="font-mono">{inboundAddress(p.inbound_token as string) ?? p.inbound_token as string}</span> · expéditeurs autorisés : {(p.authorized_senders as string[]).join(", ") || "aucun"}</p>
              <PartnerForm p={{ company_id: p.company_id as string, status: p.status as string, auto_validate: !!p.auto_validate, auto_max_amount: (p.auto_max_amount as number) ?? null, auto_max_qty: (p.auto_max_qty as number) ?? null, notes: (p.notes as string) ?? "" }} demo={demo} />
            </li>))}</ul>}
      </section>
      <section><h2 className="text-xl font-bold">Références à étudier et catalogues</h2>
        <p className="mt-1 max-w-[62ch] text-sm text-black/70">Fixez le tarif par palier, les coûts de personnalisation, de préparation et de conditionnement, puis activez la référence. Les coûts internes et le simulateur restent invisibles pour le partenaire.</p>
        {!products.length ? <p className="mt-3 text-sm text-black/65">Aucune référence soumise.</p> :
          <ul className="mt-4 space-y-4">{products.map((p) => (
            <li key={p.id as string} className="card p-5">
              <div className="flex flex-wrap items-center gap-3"><span className="font-mono text-sm">{p.sku as string}</span><span className="font-bold">{p.name as string}</span><ProductBadge status={p.status as string} /><span className="text-sm text-black/65">{(p.companies as { legal_name: string }).legal_name}</span></div>
              <p className="mt-1 text-sm text-black/70">{[p.process, p.material, p.thickness, p.dimensions].filter(Boolean).join(" · ")}{(p.personalization_fields as { label: string }[]).length ? ` · personnalisation : ${(p.personalization_fields as { label: string }[]).map((f) => f.label).join(", ")}` : ""}</p>
              {(p.files as { id: string; kind: string; version: number; name: string; path: string }[] | undefined)?.length ? <p className="mt-1 text-sm">Fichiers : {(p.files as { id: string; kind: string; version: number; name: string; path: string }[]).map((f) => <a key={f.id} href={`/api/espace-pro/fichier?path=${encodeURIComponent(f.path)}`} className="mr-2 text-orange">{f.kind} v{f.version}</a>)}</p> : null}
              <ProductReview p={{ id: p.id as string, status: p.status as string, price_tiers: p.price_tiers as { min: number; unit_ht: number }[], personalization_ht: Number(p.personalization_ht), preparation_ht: Number(p.preparation_ht), packaging_ht: Number(p.packaging_ht), lead_days_estimate: (p.lead_days_estimate as number) ?? null, costs: (Array.isArray(p.costs) ? p.costs[0] : p.costs) as Record<string, number> | null }} demo={demo} />
            </li>))}</ul>}
      </section>
    </div>
  );
}
