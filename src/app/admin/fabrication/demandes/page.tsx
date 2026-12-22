export const dynamic = "force-dynamic";
import { adminRequests, moduleAvailable, localDemo } from "@/lib/fulfillment/queries";
import { NeedsDatabase } from "@/components/page-hero";
import { fmtDate } from "@/components/fabrication/ui";
import { FabTabs } from "../tabs";
import { RequestStatus } from "./request-status";

const TYPE: Record<string, string> = { renfort: "Renfort urgent", regulier: "Production régulière", nouveau: "Nouveau produit" };

export default async function Page() {
  if (!moduleAvailable()) return <NeedsDatabase what="Demandes de devis" />;
  const list = await adminRequests();
  return (
    <div>
      <FabTabs active="demandes" />
      {!list.length ? <p className="rounded-2xl border border-dashed border-black/15 p-8 text-center text-black/65">Aucune demande.</p> :
        <ul className="space-y-4">{list.map((r) => (
          <li key={r.id as string} className="card p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2"><p className="font-bold">{r.number as string} · {r.contact_name as string}{r.company_name ? ` · ${r.company_name}` : ""}{r.shop_name ? ` (${r.shop_name})` : ""}</p><span className="text-xs text-black/65">{fmtDate(r.created_at as string)}</span></div>
            <p className="mt-1 text-sm"><a href={`mailto:${r.email}`} className="text-orange">{r.email as string}</a>{r.phone ? ` · ${r.phone}` : ""}{r.platform ? ` · ${r.platform}` : ""}</p>
            <p className="mt-2 text-sm text-black/75">{TYPE[r.project_type as string]}{r.material ? ` · ${r.material}` : ""}{r.quantity ? ` · ${r.quantity} pièces` : ""}{r.monthly_volume ? ` · ${r.monthly_volume} / mois` : ""}{r.prototype ? " · prototype demandé" : ""}</p>
            {r.message && <p className="mt-2 max-w-[70ch] text-sm text-black/70">{r.message as string}</p>}
            {(r.files as { name: string; path: string }[])?.length > 0 && <p className="mt-2 text-sm">Fichiers : {(r.files as { name: string; path: string }[]).map((f) => <a key={f.path} href={`/api/espace-pro/fichier?path=${encodeURIComponent(f.path)}`} className="mr-2 text-orange">{f.name}</a>)}</p>}
            <RequestStatus id={r.id as string} status={r.status as string} notes={(r.notes as string) ?? ""} demo={localDemo()} />
          </li>))}</ul>}
    </div>
  );
}
