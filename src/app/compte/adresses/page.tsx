import { revalidatePath } from "next/cache";
import { currentUser } from "@/lib/auth/server";
import { db } from "@/lib/data/repo";

async function addAddress(fd: FormData) {
  "use server";
  const user = await currentUser();
  if (!user) return;
  await db().from("addresses").insert({ user_id: user.id, kind: String(fd.get("kind")), label: String(fd.get("label") ?? ""), line1: String(fd.get("line1")), postal_code: String(fd.get("postal_code")), city: String(fd.get("city")), country: String(fd.get("country") ?? "FR") });
  revalidatePath("/compte/adresses");
}

export default async function AdressesPage() {
  const user = await currentUser();
  if (!user) return null;
  const { data } = await db().from("addresses").select("*").eq("user_id", user.id);
  return (
    <div className="space-y-6">
      <h1 className="text-4xl font-bold">Adresses</h1>
      <div className="grid gap-4 md:grid-cols-2">
        {(data ?? []).map((a) => <div key={a.id} className="card p-5 text-sm"><p className="eyebrow text-kaki">{a.kind}</p><p className="mt-1 font-semibold">{a.label}</p><p>{a.line1}</p><p>{a.postal_code} {a.city} — {a.country}</p></div>)}
      </div>
      <form action={addAddress} className="card grid gap-3 p-6 sm:grid-cols-2">
        <h2 className="font-bold sm:col-span-2">Ajouter une adresse</h2>
        <select name="kind" className="select"><option value="livraison">Livraison</option><option value="facturation">Facturation</option></select>
        <input name="label" placeholder="Libellé (atelier, siège…)" className="input" />
        <input name="line1" required placeholder="Adresse" className="input sm:col-span-2" />
        <input name="postal_code" required placeholder="Code postal" className="input" />
        <input name="city" required placeholder="Ville" className="input" />
        <button className="btn btn-orange sm:col-span-2">Enregistrer</button>
      </form>
    </div>
  );
}
