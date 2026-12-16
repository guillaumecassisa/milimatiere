import "server-only";
import { redirect } from "next/navigation";
import { hasDatabase } from "../data/mode";
import { currentUser } from "../auth/server";

/** En production : réservé au personnel. Sans base : lecture seule des données de démonstration. */
export async function adminContext() {
  if (!hasDatabase()) return { mode: "demo" as const, user: null };
  const user = await currentUser();
  if (!user || user.role === "client") redirect("/connexion");
  return { mode: "live" as const, user };
}
