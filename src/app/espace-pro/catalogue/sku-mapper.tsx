"use client";
import { Trash2 } from "lucide-react";
import { useApi, ErrorNote } from "@/components/fabrication/client";
import { PLATFORMS } from "@/lib/fulfillment/types";

export function SkuMapper({ maps, products, demo }: { maps: { shop_sku: string; product_id: string; platform: string | null }[]; products: { id: string; label: string }[]; demo: boolean }) {
  const { call, busy, error } = useApi();
  const label = (id: string) => products.find((p) => p.id === id)?.label ?? "Référence archivée";
  return (
    <div className="mt-4">
      {maps.length > 0 && <ul className="mb-4 divide-y divide-black/10 rounded-2xl border border-black/10 bg-white text-sm">{maps.map((m) => <li key={m.shop_sku} className="flex items-center justify-between gap-3 px-4 py-2.5"><span><span className="font-mono">{m.shop_sku}</span>{m.platform && <span className="text-black/65"> · {m.platform}</span>} → {label(m.product_id)}</span><button aria-label={`Supprimer ${m.shop_sku}`} disabled={busy || demo} className="rounded-full p-1.5 hover:bg-black/5" onClick={() => call("/api/espace-pro/produits", { action: "unmap_sku", shop_sku: m.shop_sku })}><Trash2 size={16} /></button></li>)}</ul>}
      {products.length > 0 && <form className="flex flex-wrap items-end gap-3" onSubmit={async (e) => { e.preventDefault(); if (demo) return; const f = new FormData(e.currentTarget); const ok = await call("/api/espace-pro/produits", { action: "map_sku", shop_sku: f.get("shop_sku"), product_id: f.get("product_id"), platform: f.get("platform") || undefined }); if (ok) (e.target as HTMLFormElement).reset(); }}>
        <div><label className="label" htmlFor="shop_sku">SKU boutique</label><input id="shop_sku" name="shop_sku" required className="input font-mono" /></div>
        <div><label className="label" htmlFor="platform">Plateforme</label><select id="platform" name="platform" className="input"><option value="">—</option>{PLATFORMS.map((p) => <option key={p}>{p}</option>)}</select></div>
        <div className="min-w-56 flex-1"><label className="label" htmlFor="product_id">Référence Milimatiere</label><select id="product_id" name="product_id" className="input">{products.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select></div>
        <button className="btn btn-dark btn-sm mb-1" disabled={busy || demo}>Associer</button>
      </form>}
      <ErrorNote error={error} />
    </div>
  );
}
