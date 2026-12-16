import Link from "next/link";
import { currentUser } from "@/lib/auth/server";
import { db } from "@/lib/data/repo";

const STATUS: Record<string, string> = { demande_envoyee: "Demande envoyée", en_validation: "En cours de validation", infos_requises: "Informations complémentaires nécessaires", valide: "Compte validé", refuse: "Compte refusé", suspendu: "Compte suspendu" };
const ROLE: Record<string, string> = { admin_entreprise: "Administrateur entreprise", bureau_etudes: "Bureau d'études", achats: "Service achats", comptabilite: "Comptabilité", utilisateur: "Utilisateur standard", validateur: "Responsable de validation" };

export default async function EntreprisePage() {
  const user = await currentUser();
  if (!user) return null;
  const { data: m } = await db().from("company_members").select("role, companies(*)").eq("user_id", user.id).maybeSingle();
  if (!m) return (
    <div className="card p-8"><h1 className="text-3xl font-bold">Compte professionnel</h1><p className="mt-3 text-black/60">Vous n&apos;êtes rattaché à aucune entreprise.</p><Link href="/professionnels/ouverture" className="btn btn-orange mt-6">Ouvrir un compte professionnel</Link></div>
  );
  const c = m.companies as unknown as { id: string; legal_name: string; siret: string; status: string; status_note: string | null; discount_pct: number; deferred_payment_enabled: boolean; credit_limit: number };
  const { data: members } = await db().from("company_members").select("role, profiles(email)").eq("company_id", c.id);
  return (
    <div className="space-y-6">
      <h1 className="text-4xl font-bold">{c.legal_name}</h1>
      <div className="card grid gap-4 p-6 text-sm sm:grid-cols-3">
        <p><span className="text-black/50">Statut</span><br /><b>{STATUS[c.status]}</b></p>
        <p><span className="text-black/50">SIRET</span><br /><b>{c.siret}</b></p>
        <p><span className="text-black/50">Paiement différé</span><br /><b>{c.deferred_payment_enabled ? `Activé — encours max ${c.credit_limit} €` : "Non activé"}</b></p>
        {c.status_note && <p className="sm:col-span-3 rounded-lg bg-orange/10 p-3 text-orange-dark">{c.status_note}</p>}
      </div>
      <div className="card p-6">
        <h2 className="text-lg font-bold">Collaborateurs</h2>
        <ul className="mt-3 divide-y divide-black/5 text-sm">
          {(members ?? []).map((x, i) => <li key={i} className="flex justify-between py-2"><span>{(x.profiles as unknown as { email: string })?.email}</span><span className="text-black/60">{ROLE[x.role]}</span></li>)}
        </ul>
        {m.role === "admin_entreprise" && c.status === "valide" && <p className="mt-4 text-sm text-black/55">Pour inviter un collaborateur, utilisez le formulaire d&apos;invitation (envoi d&apos;un lien sécurisé à usage unique).</p>}
      </div>
    </div>
  );
}
