"use client";
import { useApi, ErrorNote } from "@/components/fabrication/client";

export function SavForm({ orderId }: { orderId: string }) {
  const { call, busy, error } = useApi();
  return (
    <form className="card mt-4 grid gap-3 p-5 sm:grid-cols-[200px_1fr]" onSubmit={async (e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      const ok = await call("/api/espace-pro/commandes", { action: "sav", order_id: orderId, kind: f.get("kind"), description: f.get("description") });
      if (ok) (e.target as HTMLFormElement).reset();
    }}>
      <div><label className="label" htmlFor="kind">Motif</label><select id="kind" name="kind" className="input"><option value="defaut_fabrication">Défaut de fabrication</option><option value="erreur">Erreur de commande</option><option value="dommage">Colis endommagé</option><option value="perte">Colis perdu</option><option value="retour">Retour</option><option value="autre">Autre</option></select></div>
      <div><label className="label" htmlFor="description">Description</label><textarea id="description" name="description" required minLength={10} rows={3} className="input" /></div>
      <div className="sm:col-span-2"><ErrorNote error={error} /><button className="btn btn-dark btn-sm" disabled={busy}>Ouvrir un dossier SAV</button></div>
    </form>
  );
}
