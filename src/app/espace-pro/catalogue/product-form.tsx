"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { useApi, ErrorNote } from "@/components/fabrication/client";

type Field = { key: string; label: string; required: boolean; max?: number };
type Variant = { name: string; values: string[] };
export type ProductInit = { id?: string; sku: string; name: string; process: string | null; material: string | null; thickness: string | null; dimensions: string | null; variants: Variant[]; personalization_fields: Field[]; assembly_instructions: string | null; packing_instructions: string | null; status?: string };

const slug = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 30) || "champ";

export function ProductForm({ init, demo }: { init?: ProductInit; demo: boolean }) {
  const router = useRouter();
  const { call, busy, error } = useApi();
  const [fields, setFields] = useState<Field[]>(init?.personalization_fields ?? []);
  const [variants, setVariants] = useState<Variant[]>(init?.variants ?? []);
  const [notice, setNotice] = useState<string | null>(null);
  const locked = init?.status && ["valide", "actif"].includes(init.status);
  return (
    <form className="space-y-6" onSubmit={async (e) => {
      e.preventDefault(); if (demo) return;
      const f = new FormData(e.currentTarget); const g = (k: string) => (f.get(k) as string) || undefined;
      const r = await call<{ id: string; revalidation?: boolean }>("/api/espace-pro/produits", { action: "save", id: init?.id, sku: g("sku"), name: g("name"), process: g("process"), material: g("material"), thickness: g("thickness"), dimensions: g("dimensions"), assembly_instructions: g("assembly_instructions"), packing_instructions: g("packing_instructions"), personalization_fields: fields.map((x) => ({ ...x, key: slug(x.key || x.label) })), variants: variants.filter((v) => v.name && v.values.length) });
      if (r) { setNotice(r.revalidation ? "Modification enregistrée : la référence repasse en étude avant les prochaines commandes." : "Enregistré."); if (!init?.id) router.push(`/espace-pro/catalogue/${r.id}`); }
    }}>
      {locked && <p className="rounded-xl bg-sand px-4 py-3 text-sm">Référence validée. Modifier la matière, l&apos;épaisseur, les dimensions ou la personnalisation la renvoie en étude.</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="sku">SKU<span className="text-orange"> *</span></label><input id="sku" name="sku" required defaultValue={init?.sku} pattern="[A-Za-z0-9._/\-]{1,40}" className="input font-mono" /></div>
        <div><label className="label" htmlFor="name">Nom du produit<span className="text-orange"> *</span></label><input id="name" name="name" required minLength={2} defaultValue={init?.name} className="input" /></div>
        <div><label className="label" htmlFor="process">Procédé</label><select id="process" name="process" defaultValue={init?.process ?? ""} className="input"><option value="">À définir avec l&apos;atelier</option><option>Découpe</option><option>Gravure</option><option>Découpe et gravure</option></select></div>
        <div><label className="label" htmlFor="material">Matière</label><input id="material" name="material" defaultValue={init?.material ?? ""} placeholder="ex. chêne" className="input" /></div>
        <div><label className="label" htmlFor="thickness">Épaisseur</label><input id="thickness" name="thickness" defaultValue={init?.thickness ?? ""} placeholder="ex. 3 mm" className="input" /></div>
        <div><label className="label" htmlFor="dimensions">Dimensions</label><input id="dimensions" name="dimensions" defaultValue={init?.dimensions ?? ""} placeholder="ex. 150 × 60 mm" className="input" /></div>
      </div>

      <fieldset><legend className="font-bold">Champs de personnalisation</legend><p className="text-sm text-black/65">Ce que votre client choisit : prénom, date, message… Une commande sans champ obligatoire est mise en attente.</p>
        <div className="mt-3 space-y-2">{fields.map((x, i) => <div key={i} className="flex flex-wrap items-end gap-2">
          <div className="min-w-40 flex-1"><label className="label" htmlFor={`fl${i}`}>Libellé</label><input id={`fl${i}`} className="input" value={x.label} onChange={(e) => setFields(fields.map((y, j) => (j === i ? { ...y, label: e.target.value, key: slug(e.target.value) } : y)))} /></div>
          <div className="w-28"><label className="label" htmlFor={`fm${i}`}>Max. car.</label><input id={`fm${i}`} type="number" min={1} max={500} className="input" value={x.max ?? ""} onChange={(e) => setFields(fields.map((y, j) => (j === i ? { ...y, max: e.target.value ? Number(e.target.value) : undefined } : y)))} /></div>
          <label className="flex items-center gap-2 pb-3 text-sm"><input type="checkbox" className="accent-orange" checked={x.required} onChange={(e) => setFields(fields.map((y, j) => (j === i ? { ...y, required: e.target.checked } : y)))} /> Obligatoire</label>
          <button type="button" aria-label="Retirer ce champ" className="mb-1 rounded-full p-2 hover:bg-black/5" onClick={() => setFields(fields.filter((_, j) => j !== i))}><Trash2 size={18} /></button></div>)}</div>
        <button type="button" className="btn btn-ghost btn-sm mt-2" onClick={() => setFields([...fields, { key: "", label: "", required: true }])}><Plus size={16} /> Ajouter un champ</button>
      </fieldset>

      <fieldset><legend className="font-bold">Variantes</legend>
        <div className="mt-3 space-y-2">{variants.map((v, i) => <div key={i} className="flex flex-wrap items-end gap-2">
          <div className="w-40"><label className="label" htmlFor={`vn${i}`}>Nom</label><input id={`vn${i}`} className="input" value={v.name} placeholder="Essence" onChange={(e) => setVariants(variants.map((y, j) => (j === i ? { ...y, name: e.target.value } : y)))} /></div>
          <div className="min-w-48 flex-1"><label className="label" htmlFor={`vv${i}`}>Valeurs (séparées par des virgules)</label><input id={`vv${i}`} className="input" defaultValue={v.values.join(", ")} placeholder="Chêne, Noyer" onChange={(e) => setVariants(variants.map((y, j) => (j === i ? { ...y, values: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) } : y)))} /></div>
          <button type="button" aria-label="Retirer cette variante" className="mb-1 rounded-full p-2 hover:bg-black/5" onClick={() => setVariants(variants.filter((_, j) => j !== i))}><Trash2 size={18} /></button></div>)}</div>
        <button type="button" className="btn btn-ghost btn-sm mt-2" onClick={() => setVariants([...variants, { name: "", values: [] }])}><Plus size={16} /> Ajouter une variante</button>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="assembly_instructions">Instructions de montage</label><textarea id="assembly_instructions" name="assembly_instructions" rows={3} defaultValue={init?.assembly_instructions ?? ""} className="input" /></div>
        <div><label className="label" htmlFor="packing_instructions">Consignes d&apos;emballage</label><textarea id="packing_instructions" name="packing_instructions" rows={3} defaultValue={init?.packing_instructions ?? ""} className="input" /></div>
      </div>
      <ErrorNote error={error} />
      {notice && <p role="status" className="text-sm text-kaki-dark">{notice}</p>}
      <button className="btn btn-orange" disabled={busy || demo}>{init?.id ? "Enregistrer" : "Créer le brouillon"}</button>
    </form>
  );
}

export function FileUpload({ productId, demo }: { productId: string; demo: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <form className="flex flex-wrap items-end gap-3" onSubmit={async (e) => {
      e.preventDefault(); if (demo) return;
      const fd = new FormData(e.currentTarget); fd.set("product_id", productId);
      setBusy(true); setError(null);
      const r = await fetch("/api/espace-pro/produits", { method: "POST", body: fd });
      const j = await r.json().catch(() => ({}));
      setBusy(false);
      if (!r.ok) setError(j.error ?? "Envoi impossible."); else { (e.target as HTMLFormElement).reset(); router.refresh(); }
    }}>
      <div><label className="label" htmlFor="kind">Type</label><select id="kind" name="kind" className="input"><option value="production">Fichier de production</option><option value="photo_prototype">Photo de prototype</option><option value="source">Fichier source</option></select></div>
      <div><label className="label" htmlFor="file">Fichier (SVG, DXF, PDF, PNG, JPG)</label><input id="file" name="file" type="file" required className="input" /></div>
      <button className="btn btn-dark btn-sm mb-1" disabled={busy || demo}>{busy ? "Envoi…" : "Ajouter une version"}</button>
      {error && <p role="alert" className="w-full text-sm text-orange-dark">{error}</p>}
    </form>
  );
}
