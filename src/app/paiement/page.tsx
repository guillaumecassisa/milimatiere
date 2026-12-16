export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { Checkout } from "./checkout";
import { hasDatabase, hasStripe } from "@/lib/data/mode";
import { currentUser } from "@/lib/auth/server";
export const metadata: Metadata = { title: "Paiement" };
export default async function PaiementPage() {
  const user = await currentUser();
  return <Checkout enabled={hasDatabase() && hasStripe()} loggedIn={!!user} />;
}
