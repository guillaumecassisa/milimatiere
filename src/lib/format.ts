export const eur = (v: number) =>
  v.toLocaleString("fr-FR", { style: "currency", currency: "EUR", minimumFractionDigits: 2 }).replace(/[  ]/g, " ");
export const num = (v: number, d = 1) => v.toLocaleString("fr-FR", { maximumFractionDigits: d, minimumFractionDigits: 0 }).replace(/[  ]/g, " ");
export const mm = (v: number) => `${num(v, 1)} mm`;
export const kg = (v: number) => (v < 1 ? `${num(v * 1000, 0)} g` : `${num(v, 2)} kg`);

/** Coordonnées de l'entreprise : uniquement depuis la configuration (jamais inventées). */
export const company = () => ({
  name: "MILIMATIERE",
  legal: process.env.COMPANY_LEGAL_NAME ?? null,
  address: process.env.COMPANY_ADDRESS ?? null,
  siret: process.env.COMPANY_SIRET ?? null,
  vat: process.env.COMPANY_VAT ?? null,
  email: process.env.COMPANY_EMAIL ?? null,
  phone: process.env.COMPANY_PHONE ?? null,
});
