import { STATUS_LABELS, PRODUCT_STATUS_LABELS, type FulfillmentStatus, type ProductStatus } from "@/lib/fulfillment/types";

const TONE: Record<string, string> = {
  recue: "bg-black/5 text-black/75", a_valider: "bg-orange/15 text-orange-dark", informations_manquantes: "bg-orange/25 text-orange-dark",
  acceptee: "bg-kaki/15 text-kaki-dark", en_production: "bg-kaki/25 text-kaki-dark", controle_qualite: "bg-kaki/25 text-kaki-dark",
  emballee: "bg-kaki/25 text-kaki-dark", expediee: "bg-anthracite text-cream", livree: "bg-anthracite/80 text-cream",
  bloquee: "bg-orange text-anthracite", annulee: "bg-black/10 text-black/65", sav: "bg-orange text-anthracite",
};
export function StatusBadge({ status, wrap }: { status: string; wrap?: boolean }) {
  return <span className={`inline-block ${wrap ? "" : "whitespace-nowrap"} rounded-full px-2.5 py-0.5 text-xs font-bold ${TONE[status] ?? "bg-black/5"}`}>{STATUS_LABELS[status as FulfillmentStatus] ?? status}</span>;
}
const PTONE: Record<string, string> = { brouillon: "bg-black/5 text-black/75", soumis: "bg-orange/15 text-orange-dark", etude: "bg-orange/15 text-orange-dark", devis: "bg-orange/25 text-orange-dark", prototype: "bg-kaki/15 text-kaki-dark", valide: "bg-kaki/25 text-kaki-dark", actif: "bg-kaki text-cream", archive: "bg-black/10 text-black/65" };
export function ProductBadge({ status }: { status: string }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold ${PTONE[status] ?? "bg-black/5"}`}>{PRODUCT_STATUS_LABELS[status as ProductStatus] ?? status}</span>;
}
export function DemoNote() {
  return <p className="mb-6 rounded-xl bg-orange/10 px-4 py-2 text-sm text-orange-dark">Aperçu local avec des données fictives : aucune action n&apos;est enregistrée.</p>;
}
export const fmtDate = (s: string | null | undefined) => (s ? new Date(s).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" }) : "—");
export const fmtDateTime = (s: string | null | undefined) => (s ? new Date(s).toLocaleString("fr-FR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "—");
export const SOURCE_LABEL: Record<string, string> = { email: "E-mail", manuel: "Saisie", csv: "Import CSV", api: "API" };
