"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

/** Appel JSON vers une route du module, avec gestion d'état et rafraîchissement de la page. */
export function useApi() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function call<T = Record<string, unknown>>(url: string, body: unknown, opts: { refresh?: boolean } = {}): Promise<T | null> {
    setBusy(true); setError(null);
    try {
      const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error([j.error, ...(j.details ?? [])].filter(Boolean).join(" ") || "Action impossible.");
      if (opts.refresh !== false) router.refresh();
      return j as T;
    } catch (e) { setError(e instanceof Error ? e.message : "Action impossible."); return null; }
    finally { setBusy(false); }
  }
  return { call, busy, error, setError };
}

export function ErrorNote({ error }: { error: string | null }) {
  return error ? <p role="alert" className="mt-3 rounded-xl bg-orange/10 px-4 py-3 text-sm text-orange-dark">{error}</p> : null;
}

export function ActionButton({ url, body, label, confirm, className = "btn btn-dark btn-sm", done }: { url: string; body: unknown; label: string; confirm?: string; className?: string; done?: string }) {
  const { call, busy, error } = useApi();
  const [ok, setOk] = useState(false);
  return (
    <span className="inline-flex flex-col">
      <button type="button" className={className} disabled={busy} onClick={async () => { if (confirm && !window.confirm(confirm)) return; const r = await call(url, body); if (r) setOk(true); }}>{busy ? "…" : label}</button>
      {ok && done && <span role="status" className="mt-1 text-xs text-kaki-dark">{done}</span>}
      {error && <span role="alert" className="mt-1 max-w-xs text-xs text-orange-dark">{error}</span>}
    </span>
  );
}
