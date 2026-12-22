"use client";
import { useApi, ErrorNote } from "@/components/fabrication/client";

export function RequestStatus({ id, status, notes, demo }: { id: string; status: string; notes: string; demo: boolean }) {
  const { call, busy, error } = useApi();
  return (
    <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (demo) return; const f = new FormData(e.currentTarget); call("/api/admin/fabrication", { action: "request_update", id, status: f.get("status"), notes: (f.get("notes") as string) || undefined }); }}>
      <select aria-label="Statut" name="status" defaultValue={status} className="input w-44 !py-1.5"><option value="nouvelle">Nouvelle</option><option value="en_etude">En étude</option><option value="devis_envoye">Devis envoyé</option><option value="gagnee">Gagnée</option><option value="perdue">Perdue</option></select>
      <input aria-label="Notes" name="notes" defaultValue={notes} placeholder="Notes internes" className="input min-w-48 flex-1 !py-1.5" />
      <button className="btn btn-dark btn-sm" disabled={busy || demo}>Enregistrer</button>
      <ErrorNote error={error} />
    </form>
  );
}
