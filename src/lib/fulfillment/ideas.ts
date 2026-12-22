// Idées de produits en bois à vendre en ligne. Aucune donnée de vente : seulement des formats et des matières réelles du catalogue.
import type { ShapeSpec } from "../geometry/shapes";

export type Idea = { slug: string; name: string; pitch: string; shape: ShapeSpec; materialId: string; thickness: number; dims: string; perso: string };

export const IDEAS: Idea[] = [
  { slug: "porte-cles", name: "Porte-clés gravé", pitch: "Petit et léger à expédier : le produit d'appel des boutiques de personnalisation.", shape: { shape: "rectangle", width: 60, height: 30, radius: 5, hole: 4 }, materialId: "tilleul", thickness: 3, dims: "60 × 30 mm, trou Ø 4", perso: "Prénom, initiales, date" },
  { slug: "dessous-de-verre", name: "Dessous de verre", pitch: "Vendu par lots de quatre ou six, avec un motif ou un monogramme gravé.", shape: { shape: "rond", diameter: 95 }, materialId: "noyer", thickness: 4, dims: "Ø 95 mm", perso: "Monogramme, nom de famille" },
  { slug: "plaque-de-porte", name: "Plaque de porte", pitch: "Chambre d'enfant, bureau, maison d'hôtes : un nom et un décor gravés.", shape: { shape: "rectangle", width: 150, height: 60, radius: 6 }, materialId: "chene", thickness: 3, dims: "150 × 60 mm", perso: "Prénom, nom, numéro" },
  { slug: "suspension-hexagonale", name: "Suspension décorative", pitch: "Décoration de sapin ou de fenêtre, déclinable à chaque saison.", shape: { shape: "hexagone", acrossFlats: 80, hole: 3 }, materialId: "bouleau", thickness: 3, dims: "80 mm entre plats, trou Ø 3", perso: "Prénom, année" },
  { slug: "etiquette-cadeau", name: "Étiquette cadeau", pitch: "À glisser sur un paquet ou une bouteille, puis à garder en souvenir.", shape: { shape: "rectangle", width: 70, height: 40, radius: 4, hole: 4 }, materialId: "peuplier", thickness: 2, dims: "70 × 40 mm, trou Ø 4", perso: "Message court, prénom" },
  { slug: "marque-place", name: "Marque-place", pitch: "Mariages, baptêmes, repas de fête : une pièce par invité, prénom gravé.", shape: { shape: "rectangle", width: 90, height: 35, radius: 3 }, materialId: "bouleau", thickness: 3, dims: "90 × 35 mm", perso: "Prénom de chaque invité" },
  { slug: "medaillon", name: "Médaillon souvenir", pitch: "Naissance, mariage, départ en retraite : une date et quelques mots.", shape: { shape: "rond", diameter: 60, hole: 3 }, materialId: "merisier", thickness: 3, dims: "Ø 60 mm, trou Ø 3", perso: "Date, dédicace courte" },
  { slug: "plaque-murale", name: "Plaque murale A4", pitch: "Citation, carte de la ville ou silhouette : la grande pièce de la boutique.", shape: { shape: "rectangle", width: 297, height: 210, radius: 8 }, materialId: "noyer", thickness: 4, dims: "297 × 210 mm", perso: "Texte, nom, coordonnées" },
];
export const ideaBySlug = (s?: string | null) => IDEAS.find((i) => i.slug === s);
