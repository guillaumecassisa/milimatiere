// Contenus éditoriaux du module (landing + pages SEO). Aucun délai, prix, avis ou capacité non validés.

export const SERVICES_AVAILABLE = [
  { title: "Découpe laser", text: "Formes, silhouettes, lettres, pièces d'assemblage et gabarits, à partir de vos fichiers SVG ou DXF." },
  { title: "Gravure laser", text: "Textes, prénoms, logos et motifs gravés dans la matière, sans encre ni étiquette." },
  { title: "Personnalisation à l'unité", text: "Chaque commande reçoit son prénom, sa date ou son message, repris de la commande de votre client." },
  { title: "Conditionnement et expédition", text: "Emballage neutre ou à vos consignes, envoi direct à votre client avec un bon de livraison sans prix." },
];
export const EXAMPLES = ["Plaques de porte et de boîte aux lettres", "Porte-clés et étiquettes", "Objets décoratifs et suspensions", "Cadeaux personnalisés", "Signalétique de petit format", "Accessoires et petites séries"];

export const FAQ_FAD = [
  { q: "Y a-t-il un minimum de commande ?", a: "Une commande peut contenir une seule pièce. Au tarif public affiché en ligne, un minimum de 15 € HT de pièces s'applique par commande, hors livraison. Une référence validée reçoit son propre tarif par palier, précisé dans son devis." },
  { q: "Quels fichiers dois-je fournir ?", a: "Des fichiers vectoriels SVG ou DXF pour la découpe et la gravure de traits, PDF accepté pour étude, PNG ou JPG pour la gravure d'images et les photos de référence." },
  { q: "Quels matériaux sont proposés ?", a: "Ceux de notre banque de matières. La matière de chaque référence est fixée lors de sa validation, pour que toutes les commandes soient identiques." },
  { q: "Mes designs restent-ils ma propriété ?", a: "Oui. Vos fichiers sont stockés de façon privée, utilisés uniquement pour fabriquer vos commandes et jamais proposés à d'autres clients. Vous confirmez détenir les droits sur les designs que vous envoyez." },
  { q: "Puis-je demander un prototype ?", a: "Oui, c'est conseillé avant une production régulière. Le prototype sert à valider le rendu, les dimensions et la personnalisation avant d'activer la référence." },
  { q: "Comment sont fixés les prix ?", a: "Chaque référence reçoit un tarif par palier de quantité, avec le coût de personnalisation et de conditionnement, après étude de faisabilité. Aucun prix n'est définitif avant cette validation." },
  { q: "Quels sont les délais ?", a: "Le délai estimé est indiqué pour chaque référence validée et dépend de la charge de l'atelier. Aucun délai n'est garanti tant qu'il n'a pas été confirmé pour votre commande." },
  { q: "Que se passe-t-il en cas de défaut ?", a: "Ouvrez un dossier SAV depuis la commande concernée : défaut de fabrication, erreur, dommage ou perte. Chaque dossier est étudié et rattaché à la commande d'origine." },
  { q: "Comment gérer les retours ?", a: "Vous restez l'interlocuteur de votre client. Les modalités de retour vers votre adresse ou la nôtre sont fixées dans les conditions de partenariat." },
  { q: "Qui livre et avec quel transporteur ?", a: "Nous expédions directement à votre client et le suivi apparaît dans votre espace. Le transporteur et le tarif d'envoi dépendent du colis et de la destination." },
  { q: "Que faites-vous des adresses de mes clients ?", a: "Elles servent uniquement à préparer et expédier leurs commandes. Aucune prospection, aucune revente, et une durée de conservation limitée." },
  { q: "Pouvez-vous vous connecter à ma boutique Etsy ou Shopify ?", a: "Pas encore directement. Vous pouvez saisir une commande dans votre espace ou importer un fichier CSV ; le transfert des e-mails de commande est en cours de mise en service. Les connexions aux boutiques passeront uniquement par leurs API officielles." },
];

export type FadPage = { slug: string; nav: string; makeable?: boolean; hook?: string; prepare?: boolean; title: string; description: string; h1: string; intro: string; blocks: { h2: string; text?: string; items?: [string, string][] }[]; faq: { q: string; a: string }[] };

