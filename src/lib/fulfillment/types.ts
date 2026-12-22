// Module « Fabrication à la demande & expédition en marque blanche » : types et règles partagés.

export const ORDER_STATUSES = [
  "recue", "informations_manquantes", "a_valider", "acceptee", "en_production", "controle_qualite",
  "emballee", "expediee", "livree", "bloquee", "annulee", "sav",
] as const;
export type FulfillmentStatus = (typeof ORDER_STATUSES)[number];

export const STATUS_LABELS: Record<FulfillmentStatus, string> = {
  recue: "Reçue", informations_manquantes: "Informations manquantes", a_valider: "À valider", acceptee: "Acceptée",
  en_production: "En production", controle_qualite: "Contrôle qualité", emballee: "Emballée", expediee: "Expédiée",
  livree: "Livrée", bloquee: "Bloquée", annulee: "Annulée", sav: "SAV",
};

/** Transitions autorisées : aucune commande ne saute la validation ni le contrôle qualité. */
export const TRANSITIONS: Record<FulfillmentStatus, FulfillmentStatus[]> = {
  recue: ["a_valider", "informations_manquantes", "annulee"],
  informations_manquantes: ["a_valider", "annulee", "bloquee"],
  a_valider: ["acceptee", "informations_manquantes", "bloquee", "annulee"],
  acceptee: ["en_production", "bloquee", "annulee"],
  en_production: ["controle_qualite", "bloquee"],
  controle_qualite: ["emballee", "en_production", "bloquee"],
  emballee: ["expediee", "bloquee"],
  expediee: ["livree", "sav"],
  livree: ["sav"],
  bloquee: ["a_valider", "acceptee", "en_production", "annulee"],
  annulee: [],
  sav: ["en_production", "livree", "annulee"],
};
export const canTransition = (from: FulfillmentStatus, to: FulfillmentStatus) => TRANSITIONS[from]?.includes(to) ?? false;

/** Colonnes du Kanban atelier. */
export const KANBAN: { key: string; label: string; statuses: FulfillmentStatus[] }[] = [
  { key: "valider", label: "À valider", statuses: ["recue", "a_valider", "informations_manquantes"] },
  { key: "produire", label: "À produire", statuses: ["acceptee"] },
  { key: "cours", label: "En cours", statuses: ["en_production"] },
  { key: "qc", label: "Contrôle qualité", statuses: ["controle_qualite"] },
  { key: "emballer", label: "À expédier", statuses: ["emballee"] },
  { key: "expedie", label: "Expédié", statuses: ["expediee"] },
];

export const PRODUCT_STATUSES = ["brouillon", "soumis", "etude", "devis", "prototype", "valide", "actif", "archive"] as const;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];
export const PRODUCT_STATUS_LABELS: Record<ProductStatus, string> = {
  brouillon: "Brouillon", soumis: "Soumis", etude: "En étude", devis: "Devis envoyé", prototype: "Prototype",
  valide: "Validé", actif: "Actif", archive: "Archivé",
};

export type PersonalizationField = { key: string; label: string; required: boolean; max?: number };
export type PriceTier = { min: number; unit_ht: number };

export type PartnerProduct = {
  id: string; company_id: string; sku: string; name: string; status: ProductStatus;
  process?: string | null; material?: string | null; thickness?: string | null; dimensions?: string | null;
  personalization_fields: PersonalizationField[];
  price_tiers: PriceTier[];
  personalization_ht: number; preparation_ht: number; packaging_ht: number;
  lead_days_estimate?: number | null;
};

export type Recipient = {
  name: string | null; line1: string | null; line2?: string | null;
  postal_code: string | null; city: string | null; country: string | null;
  phone?: string | null; email?: string | null;
};

export type ExtractedItem = {
  sku: string | null; name?: string | null; quantity: number | null; variant?: string | null;
  personalization: Record<string, string>;
};

export type Extraction = {
  external_ref: string | null;
  items: ExtractedItem[];
  recipient: Recipient;
  desired_date?: string | null;
  shipping_method?: string | null;
  notes?: string | null;
};

export type Anomaly = { code: string; message: string; field?: string };

export const EMPTY_RECIPIENT: Recipient = { name: null, line1: null, line2: null, postal_code: null, city: null, country: null, phone: null, email: null };

export const PLATFORMS = ["Etsy", "Shopify", "WooCommerce", "PrestaShop", "Wix", "Site sur mesure", "Autre"];
