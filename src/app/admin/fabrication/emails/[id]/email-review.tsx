"use client";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useApi, ErrorNote } from "@/components/fabrication/client";
import type { Extraction } from "@/lib/fulfillment/types";

const URL = "/api/admin/fabrication";
const R_FIELDS: [keyof Extraction["recipient"], string][] = [["name", "Nom"], ["line1", "Adresse"], ["line2", "Complément"], ["postal_code", "Code postal"], ["city", "Ville"], ["country", "Pays"], ["phone", "Téléphone"]];

export function EmailReview({ id, status, extraction, companyId, partners, hasOrder, demo }: { id: string; status: string; extraction: Extraction; companyId: string | null; partners: { id: string; name: string }[]; hasOrder: boolean; demo: boolean }) {
  const { call, busy, error } = useApi();
  const [ex, setEx] = useState<Extraction>(extraction);
  const [clar, setClar] = useState<string | null>(null);
  const payload = () => ({ ...ex, items: ex.items.map((i) => ({ sku: i.sku ?? "", quantity: Number(i.quantity) || 1, variant: i.variant ?? null, personalization: i.personalization })), recipient: Object.fromEntries(Object.entries(ex.recipient).map(([k, v]) => [k, v || (k === "line2" || k === "phone" || k === "email" ? null : "")])) });
  const setItem = (i: number, patch: Partial<Extraction["items"][number]>) => setEx({ ...ex, items: ex.items.map((it, j) => (j === i ? { ...it, ...patch } : it)) });
  const closed = ["rejete", "doublon"].includes(status) || hasOrder;

  return (
    <section className="space-y-5">
      <h2 className="font-bold">Champs extraits (modifiables)</h2>
      {!companyId && <form className="card grid gap-2 p-4" onSubmit={(e) => { e.preventDefault(); if (demo) return; const f = new FormData(e.currentTarget); call(URL, { action: "email_assign", id, company_id: f.get("company_id"), authorize_sender: f.has("authorize") }); }}>
        <p className="text-sm font-semibold">Rattacher ce message à un partenaire</p>
        <select aria-label="Partenaire" name="company_id" className="input">{partners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="authorize" className="accent-orange" /> Autoriser cet expéditeur pour la suite</label>
        <button className="btn btn-dark btn-sm w-fit" disabled={busy || demo || !partners.length}>Rattacher</button>
      </form>}
      <div className="card space-y-4 p-4">
        <div><label className="label" htmlFor="ref">N° de commande boutique</label><input id="ref" className="input" value={ex.external_ref ?? ""} onChange={(e) => setEx({ ...ex, external_ref: e.target.value || null })} /></div>
        <fieldset><legend className="label">Articles</legend>
          {ex.items.map((it, i) => <div key={i} className="mb-3 grid grid-cols-[1fr_80px_auto] gap-2 rounded-xl bg-sand/50 p-3">
            <input aria-label="SKU" className="input font-mono" placeholder="SKU" value={it.sku ?? ""} onChange={(e) => setItem(i, { sku: e.target.value })} />
            <input aria-label="Quantité" type="number" min={1} className="input" value={it.quantity ?? ""} onChange={(e) => setItem(i, { quantity: Number(e.target.value) || null })} />
            <button type="button" aria-label="Retirer" className="rounded-full p-2 hover:bg-black/5" onClick={() => setEx({ ...ex, items: ex.items.filter((_, j) => j !== i) })}><Trash2 size={16} /></button>
            <input aria-label="Variante" className="input col-span-3" placeholder="Variante" value={it.variant ?? ""} onChange={(e) => setItem(i, { variant: e.target.value || null })} />
            {Object.entries(it.personalization).map(([k, v]) => <label key={k} className="col-span-3 text-xs">{k}<input className="input mt-1" value={v} onChange={(e) => setItem(i, { personalization: { ...it.personalization, [k]: e.target.value } })} /></label>)}
            <button type="button" className="col-span-3 w-fit text-xs font-semibold text-orange" onClick={() => { const k = window.prompt("Nom du champ (ex. prenom) :"); if (k) setItem(i, { personalization: { ...it.personalization, [k]: "" } }); }}>+ Champ de personnalisation</button>
          </div>)}
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEx({ ...ex, items: [...ex.items, { sku: "", quantity: 1, personalization: {} }] })}><Plus size={14} /> Article</button>
        </fieldset>
        <fieldset className="grid gap-2 sm:grid-cols-2"><legend className="label">Destinataire</legend>
          {R_FIELDS.map(([k, l]) => <input key={k} aria-label={l} placeholder={l} className={`input ${k === "line1" || k === "name" ? "sm:col-span-2" : ""}`} value={(ex.recipient[k] as string) ?? ""} onChange={(e) => setEx({ ...ex, recipient: { ...ex.recipient, [k]: e.target.value || null } })} />)}
        </fieldset>
        <div><label className="label" htmlFor="ship">Mode de livraison</label><input id="ship" className="input" value={ex.shipping_method ?? ""} onChange={(e) => setEx({ ...ex, shipping_method: e.target.value || null })} /></div>
        <div><label className="label" htmlFor="notes">Consignes</label><textarea id="notes" rows={2} className="input" value={ex.notes ?? ""} onChange={(e) => setEx({ ...ex, notes: e.target.value || null })} /></div>
      </div>
      <ErrorNote error={error} />
      {!closed && <div className="flex flex-wrap gap-2">
        <button className="btn btn-orange btn-sm" disabled={busy || demo || !companyId} onClick={() => call(URL, { action: "email_validate", id, extraction: payload() })}>Valider et créer la commande</button>
        <button className="btn btn-dark btn-sm" disabled={busy || demo} onClick={() => call(URL, { action: "email_save", id, extraction: payload() })}>Enregistrer les corrections</button>
        <button className="btn btn-ghost btn-sm" disabled={busy || demo} onClick={async () => { const r = await call<{ text: string; sent: boolean }>(URL, { action: "email_clarify", id, send: window.confirm("Envoyer la demande de précision à l'expéditeur ? (Annuler = seulement l'afficher)") }, { refresh: false }); if (r) setClar(r.text + (r.sent ? "\n\n(envoyée)" : "\n\n(non envoyée : copiez le texte ou configurez l'envoi d'e-mails)")); }}>Demander un complément</button>
        <button className="btn btn-ghost btn-sm" disabled={busy || demo} onClick={() => { const reason = window.prompt("Motif du rejet :"); if (reason) call(URL, { action: "email_reject", id, reason }); }}>Rejeter</button>
        {status === "erreur" && <button className="btn btn-dark btn-sm" disabled={busy || demo} onClick={() => call(URL, { action: "email_retry", id })}>Relancer le traitement</button>}
      </div>}
      {clar && <pre className="whitespace-pre-wrap rounded-2xl bg-white p-4 text-sm">{clar}</pre>}
    </section>
  );
}
