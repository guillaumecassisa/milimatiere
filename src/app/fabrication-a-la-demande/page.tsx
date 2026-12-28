import type { Metadata } from "next";
import { withSeo } from "@/lib/seo/meta";
import Link from "next/link";
import { ArrowRight, Mail, LayoutDashboard, FileSpreadsheet, Package, FileCheck2, Boxes } from "lucide-react";
import { JsonLd, serviceJsonLd, breadcrumbJsonLd, faqJsonLd } from "@/components/json-ld";
import { Faq } from "@/components/faq";
import { FAQ_FAD, FAD_PAGES } from "@/lib/fulfillment/content";
import { SellerNav } from "@/components/fabrication/seller-nav";
import { CtaLink } from "@/components/fabrication/cta-link";
import { MarginSimulator } from "@/components/fabrication/margin-simulator";
import { PriceTable } from "@/components/fabrication/price-table";
import { priceIdeas } from "@/lib/fulfillment/price-examples";
import { IDEAS } from "@/lib/fulfillment/ideas";

const DESC = "Vendez des objets en bois découpés et gravés au laser sans machine ni stock : déposez votre fichier, voyez votre marge, nous fabriquons dès 1 pièce et expédions à vos clients en colis neutre.";
const baseMetadata: Metadata = {
  title: { absolute: "Découpe et gravure laser bois à la demande pour vendeurs Etsy et Shopify | Milimatiere" },
  openGraph: { title: "Vendez vos objets en bois, nous les fabriquons et les expédions", description: DESC, url: "/fabrication-a-la-demande" },
  description: DESC,
  alternates: { canonical: "/fabrication-a-la-demande" },
};
export const generateMetadata = () => withSeo("/fabrication-a-la-demande", baseMetadata);

export const revalidate = 3600;

const PLATFORMS = ["Etsy", "Shopify", "WooCommerce", "Wix", "PrestaShop", "Amazon", "eBay", "votre site"];
const STEPS: [string, string][] = [
  ["Déposez votre fichier", "SVG ou DXF à l'échelle, ou une forme simple à coter. Pas besoin de compte."],
  ["Voyez prix et marge", "Le prix de fabrication s'affiche en quelques secondes, avec votre marge par vente."],
  ["Fichier vérifié", "Contours ouverts, détails trop fins, doublons : l'atelier contrôle avant la première découpe."],
  ["Découpé, gravé, expédié", "Chaque commande part chez votre client dans un colis neutre, sans facture ni prix."],
];
const PROMISES: [typeof Package, string, string][] = [
  [Boxes, "Dès 1 pièce", "Pas de stock à constituer : on fabrique quand vous vendez, à l'unité ou en série."],
  [FileCheck2, "Fichier vérifié", "Chaque fichier est contrôlé avant découpe, et un prototype est possible avant de vendre."],
  [Package, "Colis à votre nom", "Aucune publicité de l'atelier, aucun prix sur le bon de livraison."],
];

