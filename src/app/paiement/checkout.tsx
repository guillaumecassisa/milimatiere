"use client";
import { useState } from "react";
import Link from "next/link";
import { Loader2, Lock } from "lucide-react";
import { useCart } from "@/lib/client/cart";
import { quotePayload, useQuote } from "@/components/configurator/use-quote";
import { eur, kg } from "@/lib/format";

export function Checkout({ enabled, loggedIn }: { enabled: boolean; loggedIn: boolean }) {
  const lines = useCart();
  const [addr, setAddr] = useState({ name: "", line1: "", postalCode: "", city: "", country: "FR" });
  const [shippingId, setShippingId] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const dest = addr.postalCode.length >= 4 ? { country: addr.country, postalCode: addr.postalCode } : undefined;
  const { data: q } = useQuote(lines, dest, shippingId);
  const pay = async () => {
    setBusy(true);
    setErr(null);
    const r = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...quotePayload(lines, dest, shippingId), shippingAddress: addr }) });
    const j = await r.json();
    setBusy(false);
    if (!r.ok) return setErr(j.error);
    window.location.href = j.url; // redirection vers la page de paiement sécurisée Stripe
  };
  const set = (k: keyof typeof addr) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setAddr({ ...addr, [k]: e.target.value });
  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[1fr_360px]">
      <div className="space-y-6">
        <h1 className="text-4xl font-bold">Paiement</h1>
        {!enabled && <p className="rounded-xl bg-orange/10 px-4 py-3 text-sm text-orange-dark">Le paiement en ligne ouvre prochainement. En attendant, téléchargez votre devis ou <Link className="font-semibold underline" href="/contact?sujet=commande">envoyez-nous votre commande</Link> : nous revenons vers vous avec les modalités de règlement.</p>}
        {enabled && !loggedIn && <p className="rounded-xl bg-sand px-4 py-3 text-sm">Pour commander, <Link className="font-semibold text-orange" href="/connexion">connectez-vous ou créez un compte</Link>.</p>}
        <section className="card grid gap-4 p-6 sm:grid-cols-2">
          <h2 className="text-lg font-bold sm:col-span-2">Adresse de livraison</h2>
          <div className="sm:col-span-2"><label className="label">Nom complet ou société</label><input className="input" value={addr.name} onChange={set("name")} /></div>
          <div className="sm:col-span-2"><label className="label">Adresse</label><input className="input" value={addr.line1} onChange={set("line1")} /></div>
          <div><label className="label">Code postal</label><input className="input" value={addr.postalCode} onChange={set("postalCode")} /></div>
          <div><label className="label">Ville</label><input className="input" value={addr.city} onChange={set("city")} /></div>
          <div><label className="label">Pays</label><select className="select" value={addr.country} onChange={set("country")}>{["FR", "BE", "LU", "CH", "DE", "ES", "IT", "NL", "PT"].map((c) => <option key={c}>{c}</option>)}</select></div>
        </section>
        <section className="card p-6">
          <h2 className="text-lg font-bold">Mode de livraison</h2>
          {!q?.shipping.length ? <p className="mt-3 text-sm text-black/65">Saisissez votre code postal.</p> : (
            <div className="mt-3 space-y-2">
              {q.shipping.map((s) => (
                <label key={s.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm ${shippingId === s.id ? "border-orange bg-orange/5" : "border-black/10"}`}>
                  <input type="radio" className="accent-orange" checked={shippingId === s.id} onChange={() => setShippingId(s.id)} />
                  <span className="flex-1">{s.label}</span><b>{s.priceHT == null ? "Sur devis" : s.priceHT === 0 ? "Gratuit" : eur(s.priceHT)}</b>
                </label>
              ))}
            </div>
          )}
        </section>
      </div>
      <aside className="card h-fit p-6">
        <h2 className="text-lg font-bold">Récapitulatif</h2>
        {q && (
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between"><dt>{lines.length} pièce(s)</dt><dd>{eur(q.totals.partsHT)}</dd></div>
            {q.totals.minimumSurcharge > 0 && <div className="flex justify-between"><dt>Minimum de commande</dt><dd>{eur(q.totals.minimumSurcharge)}</dd></div>}
            <div className="flex justify-between"><dt>Transport et emballage</dt><dd>{q.chosenShipping ? (q.chosenShipping.priceHT == null ? "Sur devis" : eur(q.totals.shippingHT)) : "—"}</dd></div>
            <div className="flex justify-between"><dt>Total HT</dt><dd>{eur(q.totals.totalHT)}</dd></div>
            <div className="flex justify-between"><dt>TVA</dt><dd>{eur(q.totals.vat)}</dd></div>
            <div className="flex justify-between border-t border-black/10 pt-2 font-display text-lg font-bold"><dt>Total TTC</dt><dd>{eur(q.totals.totalTTC)}</dd></div>
            {q.parcel && <p className="pt-1 text-xs text-black/65">Colis estimé {kg(q.parcel.totalKg)}</p>}
          </dl>
        )}
        {err && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
        <button className="btn btn-orange mt-6 w-full" onClick={pay} disabled={!enabled || !loggedIn || busy || !q || q.manual || !shippingId || !addr.name || !addr.line1 || !addr.city}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Lock size={16} />}Payer {q ? eur(q.totals.totalTTC) : ""}
        </button>
        <p className="mt-3 text-xs text-black/65">Paiement sécurisé par Stripe (carte bancaire, Apple Pay, Google Pay selon disponibilité). Virement et paiement sur facture réservés aux comptes professionnels autorisés.</p>
      </aside>
    </div>
  );
}
