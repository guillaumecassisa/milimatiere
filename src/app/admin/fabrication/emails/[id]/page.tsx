export const dynamic = "force-dynamic";
import Link from "next/link";
import { notFound } from "next/navigation";
import { adminInboundOne, adminPartners, moduleAvailable, localDemo } from "@/lib/fulfillment/queries";
import { NeedsDatabase } from "@/components/page-hero";
import { fmtDateTime } from "@/components/fabrication/ui";
import { EMPTY_RECIPIENT, type Extraction } from "@/lib/fulfillment/types";
import { INBOUND_LABEL } from "@/lib/fulfillment/labels";
import { EmailReview } from "./email-review";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  if (!moduleAvailable()) return <NeedsDatabase what="Commande reçue par e-mail" />;
  const { id } = await params;
  const m = await adminInboundOne(id);
  if (!m) notFound();
  const partners = await adminPartners();
  const ex = (m.extraction as Extraction | null) ?? { external_ref: null, items: [{ sku: "", quantity: 1, personalization: {} }], recipient: EMPTY_RECIPIENT, shipping_method: null, notes: null };
  const atts = (m.attachments as { name: string; path: string | null; accepted: boolean; reason?: string; size: number }[]) ?? [];
  return (
    <div className="space-y-6">
      <Link href="/admin/fabrication/emails" className="text-sm text-black/65 hover:text-orange">← Commandes reçues par e-mail</Link>
      <div><h1 className="text-2xl font-bold">{(m.subject as string) || "(sans objet)"}</h1>
        <p className="mt-1 text-sm text-black/65">{m.from_address as string} · {fmtDateTime(m.received_at as string)} · {INBOUND_LABEL[m.status as string]}{m.parser ? ` · modèle ${m.parser}` : ""}{m.confidence != null ? ` · confiance ${Math.round(Number(m.confidence) * 100)} %` : ""}</p>
        {m.order_id && <Link href={`/admin/fabrication/commandes/${m.order_id}`} className="mt-2 inline-block text-sm font-semibold text-orange">Voir la commande créée</Link>}
      </div>
      {(m.anomalies as { message: string }[])?.length > 0 && <ul className="space-y-1 rounded-xl bg-orange/10 px-4 py-3 text-sm text-orange-dark">{(m.anomalies as { code: string; message: string }[]).map((a) => <li key={a.code + a.message}>{a.message}</li>)}</ul>}
      <div className="grid gap-6 xl:grid-cols-2">
        <section className="space-y-4"><h2 className="font-bold">Message original</h2>
          <pre className="max-h-[32rem] overflow-auto whitespace-pre-wrap rounded-2xl border border-black/10 bg-white p-4 text-xs leading-relaxed">{m.text_body as string}</pre>
          <p className="text-xs text-black/65">Affiché en texte brut : aucun contenu du message n&apos;est interprété ni exécuté.</p>
          {atts.length > 0 && <div><h3 className="text-sm font-bold">Pièces jointes</h3><ul className="mt-1 space-y-1 text-sm">{atts.map((a) => <li key={a.name}>{a.accepted && a.path ? <a href={`/api/espace-pro/fichier?path=${encodeURIComponent(a.path)}`} className="font-semibold text-orange">{a.name}</a> : <span>{a.name} <span className="text-orange-dark">refusée : {a.reason}</span></span>}</li>)}</ul></div>}
        </section>
        <EmailReview id={m.id as string} status={m.status as string} extraction={ex} companyId={(m.company_id as string) ?? null} partners={partners.map((p) => ({ id: p.company_id as string, name: (p.companies as { legal_name: string }).legal_name }))} hasOrder={!!m.order_id} demo={localDemo()} />
      </div>
    </div>
  );
}
