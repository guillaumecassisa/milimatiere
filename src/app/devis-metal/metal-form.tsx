"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, Paperclip, X } from "lucide-react";
import { track } from "@/lib/client/track";

const ACCEPT = [".dxf", ".dwg", ".pdf", ".svg", ".step", ".stp", ".png", ".jpg", ".jpeg"];

function Field({ label, name, required, hint, children }: { label: string; name: string; required?: boolean; hint?: string; children?: React.ReactNode }) {
  return (
    <div>
      <label className="label" htmlFor={name}>{label}{required && <span className="text-orange"> *</span>}</label>
      {children}
      {hint && <p className="mt-1 text-xs text-black/65">{hint}</p>}
    </div>
  );
}

/** Demande de devis métal : enregistrée et notifiée comme un message de contact (catégorie devis), aucun prix calculé. */
export function MetalQuoteForm({ material, available }: { material: string; available: boolean }) {
  const form = useRef<HTMLFormElement>(null);
  const submissionId = useRef<string | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [msg, setMsg] = useState<string | null>(null);
  const [warned, setWarned] = useState(false);

  const v = (n: string) => ((form.current?.elements.namedItem(n) as HTMLInputElement | null)?.value ?? "").trim();
  const missing = () => [!files.length && "le plan (DXF ou PDF coté)", !v("surface") && "l'état de surface", !v("desired_date") && "la date souhaitée", !v("dimensions") && "les dimensions"].filter(Boolean) as string[];

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.current!.reportValidity()) return;
    const m = missing();
    if (m.length && !warned) { setWarned(true); setMsg(null); return; } // signalé une fois, l'envoi reste possible
    setState("sending"); setMsg(null);
    const subject = `Devis ${v("material") || material} ${v("grade")} – ${v("thickness")} mm – ${v("quantity")} pièce(s)`.replace(/\s+/g, " ");
    const body = [
      ["Société", v("company")], ["Matière", v("material")], ["Nuance", v("grade")], ["Épaisseur (mm)", v("thickness")], ["Quantité", v("quantity")],
      ["Dimensions", v("dimensions")], ["État de surface", v("surface")], ["Date souhaitée", v("desired_date")], ["Message", v("message")],
    ].filter(([, x]) => x).map(([k, x]) => `${k} : ${x}`).join("\n");
    const fd = new FormData();
    fd.set("name", v("name")); fd.set("email", v("email")); fd.set("category", "devis");
    fd.set("subject", subject.slice(0, 200)); fd.set("body", body.slice(0, 8000)); fd.set("website", v("website"));
    fd.set("submission_id", (submissionId.current ??= crypto.randomUUID()));
    files.forEach((f) => fd.append("files", f));
    try {
      const r = await fetch("/api/tickets", { method: "POST", body: fd });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error ?? "Envoi impossible.");
      setState("done"); track("devis_form_sent");
    } catch (err) { setState("error"); setMsg(err instanceof Error ? err.message : "Envoi impossible."); }
  }

  if (state === "done") return (
    <div className="card mt-8 p-8" role="status">
      <CheckCircle2 className="text-kaki" size={32} />
      <h2 className="mt-4 text-2xl font-bold">Demande enregistrée</h2>
      <p className="mt-2 max-w-[60ch] text-black/70">Nous étudions votre plan et revenons vers vous par e-mail avec un devis ferme, ou une question si une information manque.</p>
      <Link href="/" className="btn btn-ghost mt-6">Retour à l&apos;accueil</Link>
    </div>
  );

  return (
    <form ref={form} onSubmit={submit} onInput={() => track("devis_form_start", { once: true })} className="mt-8 grid gap-4 sm:grid-cols-2">
      {!available && <p role="status" className="rounded-xl bg-orange/10 px-4 py-3 text-sm text-orange-dark sm:col-span-2">L&apos;envoi en ligne n&apos;est pas encore ouvert : la mise en service est en cours.</p>}
      <Field label="Nom et prénom" name="name" required><input id="name" name="name" required minLength={2} autoComplete="name" className="input" /></Field>
      <Field label="E-mail" name="email" required><input id="email" name="email" type="email" required autoComplete="email" className="input" /></Field>
      <Field label="Société" name="company"><input id="company" name="company" autoComplete="organization" className="input" /></Field>
      <Field label="Matière" name="material" required><input id="material" name="material" required defaultValue={material} className="input" /></Field>
      <Field label="Nuance" name="grade" required hint="ex. 304, 316L, brossé, ou « à conseiller »"><input id="grade" name="grade" required className="input" /></Field>
      <Field label="Épaisseur (mm)" name="thickness" required><input id="thickness" name="thickness" required inputMode="decimal" className="input" /></Field>
      <Field label="Quantité" name="quantity" required><input id="quantity" name="quantity" type="number" min={1} required className="input" /></Field>
      <Field label="Dimensions" name="dimensions" hint="ex. 150 × 100 mm"><input id="dimensions" name="dimensions" className="input" /></Field>
      <Field label="État de surface" name="surface" hint="ex. 2B, brossé grain 240, film, ébavurage"><input id="surface" name="surface" className="input" /></Field>
      <Field label="Date souhaitée" name="desired_date" hint="Indicative, confirmée avec le devis."><input id="desired_date" name="desired_date" type="date" className="input" /></Field>
      <div className="sm:col-span-2">
        <p className="label">Plan</p>
        <label className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-black/15 bg-white px-4 py-6 text-center hover:border-anthracite">
          <Paperclip size={20} /><span className="font-semibold">Ajouter le plan</span>
          <span className="text-xs text-black/65">DXF, DWG, PDF, SVG, STEP ou photo · 10 Mo par fichier</span>
          <input type="file" multiple className="sr-only" onChange={(e) => { const add = [...(e.target.files ?? [])]; const bad = add.filter((f) => !ACCEPT.some((x) => f.name.toLowerCase().endsWith(x)) || f.size > 10 * 1024 * 1024); setMsg(bad.length ? `Fichier refusé (format ou taille) : ${bad.map((b) => b.name).join(", ")}` : null); setFiles((c) => [...c, ...add.filter((f) => !bad.includes(f))].slice(0, 10)); e.target.value = ""; }} />
        </label>
        {files.length > 0 && <ul className="mt-2 space-y-1 text-sm">{files.map((f, i) => <li key={i} className="flex items-center justify-between rounded-lg bg-white px-3 py-2"><span className="truncate">{f.name}</span><button type="button" aria-label={`Retirer ${f.name}`} onClick={() => setFiles(files.filter((_, j) => j !== i))}><X size={16} /></button></li>)}</ul>}
      </div>
      <div className="sm:col-span-2"><label className="label" htmlFor="message">Précisions</label><textarea id="message" name="message" rows={4} maxLength={3000} className="input" placeholder="Usage, tolérances, pliage, contraintes…" /></div>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      {warned && missing().length > 0 && <div role="status" className="rounded-xl border border-black/10 bg-white px-4 py-3 text-sm sm:col-span-2"><p className="font-semibold">Pour un devis plus juste, il manque : {missing().join(", ")}.</p><p className="mt-1 text-xs text-black/65">Vous pouvez compléter, ou envoyer quand même.</p></div>}
      {msg && <p role="alert" className="rounded-xl bg-orange/10 px-4 py-3 text-sm text-orange-dark sm:col-span-2">{msg}</p>}
      <p className="text-xs text-black/65 sm:col-span-2">Vos données servent uniquement à étudier votre demande et à vous répondre. Vos fichiers sont stockés de façon privée.</p>
      <div className="sm:col-span-2"><button className="btn btn-orange" disabled={state === "sending" || !available}>{state === "sending" && <Loader2 size={16} className="animate-spin" />}{warned && missing().length ? "Envoyer quand même" : "Envoyer ma demande de devis"}</button></div>
    </form>
  );
}
