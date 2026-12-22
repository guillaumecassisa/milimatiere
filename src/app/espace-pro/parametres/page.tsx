import { espaceContext } from "@/lib/fulfillment/queries";
import { inboundAddress } from "@/lib/fulfillment/server";
import { SettingsForm } from "./settings-form";

export default async function Page() {
  const ctx = (await espaceContext())!;
  const p = ctx.partner!;
  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold sm:text-4xl">Paramètres</h1>
      <section className="card p-5"><h2 className="font-bold">Transfert des commandes par e-mail</h2>
        <p className="mt-2 text-sm text-black/70">Adresse dédiée : <span className="select-all font-mono">{inboundAddress(p.inbound_token) ?? `identifiant ${p.inbound_token} (boîte en cours de mise en place)`}</span></p>
        <p className="mt-1 text-sm text-black/70">Seuls les messages envoyés depuis les adresses autorisées ci-dessous sont acceptés.</p>
      </section>
      {ctx.memberRole === "admin_entreprise" ? <SettingsForm init={{ brand_name: p.brand_name ?? "", packing_slip: p.packing_slip, packing_instructions: p.packing_instructions ?? "", return_address: (p.return_address as Record<string, string>) ?? {}, authorized_senders: p.authorized_senders ?? [] }} demo={ctx.demo} /> : <p className="text-black/70">Seul l&apos;administrateur de votre entreprise peut modifier ces paramètres.</p>}
    </div>
  );
}
