"use client";
import { useState } from "react";
import { useApi, ErrorNote } from "@/components/fabrication/client";

type Init = { brand_name: string; packing_slip: string; packing_instructions: string; return_address: Record<string, string>; authorized_senders: string[] };

export function SettingsForm({ init, demo }: { init: Init; demo: boolean }) {
  const { call, busy, error } = useApi();
  const [saved, setSaved] = useState(false);
  const ra = init.return_address;
  return (
    <form className="space-y-8" onSubmit={async (e) => {
      e.preventDefault(); if (demo) return;
      const f = new FormData(e.currentTarget); const g = (k: string) => ((f.get(k) as string) ?? "").trim();
      const addr = { name: g("ra_name"), line1: g("ra_line1"), line2: g("ra_line2"), postal_code: g("ra_postal_code"), city: g("ra_city"), country: g("ra_country") };
      const r = await call("/api/espace-pro/compte", { action: "parametres", brand_name: g("brand_name"), packing_slip: g("packing_slip"), packing_instructions: g("packing_instructions"), return_address: addr.line1 ? addr : undefined, authorized_senders: g("authorized_senders").split(/[\s,;]+/).filter(Boolean) });
      setSaved(!!r);
    }}>
      <fieldset className="card grid gap-4 p-5 sm:grid-cols-2"><legend className="px-1 font-bold">Marque blanche</legend>
        <div><label className="label" htmlFor="brand_name">Nom commercial affiché</label><input id="brand_name" name="brand_name" defaultValue={init.brand_name} className="input" /></div>
        <div><label className="label" htmlFor="packing_slip">Bon de livraison</label><select id="packing_slip" name="packing_slip" defaultValue={init.packing_slip} className="input"><option value="neutre">Neutre</option><option value="marque">À mon nom commercial</option><option value="aucun">Aucun bon dans le colis</option></select></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="packing_instructions">Consignes d&apos;emballage</label><textarea id="packing_instructions" name="packing_instructions" rows={3} defaultValue={init.packing_instructions} className="input" /></div>
        <p className="text-xs text-black/65 sm:col-span-2">Le logo et l&apos;impression d&apos;éléments à votre marque se configurent avec l&apos;atelier lors de la validation.</p>
      </fieldset>
      <fieldset className="card grid gap-4 p-5 sm:grid-cols-2"><legend className="px-1 font-bold">Adresse d&apos;expéditeur ou de retour autorisée</legend>
        <div className="sm:col-span-2"><label className="label" htmlFor="ra_name">Nom</label><input id="ra_name" name="ra_name" defaultValue={ra.name} className="input" /></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="ra_line1">Adresse</label><input id="ra_line1" name="ra_line1" defaultValue={ra.line1} className="input" /></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="ra_line2">Complément</label><input id="ra_line2" name="ra_line2" defaultValue={ra.line2} className="input" /></div>
        <div><label className="label" htmlFor="ra_postal_code">Code postal</label><input id="ra_postal_code" name="ra_postal_code" defaultValue={ra.postal_code} className="input" /></div>
        <div><label className="label" htmlFor="ra_city">Ville</label><input id="ra_city" name="ra_city" defaultValue={ra.city} className="input" /></div>
        <div><label className="label" htmlFor="ra_country">Pays</label><input id="ra_country" name="ra_country" defaultValue={ra.country ?? "France"} className="input" /></div>
        <p className="text-xs text-black/65 sm:col-span-2">Utilisée seulement si vous l&apos;autorisez, dans le respect des règles du transporteur.</p>
      </fieldset>
      <fieldset className="card p-5"><legend className="px-1 font-bold">Adresses autorisées à transférer des commandes</legend>
        <label className="label" htmlFor="authorized_senders">Une adresse par ligne</label>
        <textarea id="authorized_senders" name="authorized_senders" rows={3} defaultValue={init.authorized_senders.join("\n")} className="input font-mono text-sm" />
      </fieldset>
      <ErrorNote error={error} />
      {saved && <p role="status" className="text-sm text-kaki-dark">Paramètres enregistrés.</p>}
      <button className="btn btn-orange" disabled={busy || demo}>Enregistrer</button>
    </form>
  );
}
