import Link from "next/link";
import { eur } from "@/lib/format";
import type { PricedIdea } from "@/lib/fulfillment/price-examples";
import { QTYS } from "@/lib/fulfillment/price-examples";

/**
 * Prix technique (pièce) et total réellement dû pour une commande contenant uniquement cette ligne.
 * Le minimum s'applique par commande (panier), toutes lignes confondues, hors livraison.
 */
export function PriceTable({ rows, minOrderHT }: { rows: PricedIdea[]; minOrderHT: number }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[620px] text-left text-sm">
        <caption className="sr-only">Prix de découpe par pièce et total de la commande, hors taxes</caption>
        <thead><tr className="border-b border-black/15">
          <th scope="col" className="py-3 pr-4 font-semibold">Pièce (découpe seule)</th>
          {QTYS.map((q) => <th key={q} scope="col" className="py-3 pr-4 text-right font-semibold">{q === 1 ? "1 pièce" : `${q} pièces`}</th>)}
        </tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.slug} className="border-b border-black/10 align-top">
              <th scope="row" className="py-3 pr-4 font-normal"><Link href={`/fabrication-a-la-demande/simulation?idee=${r.slug}`} className="font-semibold hover:text-orange">{r.name}</Link><span className="block text-xs text-black/65">{r.material} · {r.dims}</span></th>
              {r.prices.map((p, i) => (
                <td key={i} className="tabular py-3 pr-4 text-right">
                  {p ? <>
                    <span className="block font-semibold">{eur(p.orderHT)} HT</span>
                    <span className="block text-xs text-black/65">total de la commande{p.minApplied ? ", minimum appliqué" : ""}</span>
                    <span className="block text-xs text-black/65">soit {eur(p.unitHT)} la pièce</span>
                  </> : "sur devis"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="mt-3 max-w-[60ch] space-y-1 text-xs text-black/65">
        <li>Tarif public calculé en direct par notre moteur de devis, hors livraison et hors TVA.</li>
        <li>Minimum de {eur(minOrderHT)} HT par commande, toutes pièces confondues : plusieurs références dans la même commande le partagent.</li>
        <li>Gravure non incluse : elle est chiffrée selon votre fichier (surface et longueur de tracé).</li>
        <li>Une référence validée pour un partenaire régulier reçoit son propre tarif par palier, précisé dans son devis.</li>
      </ul>
    </div>
  );
}
