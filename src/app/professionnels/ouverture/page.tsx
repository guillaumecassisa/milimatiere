import type { Metadata } from "next";
import { ProForm } from "./form";

export const metadata: Metadata = { title: { absolute: "Ouvrir un compte professionnel découpe laser | Milimatiere" }, description: "Entreprises, artisans, bureaux d’études : ouvrez votre compte professionnel Milimatiere pour vos tarifs HT, remises négociées et comptes multi-utilisateurs.", alternates: { canonical: "/professionnels/ouverture" } };

export default function OuverturePage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <p className="eyebrow text-kaki">Compte professionnel</p>
      <h1 className="mt-3 text-4xl font-bold sm:text-5xl">Ouvrir un compte professionnel</h1>
      <p className="mt-4 text-black/65">Votre demande est étudiée par l&apos;équipe Milimatiere. Vous serez informé par e-mail de chaque changement de statut.</p>
      <ProForm />
    </div>
  );
}