export const FAD_PAGES: FadPage[] = [
  {
    slug: "gravure-laser-marque-blanche", nav: "Gravure laser en marque blanche",
    title: "Gravure laser en marque blanche pour e-commerçants | Milimatiere",
    description: "Faites graver vos produits personnalisés sous votre marque : nous gravons, emballons sans publicité et expédions directement à vos clients depuis la Provence.",
    h1: "Gravure laser en marque blanche",
    intro: "Vous vendez des objets gravés sous votre nom. Nous gravons chaque commande avec la personnalisation de votre client, puis l'expédions sans aucune mention de notre atelier.",
    blocks: [
      { h2: "Ce qui reste invisible pour votre client", items: [["Aucune publicité", "Pas de carte, de flyer ni de logo de notre atelier dans le colis."], ["Aucun prix de fabrication", "Le bon de livraison ne mentionne ni nos tarifs ni notre facture."], ["Votre identité", "Bon de livraison neutre, ou à votre nom commercial si vous le configurez."]] },
      { h2: "Comment chaque gravure est contrôlée", text: "Avant l'emballage, chaque commande passe un contrôle : texte gravé conforme à la commande, aspect, dimensions et quantité. Une commande non conforme repart en production avant de quitter l'atelier." },
      { h2: "Les textes que vos clients choisissent", text: "Prénoms, dates, courtes dédicaces : définissez pour chaque produit les champs de personnalisation et leur longueur maximale. Une personnalisation manquante ou trop longue bloque la commande et vous est signalée, au lieu d'être devinée." },
    ],
    faq: [{ q: "Puis-je mettre ma carte de remerciement dans le colis ?", a: "Indiquez-le dans les consignes d'emballage de votre espace : les modalités sont convenues lors de la validation de votre référence." }, { q: "Le colis porte-t-il votre adresse ?", a: "L'adresse d'expéditeur ou de retour peut être la vôtre si vous l'autorisez dans vos paramètres, dans le respect des règles du transporteur." }],
  },
  {
    slug: "sous-traitance-decoupe-laser", nav: "Sous-traitance découpe laser", makeable: true, prepare: true,
    hook: "Trop de commandes pour votre atelier ? Confiez-nous votre fabrication laser.",
    title: "Sous-traitance découpe et gravure laser bois et tilleul | Milimatiere",
    description: "Atelier à Mallemort : renfort ponctuel ou fabrication régulière de pièces en bois et tilleul, à partir de vos fichiers SVG/DXF. Devis, prototype et expédition selon projet.",
    h1: "Sous-traitance de découpe et gravure laser sur bois",
    intro: "Créateurs Etsy ou Shopify, ateliers et marques : votre machine tourne à plein, une grosse commande arrive ou vous partez en congés. Confiez-nous une partie de votre production en tilleul ou en bois massif, à l'unité ou en petite série, à partir de vos fichiers.",
    blocks: [
      { h2: "Comment se déroule un projet de sous-traitance ?", items: [
        ["1. Vous envoyez fichier et besoin", "SVG ou DXF à l'échelle, matière, épaisseur, quantité, gravure éventuelle et une photo de la pièce attendue."],
        ["2. Étude et devis", "Nous vérifions la faisabilité (contours, détails trop fins, format, essence) et vous proposons un prix et une date possible. Un prototype est réalisé si le rendu doit être validé."],
        ["3. Validation puis production", "Rien n'est fabriqué avant votre accord. Découpe, gravure, puis contrôle du lot : dimensions, aspect, texte gravé et quantité."],
        ["4. Livraison", "Pièces groupées dans votre atelier, ou envoi direct à vos clients avec un bon de livraison neutre, selon ce qui est convenu au devis."],
      ] },
      { h2: "Renfort ponctuel ou production régulière", items: [["Renfort ponctuel", "Une période chargée, une grosse commande : envoyez la demande, nous étudions la faisabilité et la date possible."], ["Production régulière", "Vos références sont validées une fois, puis commandées autant que nécessaire sans nouveau devis."]] },
    ],
    faq: [
      { q: "Travaillez-vous avec mes propres fichiers ?", a: "Oui, à partir de vos SVG ou DXF à l'échelle. Nous signalons les points qui posent problème avant la production : contours ouverts, détails trop fins, doublons." },
      { q: "Quels bois découpez-vous ?", a: "Le tilleul et neuf autres essences de bois massif (peuplier, bouleau, hêtre, chêne, noyer, frêne, érable, merisier, pin), de 1 à 4 mm d'épaisseur, jusqu'au format A3 (420 × 297 mm). Au-delà, ou pour le métal et le plexiglas, c'est sur devis." },
      { q: "Faites-vous de petites quantités ?", a: "Oui, dès une pièce. Au tarif public en ligne, un minimum de 15 € HT de pièces s'applique par commande, toutes pièces confondues et hors livraison. Une référence validée pour une production régulière a son propre tarif par palier, précisé dans son devis." },
      { q: "La gravure est-elle comprise dans les prix affichés ?", a: "Non : les prix indicatifs portent sur la découpe seule. La gravure est chiffrée selon votre fichier, en fonction de sa surface et de sa longueur de tracé." },
      { q: "Annoncez-vous un délai garanti ?", a: "Non. La date possible est donnée avec chaque devis, selon la quantité et la charge de l'atelier." },
      { q: "Pouvez-vous expédier directement à mes clients ?", a: "Oui si c'est convenu au devis, dans un colis neutre sans prix ni publicité. Les commandes se transmettent par saisie dans votre espace ou par import CSV ; il n'y a pas de connexion automatique à Etsy ou Shopify." },
      { q: "Où se trouve l'atelier ?", a: "À Mallemort, dans les Bouches-du-Rhône." },
    ],
  },
  {
    slug: "production-pour-createurs", nav: "Production pour créateurs",
    title: "Fabrication à la demande pour créateurs et marques | Milimatiere",
    description: "Créateurs et marques : faites fabriquer vos objets en bois découpés et gravés au laser, du prototype à la série, sans machine ni stock à constituer.",
    h1: "Votre production, sans machine ni stock",
    intro: "Vous dessinez vos objets et développez votre marque. Nous fabriquons vos références validées quand vos clients commandent, à l'unité ou en série selon la faisabilité.",
    blocks: [
      { h2: "Du dessin à la référence validée", items: [["1. Vous envoyez le design", "Fichiers, matière souhaitée, dimensions et options de personnalisation."], ["2. Nous étudions", "Faisabilité, tarif par palier de quantité et délai estimé."], ["3. Prototype si besoin", "Pour valider rendu et finitions."], ["4. Référence active", "Commandable depuis votre espace, par e-mail ou par import CSV."]] },
      { h2: "Pourquoi produire à la demande", text: "Vous ne payez que ce qui est commandé, vous testez un nouveau modèle sans investir dans un stock, et vous ajustez vos collections sans pièces invendues." },
      { h2: "Un catalogue privé à votre nom", text: "Chaque référence garde ses fichiers de production versionnés, ses photos de prototype, ses consignes d'emballage et la correspondance avec les SKU de votre boutique." },
    ],
    faq: [{ q: "Puis-je modifier une référence validée ?", a: "Oui. Une modification technique importante (matière, dimensions, champs de personnalisation) renvoie la référence en étude pour vérifier le tarif et la faisabilité." }, { q: "Mes modèles peuvent-ils être vendus à d'autres ?", a: "Non. Vos designs restent privés et ne sont jamais réutilisés pour un autre partenaire." }],
  },
  {
    slug: "fulfillment-ecommerce", nav: "Fulfillment e-commerce",
    title: "Expédition directe d'objets personnalisés pour e-commerce | Milimatiere",
    description: "Vendez des objets personnalisés sans les fabriquer : transmettez vos commandes Etsy, Shopify ou WooCommerce depuis votre espace ou par import CSV, nous fabriquons et expédions selon le devis.",
    h1: "Expédition directe de vos objets personnalisés",
    intro: "Vous vendez en ligne, nous fabriquons et livrons. Transmettez la commande depuis votre espace ou par import CSV : elle est rapprochée de votre référence validée et préparée pour la production. Le transfert direct des e-mails de commande est en cours de mise en service.",
    blocks: [
      { h2: "Trois façons de nous transmettre vos commandes", items: [["Transfert d'e-mail (mise en service en cours)", "Votre adresse dédiée recevra les notifications de vente transférées depuis Etsy, Shopify ou WooCommerce."], ["Espace professionnel", "Saisie d'une commande en quelques champs, avec plusieurs articles et destinataires."], ["Import CSV", "Export de votre boutique, correspondance des colonnes et rapport d'erreurs avant validation."]] },
      { h2: "Ce que vérifie la lecture automatique", text: "Référence de commande, SKU, quantité, personnalisation et adresse complète. Si un élément manque ou semble ambigu, la commande est mise en attente et une demande de précision vous est préparée. Rien n'est complété par supposition." },
      { h2: "Le suivi dans votre espace", text: "Chaque étape est visible : reçue, à valider, en production, contrôle qualité, expédiée. Le transporteur et le numéro de suivi apparaissent dès l'expédition pour que vous les transmettiez à votre client." },
    ],
    faq: [{ q: "Faut-il me donner l'accès à ma boutique ?", a: "Non, jamais votre mot de passe. Le transfert d'e-mail, en cours de mise en service, fonctionnera sans accès à votre boutique ; les futures connexions passeront par les API officielles des plateformes." }, { q: "Et si la même commande est transférée deux fois ?", a: "Elle est reconnue comme doublon grâce à son identifiant et à sa référence de commande, et n'est pas fabriquée deux fois." }],
  },
];
