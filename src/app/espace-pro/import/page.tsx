import { espaceContext } from "@/lib/fulfillment/queries";
import { CSV_EXAMPLE, CSV_FIELDS } from "@/lib/fulfillment/csv";
import { CsvImport } from "./csv-import";

export default async function Page() {
  const ctx = (await espaceContext())!;
  return (
    <div>
      <h1 className="text-3xl font-bold sm:text-4xl">Import CSV</h1>
      <p className="mt-2 max-w-[60ch] text-black/70">Importez l&apos;export des commandes de votre boutique. Une ligne par article ; les lignes d&apos;une même référence de commande sont regroupées. Vous voyez un aperçu avant toute création.</p>
      <a download="exemple-import-commandes.csv" href={`data:text/csv;charset=utf-8,${encodeURIComponent("\uFEFF" + CSV_EXAMPLE)}`} className="mt-4 inline-block text-sm font-semibold text-orange">Télécharger le fichier exemple</a>
      {ctx.partner!.status !== "actif" ? <p className="mt-6 text-black/70">L&apos;import s&apos;ouvre une fois votre espace validé.</p> : <CsvImport fields={Object.entries(CSV_FIELDS).map(([k, v]) => ({ key: k, label: v.label, required: v.required }))} demo={ctx.demo} />}
    </div>
  );
}
