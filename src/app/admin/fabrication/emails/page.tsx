export const dynamic = "force-dynamic";
import Link from "next/link";
import { adminInbound, moduleAvailable } from "@/lib/fulfillment/queries";
import { NeedsDatabase } from "@/components/page-hero";
import { fmtDateTime } from "@/components/fabrication/ui";
import { FabTabs } from "../tabs";
import { INBOUND_LABEL } from "@/lib/fulfillment/labels";

const TONE: Record<string, string> = { commande_creee: "bg-kaki/15 text-kaki-dark", doublon: "bg-black/5 text-black/65", rejete: "bg-black/5 text-black/65" };

export default async function Page({ searchParams }: { searchParams: Promise<{ statut?: string }> }) {
  if (!moduleAvailable()) return <NeedsDatabase what="Commandes reçues par e-mail" />;
  const { statut } = await searchParams;
  const list = await adminInbound(statut && statut in INBOUND_LABEL ? statut : undefined);
  return (
    <div>
      <FabTabs active="emails" />
      <p className="max-w-[70ch] text-sm text-black/70">Chaque message est conservé avec ses pièces jointes. Aucune production ne démarre à la réception : une commande créée reste « à valider » tant qu&apos;un opérateur ne l&apos;a pas acceptée.</p>
      <nav aria-label="Filtrer" className="mt-4 flex gap-2 overflow-x-auto pb-1 text-sm"><Link href="/admin/fabrication/emails" className={`whitespace-nowrap rounded-full px-3 py-1.5 ${!statut ? "bg-anthracite text-cream" : "bg-white"}`}>Tous</Link>{Object.entries(INBOUND_LABEL).map(([k, l]) => <Link key={k} href={`/admin/fabrication/emails?statut=${k}`} className={`whitespace-nowrap rounded-full px-3 py-1.5 ${statut === k ? "bg-anthracite text-cream" : "bg-white"}`}>{l}</Link>)}</nav>
      {!list.length ? <p className="mt-6 rounded-2xl border border-dashed border-black/15 p-8 text-center text-black/65">Aucun message.</p> :
        <ul className="mt-4 divide-y divide-black/10 rounded-2xl border border-black/10 bg-white">{list.map((m) => (
          <li key={m.id as string}><Link href={`/admin/fabrication/emails/${m.id}`} className="grid gap-1 px-4 py-3 hover:bg-sand/40 sm:grid-cols-[1fr_auto] sm:items-center">
            <span className="min-w-0"><span className="block truncate font-semibold">{(m.subject as string) || "(sans objet)"}</span><span className="block truncate text-xs text-black/65">{m.from_address as string} · {(m.companies as { legal_name: string } | null)?.legal_name ?? "partenaire non identifié"} · {fmtDateTime(m.received_at as string)}{m.confidence != null ? ` · confiance ${Math.round(Number(m.confidence) * 100)} %` : ""}</span></span>
            <span className={`w-fit whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold ${TONE[m.status as string] ?? "bg-orange/15 text-orange-dark"}`}>{INBOUND_LABEL[m.status as string] ?? (m.status as string)}</span>
          </Link></li>))}</ul>}
    </div>
  );
}
