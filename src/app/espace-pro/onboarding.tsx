"use client";
import { useState } from "react";
import { useApi, ErrorNote } from "@/components/fabrication/client";
import { PLATFORMS } from "@/lib/fulfillment/types";

export function Onboarding({ hasCompany, companyName }: { hasCompany: boolean; companyName: string | null }) {
  const { call, busy, error } = useApi();
  const [platforms, setPlatforms] = useState<string[]>([]);
  return (
    <form className="card p-6 sm:p-8" onSubmit={async (e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      await call("/api/espace-pro/compte", { action: "inscription", legal_name: (f.get("legal_name") as string) || companyName || "", trade_name: f.get("trade_name") || undefined, siret: f.get("siret") || "", shop_name: f.get("shop_name"), shop_url: f.get("shop_url") || "", platforms });
    }}>
      <h1 className="text-3xl font-bold">Créer mon espace professionnel</h1>
      <p className="mt-3 max-w-[60ch] text-black/70">Votre espace regroupe votre catalogue privé, vos commandes de fabrication et votre adresse de transfert des commandes. L&apos;atelier valide chaque nouvel espace avant l&apos;ouverture des commandes.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {!hasCompany && <>
          <div><label className="label" htmlFor="legal_name">Raison sociale ou nom<span className="text-orange"> *</span></label><input id="legal_name" name="legal_name" required minLength={2} className="input" /></div>
          <div><label className="label" htmlFor="trade_name">Nom commercial</label><input id="trade_name" name="trade_name" className="input" /></div>
          <div><label className="label" htmlFor="siret">SIRET</label><input id="siret" name="siret" inputMode="numeric" pattern="\d{14}" className="input" /></div>
        </>}
        <div><label className="label" htmlFor="shop_name">Nom de la boutique<span className="text-orange"> *</span></label><input id="shop_name" name="shop_name" required minLength={2} className="input" /></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="shop_url">Adresse de la boutique</label><input id="shop_url" name="shop_url" type="url" placeholder="https://" className="input" /></div>
        <fieldset className="sm:col-span-2"><legend className="label">Plateformes de vente</legend>
          <div className="flex flex-wrap gap-2">{PLATFORMS.map((p) => <label key={p} className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm ${platforms.includes(p) ? "border-anthracite bg-anthracite text-cream" : "border-black/15 bg-white"}`}><input type="checkbox" className="sr-only" checked={platforms.includes(p)} onChange={() => setPlatforms(platforms.includes(p) ? platforms.filter((x) => x !== p) : [...platforms, p])} />{p}</label>)}</div>
        </fieldset>
      </div>
      <ErrorNote error={error} />
      <button className="btn btn-orange mt-6" disabled={busy}>{busy ? "Création…" : "Créer mon espace"}</button>
    </form>
  );
}
