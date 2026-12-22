import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Mail, LayoutDashboard, FileSpreadsheet } from "lucide-react";
import { JsonLd, serviceJsonLd, breadcrumbJsonLd, faqJsonLd } from "@/components/json-ld";
import { Faq } from "@/components/faq";
import { SERVICES_AVAILABLE, EXAMPLES, FAQ_FAD, FAD_PAGES } from "@/lib/fulfillment/content";

const DESC = "Atelier de production à la demande pour créateurs, marques et e-commerçants : découpe laser, gravure et personnalisation, à l'unité ou en série, expédition directe en marque blanche.";
export const metadata: Metadata = {
  title: { absolute: "Fabrication à la demande et expédition en marque blanche | Milimatiere" },
  description: DESC,
  alternates: { canonical: "/fabrication-a-la-demande" },
};

const STEPS: [string, string][] = [
  ["Envoi du design", "Vos fichiers, la matière, les dimensions et les options de personnalisation."],
  ["Validation technique et tarif", "Étude de faisabilité, prix par palier de quantité, prototype si besoin."],
  ["Commande", "Par e-mail transféré, depuis votre espace ou par import CSV."],
  ["Production", "Découpe, gravure et personnalisation de chaque commande."],
  ["Contrôle qualité", "Dimensions, aspect, texte gravé et quantité vérifiés avant emballage."],
  ["Expédition et suivi", "Envoi direct à votre client, suivi visible dans votre espace."],
];
const PROFILES: [string, string][] = [
  ["Le créateur débordé", "Votre atelier ne suit plus pendant les fêtes ou après une vente qui décolle. Nous prenons le surplus, avec vos fichiers et votre rendu."],
  ["La marque qui externalise", "Vous confiez durablement la fabrication d'une ou plusieurs références pour vous concentrer sur la création et la vente."],
  ["L'e-commerçant sans atelier", "Vous vendez des objets personnalisés sans les fabriquer : nous produisons et livrons vos clients sous votre marque."],
];

