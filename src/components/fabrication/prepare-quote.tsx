import { Check } from "lucide-react";
import { CtaLink } from "./cta-link";

/** Ce qu'il faut réunir avant la demande : chaque point correspond à un champ du formulaire existant. */
export const PREPARE_ITEMS: [string, string][] = [
  ["Fichier DXF ou SVG", "À l'échelle 1, en millimètres. Une photo ou un croquis suffit pour une première étude."],
  ["Dimensions", "Longueur × largeur de la pièce finie, jusqu'au format A3 (420 × 297 mm) pour le bois de l'atelier."],
  ["Matière", "Tilleul ou autre essence de bois massif ; métal et plexiglas sont étudiés sur devis."],
  ["Épaisseur", "De 1 à 4 mm pour le bois."],
  ["Quantité", "Pour cette commande, et le volume mensuel estimé si la production est régulière."],
  ["Gravure", "Découpe seule, gravure seule, ou les deux ; texte ou prénom à personnaliser éventuellement."],
  ["Date souhaitée", "Indicative : la date possible est confirmée avec le devis."],
  ["Destination", "Livraison groupée chez vous ou envoi direct à vos clients, et le pays d'expédition."],
];

export function PrepareQuote() {
  return (
    <section id="preparer-mon-devis" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-14 sm:px-6">
      <h2 className="max-w-3xl text-3xl font-bold sm:text-4xl">Préparer mon devis</h2>
      <p className="mt-4 max-w-[62ch] text-lg text-black/70">Réunissez ces informations avant de remplir le formulaire : la réponse est plus rapide et le prix plus juste. Ce qui manque vous sera signalé avant l&apos;envoi.</p>
      <ul className="mt-8 grid gap-x-10 gap-y-5 md:grid-cols-2">
        {PREPARE_ITEMS.map(([t, d]) => (
          <li key={t} className="flex gap-3"><Check size={20} className="mt-0.5 shrink-0 text-kaki" aria-hidden /><div><p className="font-semibold">{t}</p><p className="text-sm text-black/70">{d}</p></div></li>
        ))}
      </ul>
      <CtaLink className="btn btn-orange mt-8">Demander un devis</CtaLink>
    </section>
  );
}
