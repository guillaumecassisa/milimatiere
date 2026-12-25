"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Paperclip, X } from "lucide-react";
import { PLATFORMS } from "@/lib/fulfillment/types";
import { track } from "@/lib/client/track";

const STEPS = ["Vous", "Votre projet", "Fichiers et envoi"];
const ACCEPT = [".svg", ".dxf", ".pdf", ".png", ".jpg", ".jpeg"];

function F({ label, name, type = "text", required, hint, ...rest }: { label: string; name: string; type?: string; required?: boolean; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label className="label" htmlFor={name}>{label}{required && <span className="text-orange"> *</span>}</label>
      <input id={name} name={name} type={type} required={required} className="input" {...rest} />
      {hint && <p className="mt-1 text-xs text-black/65">{hint}</p>}
    </div>
  );
}
function S({ label, name, options, required }: { label: string; name: string; options: [string, string][]; required?: boolean }) {
  return (
    <div>
      <label className="label" htmlFor={name}>{label}{required && <span className="text-orange"> *</span>}</label>
      <select id={name} name={name} required={required} className="input" defaultValue=""><option value="" disabled={required}>Choisir…</option>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
    </div>
  );
}

/** Informations utiles au devis (facultatives) : signalées avant l'envoi si elles manquent. */
function missingInfo(el: HTMLFormElement, files: File[]): { label: string; step: number }[] {
  const v = (n: string) => ((el.elements.namedItem(n) as HTMLInputElement | null)?.value ?? "").trim();
  const out: { label: string; step: number }[] = [];
  if (!files.some((f) => /\.(dxf|svg)$/i.test(f.name))) out.push({ label: files.length ? "un fichier DXF ou SVG (seules des images ou un PDF sont joints)" : "un fichier DXF ou SVG, ou à défaut une photo", step: 2 });
  if (!v("dimensions")) out.push({ label: "les dimensions", step: 1 });
  if (!v("material")) out.push({ label: "la matière", step: 1 });
  if (!v("thickness")) out.push({ label: "l'épaisseur", step: 1 });
  if (!v("quantity")) out.push({ label: "la quantité", step: 1 });
  if (!v("process")) out.push({ label: "découpe, gravure ou les deux", step: 1 });
  if (!v("desired_date")) out.push({ label: "la date souhaitée", step: 1 });
  if (!v("delivery_mode") && !v("ship_country")) out.push({ label: "la destination (livraison groupée ou envoi à vos clients, pays)", step: 1 });
  return out;
}

