import type { Metadata } from "next";
import { AuthForm } from "./auth-form";

export const metadata: Metadata = { title: "Connexion et inscription" };

export default function ConnexionPage() {
  return (
    <div className="tex-grid min-h-[70vh] px-4 py-14">
      <div className="mx-auto max-w-md"><AuthForm /></div>
    </div>
  );
}
