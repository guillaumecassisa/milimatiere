"use client";
import { useApi, ErrorNote } from "@/components/fabrication/client";
import { STATUS_LABELS, type FulfillmentStatus } from "@/lib/fulfillment/types";

const URL = "/api/admin/fabrication";

export function OrderActions({ id, status, next, tracking, shipping, sav, demo }: { id: string; status: FulfillmentStatus; next: FulfillmentStatus[]; tracking: { carrier: string | null; number: string | null; url: string | null }; shipping: number | null; sav: { id: string; status: string }[]; demo: boolean }) {
  const { call, busy, error } = useApi();
  const go = (s: FulfillmentStatus) => { if (demo) return; const note = ["bloquee", "annulee", "informations_manquantes"].includes(s) ? window.prompt("Motif (visible par le partenaire) :") ?? undefined : undefined; if (["bloquee", "annulee"].includes(s) && !note) return; call(URL, { action: "order_status", id, status: s, note }); };
  return (
    <aside className="space-y-5">
      <section className="card p-5"><h2 className="font-bold">Faire avancer</h2>
        <p className="mt-1 text-xs text-black/65">Statut actuel : {STATUS_LABELS[status]}. Seules les étapes autorisées sont proposées.</p>
        <div className="mt-3 flex flex-wrap gap-2">{next.map((s) => <button key={s} className={`btn btn-sm ${["annulee", "bloquee"].includes(s) ? "btn-ghost" : "btn-dark"}`} disabled={busy || demo} onClick={() => go(s)}>{STATUS_LABELS[s]}</button>)}{!next.length && <span className="text-sm text-black/65">Statut final.</span>}</div>
        <ErrorNote error={error} />
      </section>
      {["en_production", "controle_qualite"].includes(status) && <form className="card space-y-2 p-5" onSubmit={(e) => { e.preventDefault(); if (demo) return; const f = new FormData(e.currentTarget); call(URL, { action: "order_qc", id, dimensions_ok: f.has("d"), aspect_ok: f.has("a"), text_ok: f.has("t"), quantity_ok: f.has("q"), note: (f.get("note") as string) || undefined }); }}>
        <h2 className="font-bold">Contrôle qualité</h2>
        {[["d", "Dimensions conformes"], ["a", "Aspect conforme"], ["t", "Texte gravé conforme à la commande"], ["q", "Quantité conforme"]].map(([k, l]) => <label key={k} className="flex items-center gap-2 text-sm"><input type="checkbox" name={k} className="accent-orange" /> {l}</label>)}
        <label className="label" htmlFor="qcnote">Remarque</label><input id="qcnote" name="note" className="input" />
        <button className="btn btn-dark btn-sm" disabled={busy || demo}>Enregistrer le contrôle</button>
      </form>}
      {["emballee", "expediee", "livree"].includes(status) && <form className="card grid gap-2 p-5" onSubmit={(e) => { e.preventDefault(); if (demo) return; const f = new FormData(e.currentTarget); const sh = f.get("shipping_ht") as string; call(URL, { action: "order_shipping", id, carrier: f.get("carrier"), tracking_number: f.get("tracking_number"), tracking_url: f.get("tracking_url") || "", shipping_ht: sh === "" ? null : Number(sh) }); }}>
        <h2 className="font-bold">Expédition</h2><p className="text-xs text-black/65">Étiquette créée chez le transporteur, puis saisie du suivi.</p>
        <label className="label" htmlFor="carrier">Transporteur</label><input id="carrier" name="carrier" required defaultValue={tracking.carrier ?? ""} className="input" />
        <label className="label" htmlFor="tracking_number">N° de suivi</label><input id="tracking_number" name="tracking_number" required defaultValue={tracking.number ?? ""} className="input font-mono" />
        <label className="label" htmlFor="tracking_url">Lien de suivi</label><input id="tracking_url" name="tracking_url" type="url" defaultValue={tracking.url ?? ""} className="input" />
        <label className="label" htmlFor="shipping_ht">Frais d&apos;envoi facturés HT</label><input id="shipping_ht" name="shipping_ht" type="number" step="0.01" min={0} defaultValue={shipping ?? ""} className="input" />
        <button className="btn btn-dark btn-sm mt-1" disabled={busy || demo}>Enregistrer</button>
      </form>}
      <form className="card grid gap-2 p-5" onSubmit={(e) => { e.preventDefault(); if (demo) return; const f = new FormData(e.currentTarget); call(URL, { action: "order_note", id, note: f.get("note"), visible: f.has("visible") }); (e.target as HTMLFormElement).reset(); }}>
        <h2 className="font-bold">Note</h2><textarea aria-label="Note" name="note" required rows={2} className="input" />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="visible" className="accent-orange" /> Visible par le partenaire</label>
        <button className="btn btn-ghost btn-sm" disabled={busy || demo}>Ajouter</button>
      </form>
      {sav.filter((s) => s.status !== "resolu" && s.status !== "refuse").map((s) => <form key={s.id} className="card grid gap-2 p-5" onSubmit={(e) => { e.preventDefault(); if (demo) return; const f = new FormData(e.currentTarget); call(URL, { action: "sav_update", id: s.id, status: f.get("status"), resolution: (f.get("resolution") as string) || undefined }); }}>
        <h2 className="font-bold">Dossier SAV</h2>
        <select aria-label="Statut SAV" name="status" defaultValue={s.status} className="input"><option value="ouvert">Ouvert</option><option value="en_cours">En cours</option><option value="resolu">Résolu</option><option value="refuse">Refusé</option></select>
        <textarea aria-label="Résolution" name="resolution" rows={2} placeholder="Résolution (visible par le partenaire)" className="input" />
        <button className="btn btn-ghost btn-sm" disabled={busy || demo}>Mettre à jour</button>
      </form>)}
    </aside>
  );
}
