export const FAQ_ITEMS: { q: string; a: string; cat: string }[] = [
  { cat: "Fichiers", q: "Quels formats de fichiers acceptez-vous ?", a: "Le DXF est le format de référence : il permet l'analyse automatique et le prix instantané sur les bois massifs jusqu’au format A3 (les pièces plus grandes, les métaux et le plexiglas sont chiffrés sur devis). Les SVG sont aussi analysés automatiquement. Les fichiers DWG, PDF et AI sont acceptés mais convertis et contrôlés par l'atelier (devis manuel). Les images PNG et JPG servent uniquement à la gravure." },
  { cat: "Fichiers", q: "Comment préparer mon DXF ?", a: "Dessinez à l'échelle 1:1, avec des contours fermés, sans doublons ni chevauchements. Convertissez les textes en contours. Placez les éléments à graver sur un calque nommé « GRAVURE ». Le configurateur signale automatiquement les contours ouverts, doublons, intersections et détails trop fins." },
  { cat: "Fichiers", q: "Mon fichier n'indique pas ses unités, que se passe-t-il ?", a: "Le configurateur vous propose une unité probable à partir des dimensions du dessin. Vous confirmez ou corrigez l'unité avant de valider : toutes les cotes, la surface et le prix sont alors recalculés." },
  { cat: "Prix", q: "Comment le prix est-il calculé ?", a: "Le prix dépend de la matière réellement consommée sur la plaque, de l'épaisseur, de la longueur de découpe, du nombre d'amorçages, du temps machine, des finitions et de la quantité. Tous les calculs définitifs sont faits sur nos serveurs ; le prix par pièce dépend aussi de la quantité, et il est affiché pour chaque palier." },
  { cat: "Prix", q: "Pourquoi mon projet passe-t-il en devis manuel ?", a: "Lorsqu'un fichier n'est pas fabricable en l'état (contour ouvert, détail trop fin, pièce trop grande…), qu'il n'est pas analysable automatiquement (DWG, PDF, AI) ou que le transport est hors format, l'atelier vérifie votre projet et vous adresse un devis." },
  { cat: "Matières", q: "Pourquoi certaines matières ne sont-elles pas commandables ?", a: "Notre banque de matières recense un catalogue large, mais seules les références validées par l'atelier (fiches techniques, compatibilité machine, paramètres de coupe) sont activées à la commande. Les matières dangereuses comme le PVC et les plastiques chlorés sont refusées." },
  { cat: "Commande", q: "Quand ma commande part-elle en fabrication ?", a: "Après confirmation effective du paiement par notre prestataire de paiement, puis contrôle technique de vos fichiers. Vous suivez chaque étape dans votre espace client." },
  { cat: "Professionnels", q: "Comment obtenir des conditions professionnelles ?", a: "Déposez une demande d'ouverture de compte professionnel. Après validation par Milimatiere, vous accédez aux tarifs HT, aux remises personnalisées, aux comptes multi-utilisateurs et, après accord, au paiement différé." },
];

export function Faq({ items = FAQ_ITEMS }: { items?: typeof FAQ_ITEMS }) {
  return (
    <div className="divide-y divide-black/10 rounded-2xl border border-black/10 bg-white">
      {items.map((f) => (
        <details key={f.q} className="group px-5 py-4 open:bg-sand/40">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-[1.05rem] font-semibold">
            {f.q}
            <span className="text-2xl text-orange transition group-open:rotate-45">+</span>
          </summary>
          <p className="mt-3 text-[0.95rem] leading-relaxed text-black/70">{f.a}</p>
        </details>
      ))}
    </div>
  );
}
