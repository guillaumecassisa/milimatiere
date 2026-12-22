"use client";
import { useState } from "react";
import Link from "next/link";
import { useApi, ErrorNote } from "@/components/fabrication/client";
import { StatusBadge } from "@/components/fabrication/ui";
import { eur } from "@/lib/format";

type Preview = { headers: string[]; mapping: Record<string, number>; rows: number; errors: { row: number; message: string }[]; duplicates: string[]; preview: { ref: string; recipient: string; items: string[]; status: string; anomalies: string[]; parts_ht: number | null }[] };

export function CsvImport({ fields, demo }: { fields: { key: string; label: string; required: boolean }[]; demo: boolean }) {
  const { call, busy, error } = useApi();
  const [csv, setCsv] = useState(""); const [name, setName] = useState<string | undefined>();
  const [pv, setPv] = useState<Preview | null>(null);
  const [mapping, setMapping] = useState<Record<string, number>>({});
  const [done, setDone] = useState<{ created: number; report: { errors: unknown[]; duplicates: string[]; rejected: { ref: string; reason: string }[] } } | null>(null);
  const preview = async (m?: Record<string, number>) => { const r = await call<Preview>("/api/espace-pro/import-csv", { csv, file_name: name, mapping: m, commit: false }, { refresh: false }); if (r) { setPv(r); setMapping(r.mapping); } };

  if (done) return (
    <div className="card mt-6 p-6" role="status"><h2 className="text-2xl font-bold">{done.created} commande{done.created > 1 ? "s" : ""} créée{done.created > 1 ? "s" : ""}</h2>
      {done.report.rejected.length > 0 && <ul className="mt-3 list-disc pl-5 text-sm text-orange-dark">{done.report.rejected.map((r) => <li key={String(r.ref)}>{r.ref} : {r.reason}</li>)}</ul>}
      {done.report.duplicates.length > 0 && <p className="mt-2 text-sm">Déjà reçues, ignorées : {done.report.duplicates.join(", ")}</p>}
      <div className="mt-5 flex gap-3"><Link href="/espace-pro/commandes" className="btn btn-orange btn-sm">Voir les commandes</Link><button className="btn btn-ghost btn-sm" onClick={() => { setDone(null); setPv(null); setCsv(""); }}>Nouvel import</button></div>
    </div>
  );

  return (
    <div className="mt-6 space-y-6">
      <div className="card space-y-3 p-5">
        <label className="label" htmlFor="csvfile">Fichier CSV</label>
        <input id="csvfile" type="file" accept=".csv,text/csv" className="input" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; setName(f.name); setCsv(await f.text()); setPv(null); }} />
        <details><summary className="cursor-pointer text-sm font-semibold">Ou coller le contenu</summary><textarea aria-label="Contenu CSV" rows={6} className="input mt-2 font-mono text-xs" value={csv} onChange={(e) => { setCsv(e.target.value); setPv(null); }} /></details>
        <button className="btn btn-dark btn-sm" disabled={!csv || busy || demo} onClick={() => preview()}>Analyser le fichier</button>
      </div>
      <ErrorNote error={error} />
      {pv && <>
        <section className="card p-5" aria-labelledby="map"><h2 id="map" className="font-bold">Correspondance des colonnes</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{fields.map((f) => <div key={f.key}><label className="label" htmlFor={`m-${f.key}`}>{f.label}{f.required && <span className="text-orange"> *</span>}</label><select id={`m-${f.key}`} className="input" value={mapping[f.key] ?? ""} onChange={(e) => { const m = { ...mapping }; if (e.target.value === "") delete m[f.key]; else m[f.key] = Number(e.target.value); setMapping(m); }}><option value="">— non utilisée —</option>{pv.headers.map((h, i) => <option key={i} value={i}>{h}</option>)}</select></div>)}</div>
          <button className="btn btn-ghost btn-sm mt-4" disabled={busy} onClick={() => preview(mapping)}>Actualiser l&apos;aperçu</button>
        </section>
        <section aria-labelledby="ap"><h2 id="ap" className="text-xl font-bold">Aperçu : {pv.preview.length} commande{pv.preview.length > 1 ? "s" : ""} sur {pv.rows} ligne{pv.rows > 1 ? "s" : ""}</h2>
          {pv.errors.length > 0 && <div className="mt-3 rounded-xl bg-orange/10 p-4 text-sm text-orange-dark"><p className="font-bold">Lignes rejetées</p><ul className="mt-1 list-disc pl-5">{pv.errors.map((e) => <li key={e.row}>Ligne {e.row} : {e.message}</li>)}</ul></div>}
          {pv.duplicates.length > 0 && <p className="mt-3 text-sm">Commandes déjà reçues, ignorées : {pv.duplicates.join(", ")}</p>}
          <ul className="mt-3 space-y-2">{pv.preview.map((p) => <li key={p.ref} className="card p-4 text-sm"><div className="flex flex-wrap items-center justify-between gap-2"><span className="font-semibold">{p.ref} · {p.recipient}</span>{p.status === "etude_sku" ? <span className="rounded-full bg-orange px-2.5 py-0.5 text-xs font-bold">Référence inconnue : non importée</span> : <StatusBadge status={p.status} />}</div><p className="mt-1 text-black/70">{p.items.join(", ")}{p.parts_ht != null ? ` · ${eur(p.parts_ht)} HT` : ""}</p>{p.anomalies.length > 0 && <p className="mt-1 text-orange-dark">{p.anomalies.join(" ")}</p>}</li>)}</ul>
          <button className="btn btn-orange mt-4" disabled={busy || demo || !pv.preview.some((p) => p.status !== "etude_sku")} onClick={async () => { const r = await call<typeof done>("/api/espace-pro/import-csv", { csv, file_name: name, mapping, commit: true }, { refresh: false }); if (r) setDone(r); }}>Créer les commandes</button>
        </section>
      </>}
    </div>
  );
}
