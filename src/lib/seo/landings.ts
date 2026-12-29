/**
 * Pages d'atterrissage SEO par public et par besoin.
 * Mots-clés choisis d'après les volumes Semrush France (déc. 2026) :
 * découpe laser bois 1 600/mois, lettre en bois 1 900, découpe bois sur mesure 1 300,
 * gravure laser bois 1 000, maquette architecture 590, découpe laser acier/alu 590,
 * découpe laser inox 480, prénom en bois 390, maquettiste architecture 210,
 * objet bois personnalisé 140, plaque gravée bois 110.
 * Règle : aucun avis, chiffre de vente, certification ou délai garanti inventé ;
 * le fabricant des pièces sous-traitées n'est jamais nommé.
 */
export type Landing = {
  slug: string;
  nav: string; // libellé court pour les liens internes
  audience: string;
  title: string; // balise <title>
  description: string; // meta description (≤ 160 caractères)
  h1: string;
  intro: string;
  instant: boolean; // prix instantané (bois de l'atelier) ou sur devis
  blocks: { h2: string; text?: string; items?: [string, string][] }[];
  faq: { q: string; a: string }[];
  related: string[];
  /** Liens complémentaires vers des pages hors landings (affichés dans « Voir aussi »). */
  extraLinks?: [string, string][];
  /** Parcours de devis métal (étude sur devis) avec la liste des informations à préparer. */
  metalQuote?: { material: string; checklist: [string, string][] };
};

const WOOD_SPECIES = "tilleul, peuplier, bouleau, hêtre, chêne, noyer, frêne, érable, merisier et pin";