export default function Page() {
  return (
    <>
      <JsonLd data={[serviceJsonLd("Fabrication à la demande et expédition en marque blanche", DESC, "/fabrication-a-la-demande"), breadcrumbJsonLd([["Accueil", "/"], ["Fabrication à la demande", "/fabrication-a-la-demande"]]), faqJsonLd(FAQ_FAD)]} />
      <section className="bg-kaki-dark text-cream">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24">
          <h1 className="max-w-4xl text-4xl font-bold leading-[1.02] sm:text-6xl">Vous créez. Nous fabriquons. Vos clients reçoivent.</h1>
          <p className="mt-6 max-w-[60ch] text-lg text-cream/80">Votre atelier de production à la demande pour la découpe laser, la gravure et la personnalisation. De la commande unique à la série, expédition directe en marque blanche.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/fabrication-a-la-demande/demande" className="btn btn-orange">Demander un devis <ArrowRight size={16} /></Link>
            <Link href="/espace-pro" className="btn btn-ghost">Créer mon espace professionnel</Link>
          </div>
          <p className="mt-6 text-sm text-cream/75">Atelier à Mallemort (Bouches-du-Rhône). Chaque référence est étudiée et validée avant production.</p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <h2 className="max-w-3xl text-3xl font-bold sm:text-4xl">Pour qui</h2>
        <div className="mt-8 grid gap-x-10 gap-y-8 md:grid-cols-3">
          {PROFILES.map(([t, d]) => <div key={t} className="border-t-2 border-anthracite pt-5"><h3 className="text-xl font-bold">{t}</h3><p className="mt-2 text-black/70">{d}</p></div>)}
        </div>
      </section>

      <section className="bg-sand">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <h2 className="max-w-3xl text-3xl font-bold sm:text-4xl">Comment ça marche</h2>
          <ol className="mt-8 grid gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
            {STEPS.map(([t, d], i) => <li key={t}><p className="font-display text-xl font-bold"><span className="tabular text-black/65">{i + 1}.</span> {t}</p><p className="mt-1 text-black/70">{d}</p></li>)}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <h2 className="max-w-3xl text-3xl font-bold sm:text-4xl">Ce que nous fabriquons pour vous</h2>
        <dl className="mt-8 grid gap-x-10 gap-y-6 md:grid-cols-2">
          {SERVICES_AVAILABLE.map((s) => <div key={s.title} className="border-t-2 border-anthracite pt-4"><dt className="font-display text-xl font-bold">{s.title}</dt><dd className="mt-1 text-black/70">{s.text}</dd></div>)}
        </dl>
        <p className="mt-8 max-w-[60ch] text-black/70">Par exemple : {EXAMPLES.join(", ").toLowerCase()}. Les matières disponibles sont celles de notre <Link href="/matieres" className="font-semibold text-orange underline-offset-4 hover:underline">banque de matières</Link>.</p>
      </section>

      <section className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2">
        <div>
          <h2 className="text-3xl font-bold sm:text-4xl">Les avantages</h2>
          <ul className="mt-6 space-y-3 text-black/75">
            <li>Aucun investissement en machines ni stock obligatoire.</li>
            <li>Production à l&apos;unité ou en série, selon la faisabilité de chaque référence.</li>
            <li>Renfort ponctuel quand votre atelier est saturé.</li>
            <li>Conditionnement neutre ou selon vos consignes.</li>
          </ul>
        </div>
        <div>
          <h2 className="text-3xl font-bold sm:text-4xl">En marque blanche</h2>
          <p className="mt-6 max-w-[60ch] text-black/75">Le colis part directement chez votre client, sans publicité de notre atelier ni facture de fabrication. Le bon de livraison est neutre, ou à votre nom commercial si vous le configurez. Vous gardez votre boutique, vos prix et la relation avec vos clients.</p>
        </div>
      </section>

      <section className="bg-kaki-dark text-cream">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <h2 className="max-w-3xl text-3xl font-bold sm:text-4xl">Trois façons de transmettre vos commandes</h2>
          <div className="mt-8 grid gap-8 md:grid-cols-3">
            {[[Mail, "Transfert d'e-mail", "Une adresse dédiée reçoit vos notifications de vente Etsy, Shopify ou WooCommerce et prépare la commande."], [LayoutDashboard, "Espace professionnel", "Saisie d'une commande, de plusieurs articles ou de plusieurs destinataires."], [FileSpreadsheet, "Import CSV", "L'export de votre boutique, avec aperçu, doublons signalés et rapport d'erreurs."]].map(([I, t, d]) => {
              const Icon = I as typeof Mail;
              return <div key={t as string} className="border-t border-cream/25 pt-4"><p className="flex items-center gap-2 font-display text-lg font-bold"><Icon size={20} className="shrink-0 text-orange" />{t as string}</p><p className="mt-1 text-sm text-cream/75">{d as string}</p></div>;
            })}
          </div>
          <p className="mt-8 text-sm text-cream/75">Les connexions directes aux boutiques arriveront ensuite, uniquement via les API officielles des plateformes.</p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <h2 className="max-w-3xl text-3xl font-bold sm:text-4xl">Devis ponctuel ou partenariat</h2>
        <div className="mt-8 grid gap-x-10 gap-y-6 md:grid-cols-2">
          <div className="border-t-2 border-anthracite pt-4"><h3 className="text-xl font-bold">Devis ponctuel</h3><p className="mt-1 text-black/70">Une série, un renfort, un nouveau produit à tester : décrivez le projet, nous revenons vers vous avec la faisabilité et un prix.</p></div>
          <div className="border-t-2 border-anthracite pt-4"><h3 className="text-xl font-bold">Partenariat récurrent</h3><p className="mt-1 text-black/70">Vos références validées forment un catalogue privé : vous commandez à nouveau sans repasser par un devis, au tarif convenu.</p></div>
        </div>
        <ul className="mt-10 flex flex-wrap gap-3">
          {FAD_PAGES.map((p) => <li key={p.slug}><Link href={`/fabrication-a-la-demande/${p.slug}`} className="inline-flex items-center gap-2 rounded-full border border-anthracite/20 bg-white px-4 py-2 font-semibold hover:border-anthracite">{p.nav} <ArrowRight size={14} /></Link></li>)}
        </ul>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
        <h2 className="text-3xl font-bold sm:text-4xl">Questions fréquentes</h2>
        <div className="mt-8"><Faq items={FAQ_FAD.map((f) => ({ ...f, cat: "" }))} /></div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <div className="rounded-3xl bg-orange/15 p-8 sm:p-12">
          <h2 className="max-w-2xl text-3xl font-bold sm:text-4xl">Parlez-nous de votre produit.</h2>
          <p className="mt-3 max-w-[60ch] text-black/75">Décrivez votre projet et joignez vos fichiers. Chaque demande est étudiée par l&apos;atelier avant toute proposition de prix.</p>
          <div className="mt-6 flex flex-wrap gap-3"><Link href="/fabrication-a-la-demande/demande" className="btn btn-orange">Envoyer mon design <ArrowRight size={16} /></Link><Link href="/espace-pro" className="btn btn-dark">Créer mon espace professionnel</Link></div>
        </div>
      </section>
    </>
  );
}