export function RequestForm({ available = true }: { available?: boolean }) {
  const form = useRef<HTMLFormElement>(null);
  const [step, setStep] = useState(0);
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const submissionId = useRef<string | null>(null);
  const [missing, setMissing] = useState<{ label: string; step: number }[] | null>(null);

  const stepValid = () => {
    const el = form.current!;
    const fields = [...el.querySelectorAll<HTMLInputElement>(`[data-step="${step}"] input, [data-step="${step}"] select, [data-step="${step}"] textarea`)];
    for (const f of fields) if (!f.checkValidity()) { f.reportValidity(); return false; }
    return true;
  };
  const goTo = (n: number) => { setStep(n); setError(null); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const next = () => { if (stepValid()) { if (step + 1 === STEPS.length - 1) setMissing(missingInfo(form.current!, files)); goTo(step + 1); } };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!stepValid()) return;
    setBusy(true); setError(null);
    const fd = new FormData(form.current!);
    fd.delete("files"); files.forEach((f) => fd.append("files", f));
    fd.set("submission_id", (submissionId.current ??= crypto.randomUUID()));
    try {
      const r = await fetch("/api/fabrication/demande", { method: "POST", body: fd });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error([j.error, ...(j.details ?? [])].filter(Boolean).join(" ") || "Envoi impossible.");
      setDone(j.number);
      track("devis_form_sent");
    } catch (err) { setError(err instanceof Error ? err.message : "Envoi impossible."); }
    finally { setBusy(false); }
  }

  if (done) return (
    <div className="card mt-10 p-8" role="status">
      <CheckCircle2 className="text-kaki" size={32} />
      <h2 className="mt-4 text-2xl font-bold">Demande {done} enregistrée</h2>
      <p className="mt-2 max-w-[60ch] text-black/70">L&apos;atelier étudie votre projet et revient vers vous par e-mail. Gardez ce numéro pour toute question.</p>
      <div className="mt-6 flex flex-wrap gap-3"><Link href="/espace-pro" className="btn btn-orange">Créer mon espace professionnel</Link><Link href="/fabrication-a-la-demande" className="btn btn-ghost">Retour</Link></div>
    </div>
  );

  return (
    <form ref={form} onSubmit={submit} onInput={() => track("devis_form_start", { once: true })} className="mt-8" noValidate={false}>
      {!available && <p role="status" className="mb-6 rounded-xl bg-orange/10 px-4 py-3 text-sm text-orange-dark">L&apos;envoi en ligne n&apos;est pas encore ouvert : la mise en service est en cours.</p>}
      <ol className="flex gap-2 text-sm" aria-label="Étapes">
        {STEPS.map((s, i) => <li key={s} aria-current={i === step ? "step" : undefined} className={`flex-1 rounded-full px-3 py-1.5 text-center font-semibold ${i === step ? "bg-anthracite text-cream" : i < step ? "bg-kaki/15 text-kaki-dark" : "bg-black/5 text-black/65"}`}><span className="tabular">{i + 1}.</span> <span className="hidden sm:inline">{s}</span></li>)}
      </ol>

      <div data-step="0" hidden={step !== 0} className="mt-8 grid gap-4 sm:grid-cols-2">
        <F label="Nom et prénom" name="contact_name" required autoComplete="name" minLength={2} />
        <F label="E-mail" name="email" type="email" required autoComplete="email" />
        <F label="Société" name="company_name" autoComplete="organization" />
        <F label="Nom de la boutique" name="shop_name" />
        <F label="Téléphone" name="phone" type="tel" autoComplete="tel" hint="Facultatif." />
        <F label="SIRET" name="siret" inputMode="numeric" pattern="\d{14}" hint="Pour les professionnels : 14 chiffres." />
        <F label="Adresse de la boutique" name="shop_url" type="url" placeholder="https://" />
        <S label="Plateforme de vente" name="platform" options={PLATFORMS.map((p) => [p, p])} />
        <F label="Pays d'expédition des commandes" name="ship_country" placeholder="France" />
        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      </div>

      <div data-step="1" hidden={step !== 1} className="mt-8 grid gap-4 sm:grid-cols-2">
        <S label="Type de projet" name="project_type" required options={[["renfort", "Renfort urgent"], ["regulier", "Production régulière"], ["nouveau", "Nouveau produit"]]} />
        <S label="Procédé" name="process" options={[["decoupe", "Découpe laser"], ["gravure", "Gravure laser"], ["decoupe_gravure", "Découpe et gravure"], ["a_definir", "À définir avec l'atelier"]]} />
        <F label="Matière souhaitée" name="material" placeholder="ex. chêne 3 mm" />
        <F label="Épaisseur" name="thickness" placeholder="ex. 3 mm" />
        <F label="Dimensions" name="dimensions" placeholder="ex. 150 × 80 mm" />
        <F label="Quantité" name="quantity" type="number" min={1} />
        <F label="Fréquence" name="frequency" placeholder="ex. chaque semaine" />
        <F label="Volume mensuel estimé" name="monthly_volume" placeholder="ex. 50 pièces" />
        <div className="sm:col-span-2"><label className="label" htmlFor="variants">Variantes et couleurs</label><textarea id="variants" name="variants" rows={2} maxLength={500} className="input" /></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="personalization">Options de personnalisation</label><textarea id="personalization" name="personalization" rows={2} maxLength={500} className="input" placeholder="ex. prénom gravé, 15 caractères maximum" /></div>
        <F label="Date souhaitée" name="desired_date" type="date" hint="Indicative : la date possible est confirmée après étude." />
        <S label="Emballage" name="packaging" options={[["neutre", "Neutre"], ["personnalise", "Personnalisé"], ["standard", "Sans préférence"]]} />
        <S label="Livraison" name="delivery_mode" options={[["directe", "Directe à mes clients"], ["groupee", "Groupée à mon adresse"]]} />
        <S label="Prototype ou échantillon avant production" name="prototype" options={[["oui", "Oui"], ["non", "Non"]]} />
      </div>

      <div data-step="2" hidden={step !== 2} className="mt-8 space-y-5">
        <div>
          <p className="label">Fichiers source et photos</p>
          <label className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-black/15 bg-white px-4 py-8 text-center hover:border-anthracite">
            <Paperclip size={22} />
            <span className="font-semibold">Ajouter des fichiers</span>
            <span className="text-xs text-black/65">SVG, DXF, PDF, PNG ou JPG · 25 Mo par fichier · 10 fichiers maximum</span>
            <input type="file" multiple className="sr-only" onChange={(e) => { const add = [...(e.target.files ?? [])]; const bad = add.filter((f) => !ACCEPT.some((x) => f.name.toLowerCase().endsWith(x))); setError(bad.length ? `Format non accepté : ${bad.map((b) => b.name).join(", ")}` : null); setFiles((cur) => [...cur, ...add.filter((f) => !bad.includes(f))].slice(0, 10)); e.target.value = ""; }} />
          </label>
          {files.length > 0 && <ul className="mt-3 space-y-1 text-sm">{files.map((f, i) => <li key={i} className="flex items-center justify-between rounded-lg bg-white px-3 py-2"><span className="truncate">{f.name}</span><button type="button" aria-label={`Retirer ${f.name}`} onClick={() => setFiles(files.filter((_, j) => j !== i))}><X size={16} /></button></li>)}</ul>}
        </div>
        <div><label className="label" htmlFor="message">Votre message</label><textarea id="message" name="message" rows={5} maxLength={3000} className="input" placeholder="Contexte, usage, contraintes, questions…" /></div>
        <label className="flex items-start gap-3 text-sm"><input type="checkbox" name="rights_confirmed" value="oui" required className="mt-1 accent-orange" /> <span>Je confirme détenir les droits sur les designs, textes et images envoyés, et autorise leur utilisation pour la fabrication de mes commandes uniquement.<span className="text-orange"> *</span></span></label>
        <p className="text-xs text-black/65">Vos données servent à étudier votre demande et à vous recontacter. Vos fichiers sont stockés de façon privée.</p>
      </div>

      {step === STEPS.length - 1 && missing && missingInfo(form.current!, files).length > 0 && (
        <div role="status" className="mt-6 rounded-xl border border-black/10 bg-white px-4 py-3 text-sm">
          <p className="font-semibold">Pour un devis plus juste, il manque encore :</p>
          <ul className="mt-2 space-y-1">{missingInfo(form.current!, files).map((m) => <li key={m.label} className="flex flex-wrap items-baseline justify-between gap-2"><span>{m.label}</span>{m.step !== step && <button type="button" className="text-sm font-semibold text-orange-dark underline" onClick={() => goTo(m.step)}>Compléter</button>}</li>)}</ul>
          <p className="mt-2 text-xs text-black/65">Ces informations sont facultatives : vous pouvez envoyer la demande sans elles.</p>
        </div>
      )}
      {error && <p role="alert" className="mt-6 rounded-xl bg-orange/10 px-4 py-3 text-sm text-orange-dark">{error}</p>}
      <div className="mt-8 flex justify-between gap-3">
        {step > 0 ? <button type="button" className="btn btn-ghost" onClick={() => goTo(step - 1)}>Retour</button> : <span />}
        {step < STEPS.length - 1 ? <button type="button" className="btn btn-orange" onClick={next}>Continuer</button> : <button className="btn btn-orange" disabled={busy || !available}>{busy ? "Envoi…" : "Envoyer ma demande"}</button>}
      </div>
    </form>
  );
}
