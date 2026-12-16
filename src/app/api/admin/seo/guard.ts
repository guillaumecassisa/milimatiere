import "server-only";
import { hasDatabase } from "@/lib/data/mode";
import { currentUser } from "@/lib/auth/server";

/** Personnel uniquement en production ; en démonstration (sans base) l'outil reste utilisable localement. */
export async function seoStaff(): Promise<{ ok: true; userId: string | null } | { ok: false }> {
  if (!hasDatabase()) return { ok: true, userId: null };
  const u = await currentUser();
  return u && u.role !== "client" ? { ok: true, userId: u.id } : { ok: false };
}
