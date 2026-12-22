import Link from "next/link";
import { eur } from "@/lib/format";
import type { PricedIdea } from "@/lib/fulfillment/price-examples";
import { QTYS } from "@/lib/fulfillment/price-examples";

export function PriceTable({ rows, minOrderHT, dark }: { rows: PricedIdea[]; minOrderHT: number; dark?: boolean }) {
  const muted = dark ? "text-cream/70" : "text-black/65";
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] text-left text-sm">
        <thead><tr className={`border-b ${dark ? "border-cream/25" : "border-black/15"}`}>
          <th className="py-3 pr-4 font-semibold">Pièce</th>
          {QTYS.map((q) => <th key={q} className="py-3 pr-4 text-right font-semibold">{q === 1 ? "1 pièce" : `${q} pièces`}</th>)}
        </tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.slug} className={`border-b ${dark ? "border-cream/15" : "border-black/10"}`}>
              <td className="py-3 pr-4"><Link href={`/fabrication-a-la-demande/simulation?idee=${r.slug}`} className="font-semibold hover:text-orange">{r.name}</Link><span className={`block text-xs ${muted}`}>{r.material} · {r.dims}</span></td>
              {r.prices.map((p, i) => <td key={i} className="tabular py-3 pr-4 text-right">{p ? <>{eur(p.unitHT)}<span className={`block text-xs ${muted}`}>la pièce HT</span></> : "sur devis"}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      <p className={`mt-3 text-xs ${muted}`}>Découpe seule, tarif public calculé en direct par notre moteur de devis. Minimum de commande {eur(minOrderHT)} HT, hors livraison. La gravure s&apos;ajoute selon sa surface.</p>
    </div>
  );
}
