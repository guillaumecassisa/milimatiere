"use client";
import { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";

const F = ({ label, name, type = "text", required = false, placeholder, pattern }: { label: string; name: string; type?: string; required?: boolean; placeholder?: string; pattern?: string }) => (
  <div>
    <label className="label" htmlFor={name}>{label}{required && " *"}</label>
    <input id={name} name={name} type={type} required={required} placeholder={placeholder} pattern={pattern} className="input" />
  </div>
);

export function ProForm({ available = true }: { available?: boolean }) {
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");
  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!available) return;
    setState("sending");
    try {
      const r = await fetch("/api/pro-application", { method: "POST", body: new FormData(e.currentTarget) });
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      // succès uniquement si le serveur confirme l'enregistrement complet
      if (r.ok && j.ok === true) setState("done");
      else { setState("error"); setMsg(j.error ?? "Envoi impossible. Votre demande n'a pas été enregistrée ; vous pouvez réessayer."); }
    } catch {
      setState("error");
      setMsg("Connexion impossible. Votre demande n'a pas été enregistrée ; vérifiez votre connexion et réessayez.");
    }
  };
  if (state === "done")
    return (
      <div className="card mt-8 p-8 text-center">
        <CheckCircle2 className="mx-auto text-kaki" size={40} />
        <p className="mt-3 font-display text-2xl font-bold">Demande envoyée</p>
        <p className="mt-2 text-black/65">Statut : <b>Demande envoyée</b>. Nous revenons vers vous après étude de votre dossier.</p>
      </div>
    );
  return (
    <form onSubmit={onSubmit} className="mt-8 space-y-8">
      {!available && <p role="status" className="rounded-xl bg-orange/10 px-4 py-3 text-sm text-orange-dark">Les demandes de compte professionnel ne sont pas encore ouvertes : la mise en service est en cours. Le formulaire est consultable mais l&apos;envoi est désactivé.</p>}
      <fieldset disabled={!available} className="min-w-0 space-y-8">
      <fieldset className="card grid gap-4 p-6 sm:grid-cols-2">
        <legend className="px-2 font-display text-lg font-bold">Entreprise</legend>
        <F label="Raison sociale" name="legal_name" required />
        <F label="Nom commercial" name="trade_name" />
        <F label="SIRET" name="siret" required pattern="\d{14}" placeholder="14 chiffres" />
        <F label="SIREN" name="siren" pattern="\d{9}" placeholder="9 chiffres" />
        <F label="N° TVA intracommunautaire" name="vat_number" placeholder="FR…" />
        <F label="Forme juridique" name="legal_form" placeholder="SAS, SARL, EI…" />
        <div className="sm:col-span-2">
          <label className="label">Secteur d&apos;activité *</label>
          <select name="sector" required className="select">
            {["Industrie", "Bureau d'études", "Artisan", "Architecte", "Designer", "Revendeur", "Agencement / décoration", "Signalétique", "Autre"].map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
      </fieldset>
      <fieldset className="card grid gap-4 p-6 sm:grid-cols-2">
        <legend className="px-2 font-display text-lg font-bold">Contact</legend>
        <F label="Nom du responsable" name="contact_name" required />
        <F label="E-mail professionnel" name="contact_email" type="email" required />
        <F label="Téléphone" name="contact_phone" type="tel" required />
      </fieldset>
      <fieldset className="card grid gap-4 p-6">
        <legend className="px-2 font-display text-lg font-bold">Adresses</legend>
        <F label="Adresse du siège" name="hq_address" required />
        <F label="Adresse de facturation (si différente)" name="billing_address" />
        <F label="Adresse de livraison (si différente)" name="delivery_address" />
      </fieldset>
      <fieldset className="card grid gap-4 p-6 sm:grid-cols-2">
        <legend className="px-2 font-display text-lg font-bold">Besoins</legend>
        <div>
          <label className="label">Volume mensuel estimé</label>
          <select name="monthly_volume" className="select">{["Moins de 500 € HT", "500 à 2 000 € HT", "2 000 à 10 000 € HT", "Plus de 10 000 € HT"].map((s) => <option key={s}>{s}</option>)}</select>
        </div>
        <div>
          <label className="label">Types de prestations</label>
          <div className="flex flex-wrap gap-3 pt-2 text-sm">
            {["Découpe métal", "Découpe bois", "Découpe plastique", "Gravure", "Séries"].map((s) => (
              <label key={s} className="flex items-center gap-1.5"><input type="checkbox" name="services" value={s} className="accent-orange" />{s}</label>
            ))}
          </div>
        </div>
        <div className="sm:col-span-2">
          <label className="label">Justificatifs (Kbis, etc.) — PDF ou image, 10 Mo max</label>
          <input type="file" name="documents" multiple accept=".pdf,.png,.jpg,.jpeg" className="input" />
        </div>
      </fieldset>
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" required className="mt-1 accent-orange" />J&apos;accepte que mes données soient traitées pour l&apos;étude de ma demande, conformément à la politique de confidentialité.</label>
      </fieldset>
      {state === "error" && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{msg}</p>}
      <button className="btn btn-orange" disabled={state === "sending" || !available}>{state === "sending" && <Loader2 className="animate-spin" size={16} />}Envoyer ma demande</button>
    </form>
  );
}
