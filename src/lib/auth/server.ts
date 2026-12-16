import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { hasDatabase } from "../data/mode";
import { db } from "../data/repo";

export async function supabaseServer() {
  const store = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          /* appel depuis un composant serveur : ignoré */
        }
      },
    },
  });
}

export type SessionUser = { id: string; email: string; role: "client" | "atelier" | "admin" } | null;

export async function currentUser(): Promise<SessionUser> {
  if (!hasDatabase() || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return null;
  const sb = await supabaseServer();
  const { data } = await sb.auth.getUser();
  if (!data.user) return null;
  const { data: p } = await db().from("profiles").select("role").eq("id", data.user.id).maybeSingle();
  return { id: data.user.id, email: data.user.email ?? "", role: (p?.role as "client") ?? "client" };
}

export async function requireStaff(): Promise<NonNullable<SessionUser>> {
  const u = await currentUser();
  if (!u || u.role === "client") throw new Error("Accès réservé à l'atelier.");
  return u;
}

export async function audit(actor: string, action: string, entity: string, entityId: string, diff?: unknown) {
  if (!hasDatabase()) return;
  await db().from("admin_audit_log").insert({ actor, action, entity, entity_id: entityId, diff });
}
