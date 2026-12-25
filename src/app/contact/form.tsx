"use client";
import { useRef, useState } from "react";
import { track } from "@/lib/client/track";
import { CheckCircle2, Loader2 } from "lucide-react";

const CATS = [["fichier", "Problème de fichier"], ["technique", "Question technique"], ["devis", "Demande de devis"], ["modification", "Modification de commande"], ["livraison", "Livraison"], ["facturation", "Facturation"], ["reclamation", "Réclamation"]];

export function ContactForm({ defaultCategory, material, available = true }: { defaultCategory: string; material?: string; available?: boolean }) {
  // identifiant d'envoi stable : un double clic ou un renvoi ne crée pas deux messages
  const submissionId = useRef<string | null>(null);
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setState("sending");
    const fd = new FormData(e.currentTarget);
    fd.set("submission_id", (submissionId.current ??= crypto.randomUUID()));
    const r = await fetch("/api/tickets", { method: "POST", body: fd });
    const j = await r.json().catch(() => ({}));
    if (r.ok) { setState("done"); if (defaultCategory === "devis") track("devis_form_sent"); }
    else { setState("error"); setMsg(j.error ?? "Envoi impossible."); }
  };
  if (state === "done") return <div className="card mt-8 p-8 text-center"><CheckCircle2 className="mx-auto text-kaki" size={40} /><p className="mt-3 font-display text-2xl font-bold">Message envoyé</p><p className="mt-2 text-black/65">Votre demande a été enregistrée.</p></div>;
  return (
    <form onSubmit={submit} className="mt-8 grid gap-4 sm:grid-cols-2">
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <div><label className="label">Nom *</label><input name="name" required className="input" /></div>
      <div><label className="label">E-mail *</label><input name="email" type="email" required className="input" /></div>
      <div><label className="label">Catégorie</label><select name="category" defaultValue={defaultCategory} className="select">{CATS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
      <div><label className="label">N° de commande ou de devis</label><input name="reference" className="input" placeholder="CMD-… ou DV-…" /></div>
      <div className="sm:col-span-2"><label className="label">Sujet *</label><input name="subject" required className="input" defaultValue={material ? `Matière : ${material}` : ""} /></div>
      <div className="sm:col-span-2"><label className="label">Message *</label><textarea name="body" required rows={6} className="input" /></div>
      <div className="sm:col-span-2"><label className="label">Photos ou documents (10 Mo max chacun)</label><input type="file" name="files" multiple className="input" /></div>
      {state === "error" && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 sm:col-span-2">{msg}</p>}
      <div className="sm:col-span-2"><button className="btn btn-orange" disabled={state === "sending" || !available}>{state === "sending" && <Loader2 className="animate-spin" size={16} />}Envoyer</button></div>
    </form>
  );
}
