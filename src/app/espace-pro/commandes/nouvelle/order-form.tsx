"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Plus, Trash2 } from "lucide-react";
import { useApi, ErrorNote } from "@/components/fabrication/client";
import { eur } from "@/lib/format";

type P = { id: string; sku: string; name: string; variants: { name: string; values: string[] }[]; fields: { key: string; label: string; required: boolean; max?: number }[]; tiers: { min: number; unit_ht: number }[]; perso: number; prep: number; pack: number; lead: number | null };
type Line = { product_id: string; quantity: number; variant: string; personalization: Record<string, string> };

const unit = (p: P, q: number) => { let u: number | null = null; for (const t of [...p.tiers].sort((a, b) => a.min - b.min)) if (q >= t.min) u = t.unit_ht; return u; };

export function OrderForm({ products, demo }: { products: P[]; demo: boolean }) {
  const { call, busy, error } = useApi();
  const [lines, setLines] = useState<Line[]>([{ product_id: products[0].id, quantity: 1, variant: "", personalization: {} }]);
  const [result, setResult] = useState<{ id: string; status: string; anomalies: { message: string }[] } | null>(null);
  const byId = (id: string) => products.find((p) => p.id === id)!;
  const estimate = useMemo(() => {
    let total = 0; let pack = 0;
    for (const l of lines) { const p = byId(l.product_id); const u = unit(p, l.quantity); if (u == null) return null; total += (u + (p.fields.length ? p.perso : 0)) * l.quantity + p.prep; pack = Math.max(pack, p.pack); }
    return total + pack;
  }, [lines]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (i: number, patch: Partial<Line>) => setLines(lines.map((l, j) => (j === i ? { ...l, ...patch } : l)));

  if (result) return (
    <div className="card mt-8 p-6" role="status">
      <h2 className="text-2xl font-bold">{result.status === "a_valider" ? "Commande envoyée à l'atelier" : "Commande enregistrée, informations à compléter"}</h2>
      {result.anomalies.length > 0 && <ul className="mt-3 list-disc pl-5 text-sm text-orange-dark">{result.anomalies.map((a) => <li key={a.message}>{a.message}</li>)}</ul>}
      <div className="mt-5 flex flex-wrap gap-3"><Link href={`/espace-pro/commandes/${result.id}`} className="btn btn-orange btn-sm">Voir la commande</Link><button className="btn btn-ghost btn-sm" onClick={() => setResult(null)}>Nouvelle commande</button></div>
    </div>
  );

  return (
    <form className="mt-8 space-y-8" onSubmit={async (e) => {
      e.preventDefault();
      if (demo) return;
      const f = new FormData(e.currentTarget);
      const g = (k: string) => (f.get(k) as string) || undefined;
      const r = await call<{ id: string; status: string; anomalies: { message: string }[] }>("/api/espace-pro/commandes", {
        action: "create", seller_ref: g("seller_ref"), external_ref: g("external_ref"), shipping_method: g("shipping_method"), desired_date: g("desired_date") ?? "", instructions: g("instructions"),
        items: lines.map((l) => ({ product_id: l.product_id, quantity: l.quantity, variant: l.variant || undefined, personalization: l.personalization })),
        recipient: { name: g("name"), line1: g("line1"), line2: g("line2"), postal_code: g("postal_code"), city: g("city"), country: g("country"), phone: g("phone"), email: g("email") ?? "" },
      }, { refresh: false });
      if (r) setResult(r);
    }}>
      <section aria-labelledby="art"><h2 id="art" className="text-xl font-bold">Articles</h2>
        <div className="mt-4 space-y-4">{lines.map((l, i) => { const p = byId(l.product_id); const u = unit(p, l.quantity); return (
          <fieldset key={i} className="card grid gap-3 p-4 sm:grid-cols-[2fr_100px_1fr_auto]">
            <legend className="sr-only">Article {i + 1}</legend>
            <div><label className="label" htmlFor={`p${i}`}>Référence</label><select id={`p${i}`} className="input" value={l.product_id} onChange={(e) => set(i, { product_id: e.target.value, personalization: {}, variant: "" })}>{products.map((x) => <option key={x.id} value={x.id}>{x.sku} · {x.name}</option>)}</select></div>
            <div><label className="label" htmlFor={`q${i}`}>Quantité</label><input id={`q${i}`} type="number" min={1} max={100000} className="input" value={l.quantity} onChange={(e) => set(i, { quantity: Math.max(1, Number(e.target.value) || 1) })} /></div>
            <div>{p.variants.length > 0 ? <><label className="label" htmlFor={`v${i}`}>{p.variants.map((v) => v.name).join(" / ")}</label><select id={`v${i}`} className="input" value={l.variant} onChange={(e) => set(i, { variant: e.target.value })}><option value="">Choisir…</option>{p.variants.flatMap((v) => v.values.map((x) => <option key={`${v.name}:${x}`} value={`${v.name} : ${x}`}>{x}</option>))}</select></> : <p className="pt-7 text-xs text-black/65">{u != null ? `${eur(u)} HT / pièce` : "Pas de tarif pour cette quantité"}{p.lead ? ` · délai estimé ${p.lead} j ouvrés` : ""}</p>}</div>
            <div className="flex items-end"><button type="button" aria-label="Retirer l'article" className="rounded-full p-2 hover:bg-black/5 disabled:opacity-30" disabled={lines.length === 1} onClick={() => setLines(lines.filter((_, j) => j !== i))}><Trash2 size={18} /></button></div>
            {p.fields.map((fd) => <div key={fd.key} className="sm:col-span-2"><label className="label" htmlFor={`f${i}${fd.key}`}>{fd.label}{fd.required && <span className="text-orange"> *</span>}{fd.max ? <span className="font-normal text-black/65"> ({fd.max} car. max)</span> : null}</label><input id={`f${i}${fd.key}`} className="input" required={fd.required} maxLength={fd.max} value={l.personalization[fd.key] ?? ""} onChange={(e) => set(i, { personalization: { ...l.personalization, [fd.key]: e.target.value } })} /></div>)}
          </fieldset>); })}</div>
        <button type="button" className="btn btn-ghost btn-sm mt-3" onClick={() => setLines([...lines, { product_id: products[0].id, quantity: 1, variant: "", personalization: {} }])}><Plus size={16} /> Ajouter un article</button>
      </section>

      <section aria-labelledby="dest"><h2 id="dest" className="text-xl font-bold">Destinataire</h2>
        <p className="mt-1 text-sm text-black/65">Pour plusieurs destinataires, créez une commande par adresse.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><label className="label" htmlFor="name">Nom complet<span className="text-orange"> *</span></label><input id="name" name="name" required minLength={2} autoComplete="off" className="input" /></div>
          <div className="sm:col-span-2"><label className="label" htmlFor="line1">Adresse<span className="text-orange"> *</span></label><input id="line1" name="line1" required minLength={3} className="input" /></div>
          <div className="sm:col-span-2"><label className="label" htmlFor="line2">Complément</label><input id="line2" name="line2" className="input" /></div>
          <div><label className="label" htmlFor="postal_code">Code postal<span className="text-orange"> *</span></label><input id="postal_code" name="postal_code" required className="input" /></div>
          <div><label className="label" htmlFor="city">Ville<span className="text-orange"> *</span></label><input id="city" name="city" required className="input" /></div>
          <div><label className="label" htmlFor="country">Pays<span className="text-orange"> *</span></label><input id="country" name="country" required defaultValue="France" className="input" /></div>
          <div><label className="label" htmlFor="phone">Téléphone</label><input id="phone" name="phone" type="tel" className="input" /></div>
        </div>
      </section>

      <section aria-labelledby="opt"><h2 id="opt" className="text-xl font-bold">Références et livraison</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="external_ref">N° de commande boutique</label><input id="external_ref" name="external_ref" className="input" /></div>
          <div><label className="label" htmlFor="seller_ref">Votre référence interne</label><input id="seller_ref" name="seller_ref" className="input" /></div>
          <div><label className="label" htmlFor="shipping_method">Mode de livraison souhaité</label><input id="shipping_method" name="shipping_method" placeholder="ex. Colissimo" className="input" /></div>
          <div><label className="label" htmlFor="desired_date">Date souhaitée</label><input id="desired_date" name="desired_date" type="date" className="input" /></div>
          <div className="sm:col-span-2"><label className="label" htmlFor="instructions">Consignes</label><textarea id="instructions" name="instructions" rows={2} className="input" /></div>
        </div>
      </section>

      <div className="card flex flex-wrap items-center justify-between gap-4 p-5">
        <div><p className="text-sm text-black/65">Estimation fabrication et conditionnement</p><p className="tabular font-display text-2xl font-bold">{estimate != null ? `${eur(estimate)} HT` : "Tarif à confirmer"}</p><p className="text-xs text-black/65">Livraison en plus, confirmée par l&apos;atelier. TVA 20 % applicable.</p></div>
        <button className="btn btn-orange" disabled={busy || demo}>{busy ? "Envoi…" : "Envoyer la commande"}</button>
      </div>
      <ErrorNote error={error} />
    </form>
  );
}
