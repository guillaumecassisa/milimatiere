import type { Metadata } from "next";
import { withSeo } from "@/lib/seo/meta";
import Link from "next/link";
import { PageHero, Section } from "@/components/page-hero";

const baseMetadata: Metadata = { title: { absolute: "Découpe laser pour les professionnels | Milimatiere" }, description: "Tarifs HT, remises négociées, comptes multi-utilisateurs, pièces récurrentes et paiement différé : la découpe laser sur mesure pensée pour les entreprises.", alternates: { canonical: "/professionnels" } };
export const generateMetadata = () => withSeo("/professionnels", baseMetadata);

const ADV = [
  ["Tarifs professionnels HT", "Grilles dédiées, remises personnalisées et tarifs négociés par matériau."],
  ["Prix par quantité", "Prix calculé à chaque palier de quantité ; conditions spécifiques pour les volumes récurrents, sur devis."],
  ["Grandes séries", "Nesting optimisé sur plaques pour réduire les chutes et le coût unitaire."],
  ["Pièces récurrentes", "Bibliothèque de pièces : relancez une fabrication en changeant la quantité."],
  ["Documents centralisés", "Devis, bons de commande et factures au même endroit, exportables."],
  ["Plusieurs établissements", "Adresses de livraison et centres de coûts par site."],
  ["Références internes", "Bons de commande, références et centres de coûts sur chaque commande."],
  ["Paiement adapté", "Virement, paiement différé et plafond d'encours après accord de Milimatiere."],
];

const ROLES = [
  ["Administrateur entreprise", "Gère les collaborateurs, les droits et les informations de l'entreprise."],
  ["Bureau d'études", "Importe les fichiers et crée les devis."],
  ["Service achats", "Consulte les prix et transforme les devis en commandes."],
  ["Comptabilité", "Consulte et télécharge les factures, suit les règlements."],
  ["Responsable de validation", "Valide les commandes avant paiement."],
  ["Utilisateur standard", "Crée des devis selon les droits accordés."],
];

export default function ProPage() {
  return (
    <>
      <PageHero eyebrow="Services professionnels" title="Votre atelier de découpe laser, intégré à vos achats." text="Entreprises, artisans, architectes, designers, industriels, bureaux d'études et revendeurs : un compte professionnel adapté à votre organisation." cta={false} />
      <Section eyebrow="Avantages" title="Ce que débloque un compte validé">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ADV.map(([t, d]) => <div key={t} className="card p-6"><h3 className="font-display text-lg font-bold">{t}</h3><p className="mt-2 text-sm text-black/65">{d}</p></div>)}
        </div>
      </Section>
      <section className="bg-kaki py-16 text-cream">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="mt-3 text-3xl font-bold sm:text-4xl">Chacun son rôle, chaque entreprise ses données.</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {ROLES.map(([t, d]) => <div key={t} className="rounded-2xl border border-cream/15 p-5"><p className="font-display font-bold">{t}</p><p className="mt-1 text-sm text-cream/70">{d}</p></div>)}
          </div>
        </div>
      </section>
      <Section eyebrow="Ouverture" title="Comment ça se passe">
        <ol className="grid gap-4 md:grid-cols-4">
          {["Vous déposez votre demande avec vos informations d'entreprise.", "Milimatiere vérifie les informations et peut demander des justificatifs.", "Votre compte est validé : tarifs et conditions sont appliqués.", "Vous invitez vos collaborateurs et commandez."].map((s, i) => (
            <li key={s} className="card p-6"><span className="font-display text-4xl font-bold text-orange">{i + 1}</span><p className="mt-2 text-sm text-black/70">{s}</p></li>
          ))}
        </ol>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/professionnels/ouverture" className="btn btn-orange">Ouvrir un compte professionnel</Link>
          <Link href="/contact?sujet=devis" className="btn btn-ghost">Demander une tarification spécifique</Link>
        </div>
        <p className="mt-4 text-xs text-black/65">Les conditions de paiement différé et le plafond d&apos;encours sont définis individuellement et validés par Milimatiere avant activation.</p>
      </Section>
    </>
  );
}
