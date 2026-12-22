import Link from "next/link";
import { Plus, PackagePlus, Mail } from "lucide-react";
import { espaceContext, partnerOrders, partnerProducts, partnerRequests } from "@/lib/fulfillment/queries";
import { inboundAddress } from "@/lib/fulfillment/server";
import { StatusBadge, ProductBadge, fmtDate } from "@/components/fabrication/ui";
import { eur } from "@/lib/format";

export default async function Page() {
  const ctx = (await espaceContext())!;
  const cid = ctx.companyId!;
  const [orders, products, requests] = await Promise.all([partnerOrders(cid), partnerProducts(cid), partnerRequests(cid)]);
  const count = (s: string[]) => orders.filter((o) => s.includes(o.status)).length;
  const tiles: [string, number, string][] = [
    ["À compléter", count(["informations_manquantes"]), "/espace-pro/commandes?statut=informations_manquantes"],
    ["En validation", count(["recue", "a_valider"]), "/espace-pro/commandes?statut=a_valider"],
    ["En fabrication", count(["acceptee", "en_production", "controle_qualite", "emballee"]), "/espace-pro/commandes?statut=en_production"],
    ["Expédiées", count(["expediee"]), "/espace-pro/commandes?statut=expediee"],
    ["Livrées", count(["livree"]), "/espace-pro/commandes?statut=livree"],
  ];
  const month = new Date(); month.setDate(1); month.setHours(0, 0, 0, 0);
  const spent = orders.filter((o) => new Date(o.created_at) >= month && !["annulee", "informations_manquantes", "recue", "a_valider"].includes(o.status)).reduce((s, o) => s + Number(o.total_ht ?? o.parts_ht ?? 0), 0);
  const alerts = [
    ...orders.filter((o) => o.status === "informations_manquantes").map((o) => ({ href: `/espace-pro/commandes/${o.id}`, text: `Commande ${o.external_ref ?? o.number} : ${o.status_reason ?? "informations manquantes"}` })),
    ...orders.filter((o) => o.status === "bloquee").map((o) => ({ href: `/espace-pro/commandes/${o.id}`, text: `Commande ${o.external_ref ?? o.number} bloquée${o.status_reason ? ` : ${o.status_reason}` : ""}` })),
    ...products.filter((p) => p.status === "devis").map((p) => ({ href: `/espace-pro/catalogue/${p.id}`, text: `Tarif proposé pour ${p.sku} : à consulter` })),
  ];
  const addr = inboundAddress(ctx.partner!.inbound_token);
  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl font-bold sm:text-4xl">Tableau de bord</h1>
        <div className="flex flex-wrap gap-2"><Link href="/espace-pro/commandes/nouvelle" className="btn btn-orange btn-sm"><Plus size={16} /> Nouvelle commande</Link><Link href="/espace-pro/catalogue/nouveau" className="btn btn-dark btn-sm"><PackagePlus size={16} /> Ajouter un produit</Link></div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {tiles.map(([l, n, h]) => <Link key={l} href={h} className="card p-4 hover:border-anthracite"><p className="text-sm text-black/65">{l}</p><p className="tabular mt-1 font-display text-3xl font-bold">{n}</p></Link>)}
      </div>

      {alerts.length > 0 && (
        <section aria-labelledby="alertes"><h2 id="alertes" className="text-xl font-bold">À traiter</h2>
          <ul className="mt-3 space-y-2">{alerts.map((a) => <li key={a.href + a.text}><Link href={a.href} className="block rounded-xl bg-orange/10 px-4 py-3 text-sm text-orange-dark hover:bg-orange/15">{a.text}</Link></li>)}</ul>
        </section>
      )}

      <section aria-labelledby="email" className="card p-6">
        <h2 id="email" className="flex items-center gap-2 text-xl font-bold"><Mail size={20} className="text-kaki" /> Transférer une commande par e-mail</h2>
        {addr ? <>
          <p className="mt-3 text-black/70">Transférez la notification de vente reçue de votre boutique à votre adresse dédiée, depuis une adresse autorisée dans vos paramètres :</p>
          <p className="mt-3 select-all rounded-xl bg-sand px-4 py-3 font-mono text-sm">{addr}</p>
          <details className="mt-3 text-sm"><summary className="cursor-pointer font-semibold">Exemple de message accepté</summary><pre className="mt-2 overflow-x-auto rounded-xl bg-white p-4 text-xs leading-relaxed">{`Commande n° 3123456789\n\nPlaque de porte gravée\nSKU : PLQ-001\nQuantité : 1\nPersonnalisation : Thomas\n\nAdresse de livraison\nMarie Durand\n12 rue des Lilas\n13370 Mallemort\nFrance`}</pre></details>
        </> : <p className="mt-3 text-black/70">La boîte de réception des commandes est en cours de mise en place. Votre identifiant de transfert : <span className="font-mono">{ctx.partner!.inbound_token}</span>. En attendant, saisissez vos commandes ou importez un fichier CSV.</p>}
      </section>

      <div className="grid gap-8 lg:grid-cols-2">
        <section aria-labelledby="dernieres"><div className="flex items-baseline justify-between"><h2 id="dernieres" className="text-xl font-bold">Dernières commandes</h2><Link href="/espace-pro/commandes" className="text-sm font-semibold text-orange">Tout voir</Link></div>
          {orders.length ? <ul className="mt-3 divide-y divide-black/10 rounded-2xl border border-black/10 bg-white">{orders.slice(0, 6).map((o) => <li key={o.id}><Link href={`/espace-pro/commandes/${o.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-sand/40"><span className="min-w-0"><span className="font-semibold">{o.external_ref ?? o.seller_ref ?? o.number}</span><span className="block truncate text-xs text-black/65">{o.recipient?.name} · {fmtDate(o.created_at)}</span></span><StatusBadge status={o.status} /></Link></li>)}</ul> : <p className="mt-3 rounded-2xl border border-dashed border-black/15 p-6 text-sm text-black/65">Aucune commande pour l&apos;instant.</p>}
        </section>
        <section aria-labelledby="chiffres" className="space-y-6">
          <div><h2 id="chiffres" className="text-xl font-bold">Production ce mois-ci</h2><p className="tabular mt-2 font-display text-3xl font-bold">{eur(spent)} <span className="text-base font-normal text-black/65">HT, hors livraison</span></p><p className="text-xs text-black/65">Commandes acceptées depuis le 1er du mois. Les factures font foi.</p></div>
          <div><h3 className="font-bold">Catalogue</h3><ul className="mt-2 space-y-1 text-sm">{products.slice(0, 5).map((p) => <li key={p.id} className="flex items-center justify-between gap-2"><Link href={`/espace-pro/catalogue/${p.id}`} className="truncate hover:text-orange">{p.sku} · {p.name}</Link><ProductBadge status={p.status} /></li>)}</ul></div>
          {requests.length > 0 && <div><h3 className="font-bold">Demandes de devis</h3><ul className="mt-2 space-y-1 text-sm">{requests.map((r) => <li key={r.id as string}>{r.number as string} · {fmtDate(r.created_at as string)} · {String(r.status).replace("_", " ")}</li>)}</ul></div>}
        </section>
      </div>
    </div>
  );
}
