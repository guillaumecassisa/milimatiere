"use client";
import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import { cart, useCart } from "@/lib/client/cart";
import { useQuote } from "@/components/configurator/use-quote";
import { eur, kg, num } from "@/lib/format";

export function CartView() {
  const lines = useCart();
  const { data: q, loading } = useQuote(lines);
  const byKey = new Map((q?.lines ?? []).map((l) => [l.key, l]));
  const setQty = (key: string, quantity: number) => cart.set(cart.get().map((l) => (l.key === key ? { ...l, quantity: Math.max(1, quantity) } : l)));
  if (!lines.length)
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="text-4xl font-bold">Votre panier est vide</h1>
        <p className="mt-3 text-black/65">Importez un fichier pour obtenir un prix instantané.</p>
        <Link href="/devis" className="btn btn-orange mt-8">Obtenir mon devis</Link>
      </div>
    );
  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[1fr_340px]">
      <div>
        <h1 className="text-4xl font-bold">Panier</h1>
        <ul className="mt-6 space-y-3">
          {lines.map((l) => {
            const r = byKey.get(l.key);
            return (
              <li key={l.key} className="card flex flex-wrap items-center gap-4 p-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{l.fileName}</p>
                  <p className="text-sm text-black/65">{r?.materialLabel ?? "…"} · {r ? `${num(r.thickness, 2)} mm` : ""} · {num(l.analysis.width)} × {num(l.analysis.height)} mm{r?.price ? ` · ${kg(r.price.unitWeightKg)}/pièce` : ""}</p>
                  {r && !r.ok && <p className="mt-1 text-sm text-orange-dark">{r.manualReason}</p>}
                </div>
                <div className="flex items-center gap-1 rounded-full border border-black/10">
                  <button className="p-2" onClick={() => setQty(l.key, l.quantity - 1)} aria-label="Moins"><Minus size={14} /></button>
                  <input className="w-14 bg-transparent text-center text-sm font-semibold" value={l.quantity} onChange={(e) => setQty(l.key, +e.target.value || 1)} />
                  <button className="p-2" onClick={() => setQty(l.key, l.quantity + 1)} aria-label="Plus"><Plus size={14} /></button>
                </div>
                <p className="w-24 text-right font-display font-bold">{r?.price ? eur(r.price.totalHT) : "—"}</p>
                <button onClick={() => cart.set(cart.get().filter((x) => x.key !== l.key))} className="text-black/65 hover:text-red-600" aria-label="Supprimer"><Trash2 size={18} /></button>
              </li>
            );
          })}
        </ul>
        <Link href="/devis" className="mt-4 inline-block text-sm font-semibold text-orange">← Modifier mon projet dans le configurateur</Link>
      </div>
      <aside className="card h-fit p-6">
        <h2 className="text-lg font-bold">Total {loading && "…"}</h2>
        {q && (
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between"><dt>Pièces HT</dt><dd>{eur(q.totals.partsHT)}</dd></div>
            {q.totals.minimumSurcharge > 0 && <div className="flex justify-between"><dt>Minimum de commande</dt><dd>{eur(q.totals.minimumSurcharge)}</dd></div>}
            <div className="flex justify-between text-black/65"><dt>Transport</dt><dd>calculé à l&apos;étape suivante</dd></div>
            <div className="flex justify-between border-t border-black/10 pt-2 font-display text-base font-bold"><dt>Total HT</dt><dd>{eur(q.totals.totalHT)}</dd></div>
          </dl>
        )}
        <Link href="/paiement" className={`btn btn-orange mt-6 w-full ${!q || q.manual ? "pointer-events-none opacity-50" : ""}`}>Passer au paiement</Link>
        {q?.manual && <p className="mt-2 text-xs text-orange-dark">Certaines pièces doivent être validées par l&apos;atelier avant paiement.</p>}
      </aside>
    </div>
  );
}