export const LANDINGS: Landing[] = [
  {
    slug: "/decoupe-laser-bois",
    nav: "Découpe laser bois",
    audience: "Créateurs, artisans, particuliers",
    title: "Découpe laser bois sur mesure, prix en ligne | Milimatiere",
    description: "Découpe laser bois sur mesure : tilleul, chêne, noyer, érable… de 1 à 4 mm, jusqu'au format A3. Importez votre DXF ou SVG, prix immédiat et commande en ligne.",
    h1: "Découpe laser bois sur mesure",
    intro: `Envoyez votre fichier, choisissez l'essence et l'épaisseur : le prix s'affiche immédiatement. Nous découpons à l'atelier ${WOOD_SPECIES}, de 1 à 4 mm, pour des pièces jusqu'au format A3 (420 × 297 mm).`,
    instant: true,
    blocks: [
      {
        h2: "Les essences de bois disponibles",
        items: [
          ["Tilleul", "Grain très fin et régulier, la référence pour les détails, les maquettes et la gravure."],
          ["Peuplier et bouleau", "Bois clairs et légers, découpe nette, parfaits pour les objets et les gabarits."],
          ["Hêtre, frêne, érable", "Bois durs et clairs, bonne tenue pour les pièces qui servent."],
          ["Chêne, noyer, merisier", "Veinage marqué et teintes chaudes pour la décoration et les cadeaux."],
          ["Pin", "Résineux économique, rendu brut et naturel."],
        ],
      },
      {
        h2: "Comment est calculé le prix",
        text: "Le prix dépend de la matière (essence et épaisseur), de la géométrie de la pièce (surface consommée, longueur de découpe, perçages), des opérations (découpe, gravure) et de la quantité. Un minimum de 15 € HT de pièces s'applique par commande, hors livraison. Le devis affiche le total de la commande et le prix effectif par pièce, avant tout paiement.",
      },
      {
        h2: "Préparer votre fichier",
        items: [
          ["Formats", "DXF ou SVG pour un prix immédiat. DWG, PDF et AI sont acceptés sur devis."],
          ["Contours fermés", "Chaque forme à découper doit être un tracé fermé ; l'analyse vous signale les contours ouverts."],
          ["Taille réelle", "Dessinez en millimètres, à l'échelle 1. Vous pouvez corriger l'unité après l'import."],
          ["Pas de fichier ?", "Dessinez un rond, un rectangle, un triangle ou un hexagone directement dans le configurateur."],
        ],
      },
    ],
    faq: [
      { q: "Quelle épaisseur de bois pouvez-vous découper ?", a: "De 1 à 4 mm en bois massif : 1, 1,5, 2, 3 et 4 mm selon l'essence." },
      { q: "Quelle est la taille maximale d'une pièce en bois ?", a: "Le format A3, soit 420 × 297 mm, la pièce pouvant être tournée. Au-delà, la pièce est chiffrée sur devis." },
      { q: "Peut-on commander une seule pièce ?", a: "Oui, dès une pièce, avec un minimum de 15 € HT de pièces par commande, hors livraison. Le devis indique le total et le prix effectif par pièce pour la quantité choisie." },
      { q: "Le bois brûle-t-il sur les bords ?", a: "La découpe laser laisse un chant légèrement bruni, plus ou moins marqué selon l'essence. C'est la signature de la découpe laser sur bois." },
    ],
    related: ["/gravure-laser-bois", "/lettres-et-prenoms-en-bois", "/maquette-architecture", "/objets-bois-personnalises"],
    extraLinks: [["/fabrication-a-la-demande/sous-traitance-decoupe-laser", "Sous-traitance bois et tilleul"]],
  },
  {
    slug: "/gravure-laser-bois",
    nav: "Gravure laser bois",
    audience: "Créateurs, cadeaux, signalétique",
    title: "Gravure laser bois personnalisée : texte, logo, photo | Milimatiere",
    description: "Gravure laser sur bois massif : prénoms, logos, textes et photos sur tilleul, chêne, noyer ou érable. Découpe et gravure dans la même pièce, prix en ligne.",
    h1: "Gravure laser sur bois",
    intro: "Textes, logos, motifs ou photographies : le laser marque le bois en profondeur, sans encre ni vernis, avec un contraste brun qui ne s'efface pas. Découpe et gravure peuvent se faire sur la même pièce.",
    instant: true,
    blocks: [
      {
        h2: "Deux façons de graver",
        items: [
          ["Gravure vectorielle", "Le laser suit les traits de votre DXF ou SVG : écritures fines, contours, repères. Mettez les tracés à graver sur un calque nommé « gravure » ou en bleu."],
          ["Gravure d'image", "Une image PNG ou JPG est gravée ligne par ligne : aplats, dégradés, photos. Le prix suit la surface gravée."],
        ],
      },
      {
        h2: "Quel bois choisir pour graver",
        items: [
          ["Tilleul et érable", "Bois clairs et homogènes : le meilleur contraste pour les détails et les photos."],
          ["Chêne et frêne", "Le veinage reste visible sous la gravure, rendu plus rustique."],
          ["Noyer et merisier", "Gravure plus sombre sur fond chaud, élégante sur les plaques et coffrets."],
        ],
      },
    ],
    faq: [
      { q: "Peut-on graver une photo sur du bois ?", a: "Oui. Importez une image PNG ou JPG, indiquez la taille souhaitée, et le prix se calcule selon la surface gravée." },
      { q: "La gravure laser part-elle avec le temps ?", a: "Non : le laser brûle la surface du bois, la marque fait partie de la matière." },
      { q: "Peut-on graver et découper la même pièce ?", a: "Oui. Dans votre fichier, séparez les traits de découpe et ceux de gravure (calque « gravure » ou couleur bleue)." },
    ],
    related: ["/decoupe-laser-bois", "/objets-bois-personnalises", "/lettres-et-prenoms-en-bois"],
  },
  {
    slug: "/lettres-et-prenoms-en-bois",
    nav: "Lettres et prénoms en bois",
    audience: "Décoration, chambres d'enfant, événements",
    title: "Lettres et prénoms en bois découpés sur mesure | Milimatiere",
    description: "Lettres en bois et prénoms découpés au laser dans la police de votre choix : tilleul, peuplier, chêne ou noyer, de 1 à 4 mm. Prix immédiat avec votre fichier.",
    h1: "Lettres et prénoms en bois, découpés sur mesure",
    intro: "Prénom pour une chambre, initiales pour un mariage, mot pour une vitrine ou lettres pour un panneau : dessinez votre texte dans la police de votre choix, vectorisez-le, et nous le découpons dans le bois que vous choisissez.",
    instant: true,
    blocks: [
      {
        h2: "Réussir un prénom en bois",
        items: [
          ["Lettres attachées", "Avec une police cursive, les lettres se touchent et le prénom sort d'une seule pièce, plus solide."],
          ["Épaisseur", "3 ou 4 mm pour un prénom posé ou fixé au mur ; 1,5 à 2 mm pour une décoration légère à coller."],
          ["Détails fins", "Évitez les jambages plus fins que l'épaisseur du bois : ils cassent. L'analyse du fichier vous les signale."],
          ["Texte vectorisé", "Convertissez le texte en tracés (« vectoriser » ou « créer les contours ») avant l'export en SVG ou DXF."],
        ],
      },
      {
        h2: "Pour les créateurs qui vendent des prénoms en bois",
        text: "Si vous fabriquez des prénoms et des lettres pour votre boutique, le prix est calculé pour chaque quantité et un compte professionnel vous permet de recommander vos modèles. Les fichiers restent privés et ne sont jamais publiés.",
      },
    ],
    faq: [
      { q: "Quelle taille maximale pour un prénom en bois ?", a: "Jusqu'au format A3, 420 × 297 mm, en prix immédiat. Un prénom plus long peut être découpé en plusieurs parties ou chiffré sur devis." },
      { q: "Puis-je utiliser n'importe quelle police ?", a: "Oui, tant que le texte est vectorisé dans votre fichier. Vérifiez que vous avez le droit d'utiliser la police pour un usage commercial si vous revendez." },
      { q: "Les lettres sont-elles peintes ?", a: "Non, elles sont livrées en bois brut, prêtes à peindre, vernir ou huiler." },
    ],
    related: ["/decoupe-laser-bois", "/objets-bois-personnalises", "/gravure-laser-bois"],
  },
  {
    slug: "/objets-bois-personnalises",
    nav: "Créateurs d'objets en bois",
    audience: "Créateurs, boutiques en ligne, artisans",
    title: "Fabrication d'objets en bois personnalisés pour créateurs | Milimatiere",
    description: "Créateurs d'objets déco en bois personnalisés : faites découper et graver vos créations au laser, de la pièce unique à la série, avec un prix en ligne.",
    h1: "Vos créations en bois, découpées et gravées pour vous",
    intro: "Décorations, plaques gravées, dessous de verre, marque-pages, ornements, puzzles : vous dessinez, nous découpons et gravons. Commandez un prototype, puis la série quand le modèle est validé.",
    instant: true,
    blocks: [
      {
        h2: "Ce que les créateurs nous confient",
        items: [
          ["Décorations murales", "Silhouettes, mandalas, cartes, lettres et prénoms."],
          ["Plaques gravées", "Plaques de porte, plaques de boîte aux lettres, étiquettes et logos."],
          ["Petits objets", "Marque-pages, porte-clés, ornements de sapin, magnets, dessous de verre."],
          ["Pièces d'assemblage", "Boîtes à encoches, présentoirs, puzzles et jeux."],
        ],
      },
      {
        h2: "Du prototype à la série",
        text: "Commandez une pièce pour valider le rendu, puis la quantité dont vous avez besoin : le prix par pièce est recalculé à chaque palier. Avec un compte professionnel, vos pièces récurrentes sont enregistrées pour être recommandées sans renvoyer le fichier.",
      },
    ],
    faq: [
      { q: "Mes fichiers restent-ils confidentiels ?", a: "Oui. Vos fichiers sont stockés de façon privée et ne sont jamais publiés ni réutilisés." },
      { q: "Pouvez-vous expédier directement à mes clients ?", a: "Contactez-nous pour en parler : chaque demande est étudiée selon le volume." },
      { q: "Quel bois pour des objets à offrir ?", a: "Noyer, chêne et merisier pour un rendu haut de gamme ; tilleul et érable pour une gravure très lisible." },
    ],
    related: ["/decoupe-laser-bois", "/gravure-laser-bois", "/lettres-et-prenoms-en-bois"],
  },
  {
    slug: "/maquette-architecture",
    nav: "Maquette d'architecture",
    audience: "Architectes, maquettistes, étudiants",
    title: "Découpe laser pour maquette d'architecture | Milimatiere",
    description: "Architectes et maquettistes : faites découper au laser les planches de vos maquettes d'architecture en tilleul, peuplier ou bouleau, de 1 à 4 mm, format A3, prix en ligne.",
    h1: "Découpe laser pour maquettes d'architecture",
    intro: "Façades, planchers, courbes de niveau, ossatures : envoyez les planches de votre maquette en DXF, choisissez l'épaisseur, et recevez des pièces découpées au dixième, prêtes à assembler.",
    instant: true,
    blocks: [
      {
        h2: "Pourquoi le tilleul pour les maquettes",
        text: "Le tilleul a un grain très fin et sans nœud : les ouvertures de fenêtres, les menuiseries et les petits détails restent nets, et la gravure des calepinages reste lisible. Peuplier et bouleau conviennent aux grandes surfaces et aux socles.",
      },
      {
        h2: "Préparer les planches de votre maquette",
        items: [
          ["Une planche par épaisseur", "Regroupez dans un même fichier les pièces de même épaisseur : le prix tient compte de l'imbrication."],
          ["Format A3", "Chaque pièce doit tenir dans 420 × 297 mm. Découpez les grandes façades en plusieurs éléments."],
          ["Gravure des détails", "Joints, calepinage, menuiseries : placez ces traits sur un calque « gravure » pour qu'ils soient gravés et non découpés."],
          ["Échelle", "Exportez à l'échelle de la maquette, en millimètres. L'analyse affiche les cotes pour vérifier."],
        ],
      },
      {
        h2: "Courbes de niveau et sites",
        text: "Pour un terrain en courbes de niveau, chaque courbe devient une plaque : exportez-les dans un seul fichier et choisissez l'épaisseur qui correspond à l'équidistance à votre échelle.",
      },
    ],
    faq: [
      { q: "Quelle précision pour une maquette ?", a: "La tolérance annoncée est de ± 0,1 mm sur les épaisseurs de 1 à 3 mm, et ± 0,2 mm en 4 mm." },
      { q: "Peut-on découper du carton ou du MDF ?", a: "Pas actuellement : seules les références de la banque de matières sont proposées." },
      { q: "Je suis étudiant en architecture, puis-je commander ?", a: "Oui, dès une pièce, sans compte professionnel." },
    ],
    related: ["/decoupe-laser-bois", "/gravure-laser-bois", "/professionnels"],
  },
  {
    slug: "/decoupe-laser-inox",
    nav: "Découpe laser inox",
    audience: "Industrie, bureaux d'études, agencement",
    title: "Découpe laser inox sur mesure : étude et devis | Milimatiere",
    description: "Pièces en inox découpées au laser à partir de votre plan DXF : chaque demande est étudiée (nuance, épaisseur, quantité) avant un devis ferme. Pas de prix en ligne.",
    h1: "Découpe laser inox : étude sur devis",
    intro: "Platines, équerres, plaques, pièces de machine ou d'agencement : envoyez votre plan avec la nuance, l'épaisseur et la quantité. Chaque demande est étudiée avant de vous proposer un prix ferme ; il n'y a pas de prix immédiat pour l'inox.",
    instant: false,
    blocks: [
      {
        h2: "Nuances étudiées sur devis",
        items: [
          ["Inox 304 (1.4301)", "Étude sur devis. Épaisseurs et formats confirmés à l'étude de votre plan."],
          ["Inox 316L (1.4404)", "Étude sur devis, pour les milieux humides, marins ou alimentaires."],
          ["Inox brossé", "Étude sur devis ; précisez le grain et le sens du brossage."],
        ],
      },
      {
        h2: "Comment se passe la demande",
        text: "Vous envoyez votre plan et les informations ci-dessous. Nous vérifions la faisabilité (nuance, épaisseur, format, trous, tolérances) et vous répondons avec un devis ferme et une date possible, ou nous vous disons si la pièce ne peut pas être réalisée. Rien n'est engagé avant votre accord.",
      },
    ],
    faq: [
      { q: "Quelle épaisseur maximale en inox ?", a: "Elle dépend de la nuance, du format et de la pièce : elle est confirmée à l'étude de votre plan, avant tout devis ferme." },
      { q: "Pourquoi pas de prix immédiat ?", a: "Le prix immédiat est réservé au bois découpé à l'atelier. Pour l'inox, chaque pièce est étudiée avant de vous proposer un prix ferme." },
      { q: "Quel diamètre de trou minimum ?", a: "En règle générale, un trou au moins égal à l'épaisseur de la tôle ; c'est vérifié sur votre plan." },
      { q: "Proposez-vous le pliage ?", a: "Décrivez la pièce dans votre demande : c'est étudié au cas par cas." },
    ],
    related: ["/decoupe-laser-acier", "/decoupe-laser-aluminium", "/professionnels"],
    metalQuote: {
      material: "Inox",
      checklist: [
        ["Plan", "DXF à l'échelle 1, en millimètres, ou PDF coté."],
        ["Nuance", "304, 316L, brossé, ou à conseiller selon l'usage."],
        ["Épaisseur", "En millimètres."],
        ["Quantité", "Pour cette commande, et la série prévue s'il y en a une."],
        ["État de surface", "2B, brossé (grain, sens), film de protection, ébavurage."],
        ["Date souhaitée", "Indicative : la date possible est confirmée avec le devis."],
      ],
    },
  },
  {
    slug: "/decoupe-laser-acier",
    nav: "Découpe laser acier",
    audience: "Industrie, maintenance, serrurerie",
    title: "Découpe laser acier sur mesure : S235, S355, galvanisé | Milimatiere",
    description: "Découpe laser acier S235, S355, laminé à froid et galvanisé, étudiée sur devis à partir de votre plan DXF : nuance, épaisseur et quantité confirmées avant prix ferme.",
    h1: "Découpe laser acier sur mesure",
    intro: "Platines de fixation, goussets, brides, pièces de rechange et prototypes : envoyez votre plan DXF, choisissez la nuance et l'épaisseur, et recevez un devis pour vos pièces en acier.",
    instant: false,
    blocks: [
      {
        h2: "Nuances d'acier proposées",
        items: [
          ["S235JR", "Acier de construction courant, soudable. Étude sur devis."],
          ["S355", "Plus résistant, pour les pièces sollicitées."],
          ["Laminé à froid", "Surface lisse et épaisseurs fines, pour les pièces visibles."],
          ["Galvanisé", "Protégé contre la corrosion, pour l'extérieur."],
        ],
      },
      {
        h2: "Pour les services achats et bureaux d'études",
        text: "Un compte professionnel regroupe vos devis, vos commandes et vos factures, avec plusieurs utilisateurs et des droits par rôle. Vos pièces récurrentes sont enregistrées pour être recommandées rapidement.",
      },
    ],
    faq: [
      { q: "Peut-on commander une seule pièce en acier ?", a: "Oui, la demande de devis est possible dès une pièce." },
      { q: "Quels formats de fichier ?", a: "DXF de préférence ; DWG, PDF et AI sont acceptés et contrôlés avant chiffrage." },
    ],
    related: ["/decoupe-laser-inox", "/decoupe-laser-aluminium", "/professionnels"],
  },
  {
    slug: "/decoupe-laser-aluminium",
    nav: "Découpe laser aluminium",
    audience: "Industrie, prototypage, agencement",
    title: "Découpe laser aluminium sur mesure : 5754, 5083, 6082 | Milimatiere",
    description: "Découpe laser aluminium 1050, 5754, 5083 et 6082, laiton et cuivre, étudiée sur devis à partir de votre plan DXF : alliage, épaisseur et quantité confirmés avant prix ferme.",
    h1: "Découpe laser aluminium, laiton et cuivre",
    intro: "Capots, supports, plaques, pièces de prototype ou d'agencement : choisissez l'alliage et l'épaisseur, importez votre DXF, et recevez un devis pour vos pièces.",
    instant: false,
    blocks: [
      {
        h2: "Alliages proposés",
        items: [
          ["Aluminium 1050", "Très malléable, pour le pliage et la décoration."],
          ["Aluminium 5754", "Polyvalent, pliable et soudable."],
          ["Aluminium 5083", "Bonne tenue en milieu marin."],
          ["Aluminium 6082", "Plus rigide, pour les pièces mécaniques."],
          ["Laiton et cuivre", "Plaques décoratives, pièces électriques et signalétique."],
        ],
      },
    ],
    faq: [
      { q: "L'aluminium est-il livré protégé ?", a: "Les tôles sont livrées avec leur film de protection quand la référence en comporte un." },
      { q: "Pouvez-vous graver l'aluminium ?", a: "Oui, la gravure de textes et de logos est possible et chiffrée dans le même devis." },
    ],
    related: ["/decoupe-laser-inox", "/decoupe-laser-acier", "/professionnels"],
  },
];

export const landingBySlug = (slug: string) => LANDINGS.find((l) => l.slug === slug);
