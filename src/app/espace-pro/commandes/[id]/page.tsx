import Link from "next/link";
import { notFound } from "next/navigation";
import { FileDown } from "lucide-react";
import { espaceContext, partnerOrder } from "@/lib/fulfillment/queries";
import { StatusBadge, fmtDate, fmtDateTime, SOURCE_LABEL } from "@/components/fabrication/ui";
import { ActionButton } from "@/components/fabrication/client";
import { STATUS_LABELS, type FulfillmentStatus } from "@/lib/fulfillment/types";
import { eur } from "@/lib/format";
import { SavForm } from "./sav-form";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = (await espaceContext())!;
  const res = await partnerOrder(ctx.companyId, id);
  if (!res) notFound();
  const { order: o, events, sav } = res;
  const r = o.recipient ?? {};
  return (
    <div className="space-y-8">
      <div><Link href="/espace-pro/commandes" className="text-sm text-black/65 hover:text-orange">← Commandes</Link>
        <div className="mt-2 flex flex-wrap items-center gap-3"><h1 className="text-3xl font-bold">{o.external_ref ? `Commande ${o.external_ref}` : o.number}</h1><StatusBadge status={o.status} /></div>
        <p className="mt-1 text-sm text-black/65">{o.number} · {SOURCE_LABEL[o.source]} · reçue le {fmtDate(o.created_at)}{o.seller_ref ? ` · réf. interne ${o.seller_ref}` : ""}</p>
      </div>
      {o.status === "informations_manquantes" && <p className="rounded-xl bg-orange/10 px-4 py-3 text-sm text-orange-dark"><strong>Informations manquantes :</strong> {o.status_reason} Répondez à l&apos;e-mail de l&apos;atelier ou contactez-nous avec la référence {o.number}.</p>}
      {o.status === "a_valider" && <p className="rounded-xl bg-sand px-4 py-3 text-sm">Commande complète : l&apos;atelier la vérifie avant de lancer la production.</p>}

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="card p-5"><h2 className="font-bold">Articles</h2>
          <ul className="mt-3 divide-y divide-black/10">{o.items?.map((i) => <li key={i.id} className="flex justify-between gap-4 py-3 text-sm"><span><span className="font-semibold">{i.quantity} × {i.name ?? i.sku}</span><span className="block text-xs text-black/65">{i.sku}{i.variant ? ` · ${i.variant}` : ""}</span>{Object.entries(i.personalization ?? {}).map(([k, v]) => <span key={k} className="block text-xs">« {v} » <span className="text-black/65">({k})</span></span>)}</span><span className="tabular whitespace-nowrap">{i.line_ht != null ? eur(Number(i.line_ht)) : "—"}</span></li>)}</ul>
          <dl className="mt-3 space-y-1 border-t border-black/10 pt-3 text-sm">
            <div className="flex justify-between"><dt>Fabrication et conditionnement HT</dt><dd className="tabular">{eur(Number(o.parts_ht))}</dd></div>
            <div className="flex justify-between"><dt>Livraison HT</dt><dd className="tabular">{o.shipping_ht != null ? eur(Number(o.shipping_ht)) : "à confirmer"}</dd></div>
            {o.total_ttc != null && <div className="flex justify-between font-bold"><dt>Total TTC{o.shipping_ht == null ? " (hors livraison)" : ""}</dt><dd className="tabular">{eur(Number(o.total_ttc))}</dd></div>}
          </dl>
        </section>
        <section className="space-y-6">
          <div className="card p-5"><h2 className="font-bold">Destinataire</h2><address className="mt-2 text-sm not-italic leading-relaxed">{[r.name, r.line1, r.line2, [r.postal_code, r.city].filter(Boolean).join(" "), r.country].filter(Boolean).map((l) => <span key={l} className="block">{l}</span>)}</address>{o.shipping_method && <p className="mt-2 text-xs text-black/65">Mode : {o.shipping_method}</p>}</div>
          <div className="card p-5"><h2 className="font-bold">Expédition</h2>{o.tracking_number ? <p className="mt-2 text-sm">{o.carrier} · <span className="font-mono">{o.tracking_number}</span>{o.tracking_url && <> · <a href={o.tracking_url} target="_blank" rel="noopener noreferrer" className="font-semibold text-orange">suivre</a></>}</p> : <p className="mt-2 text-sm text-black/65">Le suivi apparaîtra ici dès l&apos;expédition.</p>}
            <a href={`/api/fabrication/bon-de-livraison/${o.id}`} className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-orange"><FileDown size={16} /> Bon de livraison (sans prix)</a></div>
        </section>
      </div>

      <section><h2 className="text-xl font-bold">Historique</h2>
        <ol className="mt-3 space-y-2 border-l-2 border-black/10 pl-4 text-sm">{events.map((e) => <li key={String(e.id)}><span className="font-semibold">{e.status ? STATUS_LABELS[e.status as FulfillmentStatus] : "Note"}</span> <span className="text-black/65">· {fmtDateTime(e.created_at as string)}</span>{e.note && <span className="block text-black/70">{e.note as string}</span>}</li>)}</ol>
      </section>

      <section className="flex flex-wrap gap-3">
        <ActionButton url="/api/espace-pro/commandes" body={{ action: "duplicate", order_id: o.id }} label="Commander à nouveau" className="btn btn-orange btn-sm" done="Nouvelle commande créée : retrouvez-la dans vos commandes." />
      </section>

      {["expediee", "livree", "sav"].includes(o.status) && <section><h2 className="text-xl font-bold">Service après-vente</h2>
        {sav.length > 0 && <ul className="mt-3 space-y-2 text-sm">{sav.map((s) => <li key={s.id as string} className="rounded-xl bg-white p-3"><strong>{String(s.kind).replace("_", " ")}</strong> · {s.status as string}<span className="block text-black/70">{s.description as string}</span>{s.resolution && <span className="block text-kaki-dark">{s.resolution as string}</span>}</li>)}</ul>}
        <SavForm orderId={o.id} />
      </section>}
    </div>
  );
}