export default async function Page() {
  const { rows, minOrderHT, estimate } = await priceIdeas(IDEAS.slice(0, 4));
  return (
    <>
      <JsonLd data={[serviceJsonLd("Découpe et gravure laser bois à la demande pour vendeurs", DESC, "/fabrication-a-la-demande"), breadcrumbJsonLd([["Accueil", "/"], ["Fabrication à la demande", "/fabrication-a-la-demande"]]), faqJsonLd(FAQ_FAD)]} />
      <SellerNav current="/fabrication-a-la-demande" />
      <section className="bg-kaki-dark text-cream">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24">
          <p className="font-semibold text-orange">Pour les vendeurs d&apos;objets en bois</p>
          <h1 className="mt-3 max-w-4xl text-4xl font-bold leading-[1.02] sm:text-6xl">Vendez vos créations en bois. On les découpe, on les grave, on les expédie.</h1>
          <p className="mt-6 max-w-[60ch] text-lg text-cream/80">Sans laser, sans stock, sans emballage à faire. Vous gardez votre boutique et vos prix ; l&apos;atelier fabrique chaque commande et l&apos;envoie à votre client.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="#simulateur" className="btn btn-orange">Déposer mon fichier <ArrowRight size={16} /></Link>
            <Link href="/espace-pro" className="btn btn-ghost">Nous confier mes commandes</Link>
          </div>
          <ul className="mt-12 grid gap-6 border-t border-cream/20 pt-8 sm:grid-cols-3">
            {PROMISES.map(([Icon, t, d]) => <li key={t}><p className="flex items-center gap-2 font-display text-lg font-bold"><Icon size={20} className="shrink-0 text-orange" />{t}</p><p className="mt-1 text-sm text-cream/75">{d}</p></li>)}
          </ul>
        </div>
      </section>

      <section className="border-b border-black/10 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-baseline gap-x-6 gap-y-2 px-4 py-6 sm:px-6">
          <p className="text-sm font-semibold text-black/65">Vous vendez sur</p>
          <ul className="flex flex-wrap gap-x-5 gap-y-1 font-display text-lg font-bold text-black/80">{PLATFORMS.map((p) => <li key={p}>{p}</li>)}</ul>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
        <div className="grid gap-6 rounded-3xl bg-orange/15 p-8 sm:p-10 md:grid-cols-[1.4fr_1fr] md:items-end">
          <div>
            <h2 className="max-w-2xl text-3xl font-bold sm:text-4xl">Trop de commandes pour votre atelier ? Confiez-nous votre fabrication laser.</h2>
            <p className="mt-3 max-w-[60ch] text-black/75">Renfort ponctuel ou production régulière en tilleul et bois massif, à partir de vos fichiers SVG ou DXF : étude, prototype si nécessaire, puis production après votre accord.</p>
          </div>
          <div className="flex flex-wrap gap-3 md:justify-end">
            <Link href="/fabrication-a-la-demande/sous-traitance-decoupe-laser" className="btn btn-dark">Sous-traitance laser</Link>
            <CtaLink>Demander un devis</CtaLink>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <h2 className="max-w-3xl text-3xl font-bold sm:text-4xl">Votre fichier devient un produit, en quatre étapes</h2>
        <ol className="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(([t, d], i) => <li key={t} className="border-t-2 border-anthracite pt-4"><p className="font-display text-xl font-bold"><span className="tabular text-black/65">{i + 1}.</span> {t}</p><p className="mt-1 text-black/70">{d}</p></li>)}
        </ol>
      </section>

      <section id="simulateur" className="scroll-mt-20 bg-sand">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <h2 className="max-w-3xl text-3xl font-bold sm:text-4xl">Combien gagnez-vous par vente ?</h2>
          <p className="mt-3 max-w-[60ch] text-black/70">Le prix de fabrication vient de notre moteur de devis. Vous ajoutez votre prix de vente, la commission de votre plateforme et vos frais d&apos;envoi.</p>
          <div className="mt-8"><MarginSimulator /></div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="max-w-3xl text-3xl font-bold sm:text-4xl">Des prix calculés selon la quantité, sans abonnement</h2>
          <Link href="/fabrication-a-la-demande/tarifs" className="inline-flex items-center gap-1.5 font-semibold text-orange-dark hover:underline">Tous les tarifs <ArrowRight size={16} /></Link>
        </div>
        <div className="mt-8"><PriceTable rows={rows} minOrderHT={minOrderHT} estimate={estimate} /></div>
      </section>

      <section className="bg-kaki-dark text-cream">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <h2 className="max-w-3xl text-3xl font-bold sm:text-4xl">Vos commandes arrivent, on s&apos;occupe du reste</h2>
          <div className="mt-8 grid gap-8 md:grid-cols-3">
            {[[Mail, "Transfert d'e-mail", "En cours de mise en service : la notification de vente de votre boutique, transférée à votre adresse dédiée, préparera la commande avec sa personnalisation, puis l'atelier la vérifiera."], [LayoutDashboard, "Espace vendeur", "Saisissez une commande, plusieurs articles ou plusieurs destinataires, et suivez chaque envoi."], [FileSpreadsheet, "Import CSV", "L'export de votre boutique, avec aperçu, doublons signalés et rapport d'erreurs."]].map(([I, t, d]) => {
              const Icon = I as typeof Mail;
              return <div key={t as string} className="border-t border-cream/25 pt-4"><p className="flex items-center gap-2 font-display text-lg font-bold"><Icon size={20} className="shrink-0 text-orange" />{t as string}</p><p className="mt-1 text-sm text-cream/75">{d as string}</p></div>;
            })}
          </div>
          <div className="mt-10 grid gap-8 border-t border-cream/20 pt-8 md:grid-cols-3">
            <div><h3 className="font-display text-lg font-bold">Sans engagement</h3><p className="mt-1 text-sm text-cream/75">Pas d&apos;abonnement ni de volume minimum mensuel. Vous commandez quand vous vendez.</p></div>
            <div><h3 className="font-display text-lg font-bold">En marque blanche</h3><p className="mt-1 text-sm text-cream/75">Bon de livraison neutre ou à votre nom commercial, sans prix ni publicité.</p></div>
            <div><h3 className="font-display text-lg font-bold">Suivi dans votre espace</h3><p className="mt-1 text-sm text-cream/75">Statut de fabrication, contrôle qualité et numéro de suivi pour chaque commande.</p></div>
          </div>
          <Link href="/espace-pro" className="btn btn-orange mt-10">Nous confier mes commandes <ArrowRight size={16} /></Link>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 md:grid-cols-2">
        <div className="rounded-3xl bg-orange/15 p-8">
          <h2 className="text-2xl font-bold sm:text-3xl">Pas encore de produit ?</h2>
          <p className="mt-3 max-w-[52ch] text-black/75">Porte-clés, dessous de verre, plaques, marque-places : des formats simples à personnaliser, avec leur prix de fabrication.</p>
          <Link href="/fabrication-a-la-demande/idees-de-produits" className="btn btn-orange mt-6">Voir les idées de produits</Link>
        </div>
        <div className="rounded-3xl bg-sand p-8">
          <h2 className="text-2xl font-bold sm:text-3xl">Une idée, mais pas de fichier ?</h2>
          <p className="mt-3 max-w-[52ch] text-black/75">Le Studio dessine votre fichier de découpe à partir d&apos;un croquis, d&apos;une photo ou d&apos;une description, sur devis.</p>
          <Link href="/fabrication-a-la-demande/studio" className="btn btn-dark mt-6">Découvrir le Studio</Link>
        </div>
      </section>

      <section className="bg-sand">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_1.2fr]">
          <h2 className="text-3xl font-bold sm:text-4xl">L&apos;atelier</h2>
          <div className="space-y-4 text-black/75">
            <p className="max-w-[62ch]">Un atelier de découpe et gravure laser à Mallemort, dans les Bouches-du-Rhône. Dix essences de bois massif, de 1 à 4 mm, jusqu&apos;au format A3 : tilleul, peuplier, bouleau, hêtre, chêne, noyer, frêne, érable, merisier et pin.</p>
            <p className="max-w-[62ch]">Chaque commande est contrôlée avant emballage : texte gravé conforme, aspect, dimensions et quantité.</p>
            <ul className="flex flex-wrap gap-3 pt-2">
              {FAD_PAGES.map((p) => <li key={p.slug}><Link href={`/fabrication-a-la-demande/${p.slug}`} className="inline-flex items-center gap-2 rounded-full border border-anthracite/20 bg-white px-4 py-2 text-sm font-semibold hover:border-anthracite">{p.nav} <ArrowRight size={14} /></Link></li>)}
            </ul>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
        <h2 className="text-3xl font-bold sm:text-4xl">Questions fréquentes</h2>
        <div className="mt-8"><Faq items={FAQ_FAD.map((f) => ({ ...f, cat: "" }))} /></div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <div className="rounded-3xl bg-kaki-dark p-8 text-cream sm:p-12">
          <h2 className="max-w-2xl text-3xl font-bold sm:text-4xl">Votre prochain produit commence par un fichier.</h2>
          <p className="mt-3 max-w-[60ch] text-cream/80">Déposez-le pour voir son prix, ou décrivez votre projet à l&apos;atelier.</p>
          <div className="mt-6 flex flex-wrap gap-3"><Link href="#simulateur" className="btn btn-orange">Déposer mon fichier <ArrowRight size={16} /></Link><CtaLink className="btn btn-ghost">Demander un devis</CtaLink></div>
        </div>
      </section>
    </>
  );
}
