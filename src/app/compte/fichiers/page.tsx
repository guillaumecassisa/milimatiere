import { currentUser } from "@/lib/auth/server";
import { db } from "@/lib/data/repo";

export default async function FichiersPage() {
  const user = await currentUser();
  if (!user) return null;
  const { data } = await db().from("cad_files").select("id, file_name, size_bytes, created_at, storage_path").eq("owner_id", user.id).order("created_at", { ascending: false });
  // liens de téléchargement temporaires (10 minutes), jamais d'URL publique
  const links = await Promise.all((data ?? []).map((f) => db().storage.from("cad-files").createSignedUrl(f.storage_path, 600)));
  return (
    <div>
      <h1 className="text-4xl font-bold">Mes fichiers</h1>
      <p className="mt-2 text-sm text-black/65">Vos fichiers techniques sont stockés de façon privée. Les liens expirent après 10 minutes.</p>
      <ul className="card mt-6 divide-y divide-black/5">
        {(data ?? []).map((f, i) => (
          <li key={f.id} className="flex items-center justify-between p-4 text-sm"><span className="font-semibold">{f.file_name}</span><span className="text-black/65">{(f.size_bytes / 1024).toFixed(0)} Ko · {new Date(f.created_at).toLocaleDateString("fr-FR")}</span>{links[i].data && <a className="font-semibold text-orange" href={links[i].data!.signedUrl}>Télécharger</a>}</li>
        ))}
        {!data?.length && <li className="p-6 text-sm text-black/65">Aucun fichier.</li>}
      </ul>
    </div>
  );
}
