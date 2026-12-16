import { SITE_URL } from "@/lib/data/mode";
import { company } from "@/lib/format";

/** Données structurées schema.org — uniquement des faits connus, jamais d'avis ni de note inventés. */
export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

export function orgJsonLd() {
  const c = company();
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#org`,
        name: "Milimatiere",
        url: SITE_URL,
        logo: `${SITE_URL}/icon.svg`,
        slogan: "De l'idée à la matière",
        ...(c.legal ? { legalName: c.legal } : {}),
        ...(c.email ? { email: c.email } : {}),
        ...(c.phone ? { telephone: c.phone } : {}),
        ...(c.siret ? { identifier: c.siret } : {}),
      },
      { "@type": "WebSite", "@id": `${SITE_URL}/#site`, url: SITE_URL, name: "Milimatiere", inLanguage: "fr-FR", publisher: { "@id": `${SITE_URL}/#org` } },
    ],
  };
}

export const serviceJsonLd = (name: string, description: string, path: string) => ({
  "@context": "https://schema.org",
  "@type": "Service",
  name,
  description,
  url: `${SITE_URL}${path}`,
  provider: { "@id": `${SITE_URL}/#org` },
  areaServed: { "@type": "Country", name: "France" },
});

export const faqJsonLd = (items: { q: string; a: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: items.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
});

export const breadcrumbJsonLd = (items: [string, string][]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${SITE_URL}${path}` })),
});
