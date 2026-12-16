"use client";
import { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";

const CATS = [["fichier", "Problème de fichier"], ["technique", "Question technique"], ["devis", "Demande de devis"], ["modification", "Modification de commande"], ["livraison", "Livraison"], ["facturation", "Facturation"], ["reclamation", "Réclamation"]];

export function ContactForm({ defaultCategory, material }: { defaultCategory: string; material?: string }) {
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setState("sending");
    const r = await fetch("/api/tickets", { method: "POST", body: new FormData(e.currentTarget) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) setState("done");
    else { setState("error"); setMsg(j.error ?? "Envoi impossible."); }
  };
  if (state === "done") return <div className="card mt-8 p-8 text-center"><CheckCircle2 className="mx-auto text-kaki" size={40} /><p className="mt-3 font-display text-2xl font-bold">Message envoyé</p><p className="mt-2 text-black/60">Votre demande a été enregistrée.</p></div>;
  return (
    <form onSubmit={submit} className="mt-8 grid gap-4 sm:grid-cols-2">
      <div><label className="label">Nom *</label><input name="name" required className="input" /></div>
      <div><label className="label">E-mail *</label><input name="email" type="email" required className="input" /></div>
      <div><label className="label">Catégorie</label><select name="category" defaultValue={defaultCategory} className="select">{CATS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
      <div><label className="label">N° de commande ou de devis</label><input name="reference" className="input" placeholder="CMD-… ou DV-…" /></div>
      <div className="sm:col-span-2"><label className="label">Sujet *</label><input name="subject" required className="input" defaultValue={material ? `Matière : ${material}` : ""} /></div>
      <div className="sm:col-span-2"><label className="label">Message *</label><textarea name="body" required rows={6} className="input" /></div>
      <div className="sm:col-span-2"><label className="label">Photos ou documents (10 Mo max chacun)</label><input type="file" name="files" multiple accept=".pdf,.png,.jpg,.jpeg,.dxf,.svg" className="input" /></div>
      {state === "error" && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 sm:col-span-2">{msg}</p>}
      <div className="sm:col-span-2"><button className="btn btn-orange" disabled={state === "sending"}>{state === "sending" && <Loader2 className="animate-spin" size={16} />}Envoyer</button></div>
    </form>
  );
}
