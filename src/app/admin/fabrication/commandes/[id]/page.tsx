export const dynamic = "force-dynamic";
import Link from "next/link";
import { notFound } from "next/navigation";
import { partnerOrder, moduleAvailable, localDemo } from "@/lib/fulfillment/queries";
import { NeedsDatabase } from "@/components/page-hero";
import { StatusBadge, fmtDate, fmtDateTime, SOURCE_LABEL } from "@/components/fabrication/ui";
import { STATUS_LABELS, TRANSITIONS, type FulfillmentStatus } from "@/lib/fulfillment/types";
import { eur } from "@/lib/format";
import { OrderActions } from "./order-actions";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  if (!moduleAvailable()) return <NeedsDatabase what="Fabrication à la demande" />;
  const { id } = await params;
  const res = await partnerOrder(null, id, true);
  if (!res) notFound();
  const { order: o, events, sav, qc } = res;
  const r = o.recipient ?? {};
  return (
    <div className="space-y-6">
      <Link href="/admin/fabrication" className="text-sm text-black/65 hover:text-orange">← Production</Link>
      <div className="flex flex-wrap items-center gap-3"><h1 className="text-2xl font-bold">{o.number}</h1><StatusBadge status={o.status} /><span className="text-sm text-black/65">{o.companies?.trade_name ?? o.companies?.legal_name} · {SOURCE_LABEL[o.source]} · {fmtDate(o.created_at)}{o.external_ref ? ` · boutique ${o.external_ref}` : ""}</span></div>
      {o.status_reason && <p className="rounded-xl bg-orange/10 px-4 py-3 text-sm text-orange-dark">{o.status_reason}</p>}
      <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
        <div className="space-y-6">
          <section className="card p-5"><h2 className="font-bold">Fiche de fabrication</h2>
            <table className="mt-3 w-full text-sm"><thead className="text-left text-black/65"><tr><th className="pb-2 font-normal">Article</th><th className="pb-2 font-normal">Qté</th><th className="pb-2 font-normal">Personnalisation</th><th className="pb-2 text-right font-normal">HT</th></tr></thead>
              <tbody>{o.items?.map((i) => <tr key={i.id} className="border-t border-black/5 align-top"><td className="py-2"><span className="font-semibold">{i.name ?? i.sku}</span><span className="block font-mono text-xs text-black/65">{i.sku}{i.variant ? ` · ${i.variant}` : ""}</span></td><td className="tabular py-2">{i.quantity}</td><td className="py-2">{Object.entries(i.personalization ?? {}).map(([k, v]) => <span key={k} className="block">« {v} » <span className="text-xs text-black/65">{k}</span></span>)}{!Object.keys(i.personalization ?? {}).length && "—"}</td><td className="tabular py-2 text-right">{i.line_ht != null ? eur(Number(i.line_ht)) : "—"}</td></tr>)}</tbody></table>
            <p className="mt-3 text-sm">Pièces et conditionnement : <span className="tabular font-semibold">{eur(Number(o.parts_ht))} HT</span> · livraison : {o.shipping_ht != null ? eur(Number(o.shipping_ht)) : "à saisir"}{o.total_ttc != null ? ` · total ${eur(Number(o.total_ttc))} TTC` : ""}</p>
            {o.instructions && <p className="mt-2 text-sm"><strong>Consignes :</strong> {o.instructions}</p>}
          </section>
          <section className="card p-5"><h2 className="font-bold">Destinataire</h2><address className="mt-2 text-sm not-italic">{[r.name, r.line1, r.line2, [r.postal_code, r.city].filter(Boolean).join(" "), r.country, r.phone].filter(Boolean).map((l) => <span key={l} className="block">{l}</span>)}</address><p className="mt-2 text-xs text-black/65">Mode souhaité : {o.shipping_method ?? "non précisé"}. Adresse utilisée uniquement pour cette expédition.</p>
            <a href={`/api/fabrication/bon-de-livraison/${o.id}`} className="mt-3 inline-block text-sm font-semibold text-orange">Bon de livraison (PDF, sans prix)</a></section>
          <section><h2 className="font-bold">Historique</h2><ol className="mt-2 space-y-1.5 border-l-2 border-black/10 pl-4 text-sm">{events.map((e) => <li key={String(e.id)}><span className="font-semibold">{e.status ? STATUS_LABELS[e.status as FulfillmentStatus] : "Note"}</span> · {fmtDateTime(e.created_at as string)}{!e.visible_to_partner && <span className="ml-1 text-xs text-black/65">(interne)</span>}{e.note && <span className="block text-black/70">{e.note as string}</span>}</li>)}</ol></section>
          {qc.length > 0 && <section><h2 className="font-bold">Contrôles qualité</h2><ul className="mt-2 space-y-1 text-sm">{qc.map((q) => <li key={q.id as string}>{fmtDateTime(q.created_at as string)} · {[q.dimensions_ok, q.aspect_ok, q.text_ok, q.quantity_ok].every(Boolean) ? "conforme" : "non conforme"}{q.note ? ` · ${q.note}` : ""}</li>)}</ul></section>}
          {sav.length > 0 && <section><h2 className="font-bold">SAV</h2><ul className="mt-2 space-y-2 text-sm">{sav.map((s) => <li key={s.id as string} className="rounded-xl bg-white p-3"><strong>{String(s.kind).replace("_", " ")}</strong> · {s.status as string}<span className="block">{s.description as string}</span></li>)}</ul></section>}
        </div>
        <OrderActions id={o.id} status={o.status} next={TRANSITIONS[o.status]} tracking={{ carrier: o.carrier, number: o.tracking_number, url: o.tracking_url }} shipping={o.shipping_ht} sav={sav.map((s) => ({ id: s.id as string, status: s.status as string }))} demo={localDemo()} />
      </div>
    </div>
  );
}
