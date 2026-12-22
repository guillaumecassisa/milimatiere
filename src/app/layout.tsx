import type { Metadata, Viewport } from "next";
import "@fontsource-variable/archivo/wdth.css";
import "@fontsource-variable/manrope";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

import { JsonLd, orgJsonLd } from "@/components/json-ld";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "Milimatiere — Découpe et gravure laser sur mesure, devis en ligne", template: "%s | Milimatiere" },
  description:
    "Découpe laser sur mesure et gravure laser personnalisée : importez votre DXF, choisissez votre matière (bois, inox, aluminium, plexiglas…) prix instantané sur les bois massifs, devis pour les métaux et le plexiglas.",
  keywords: ["découpe laser sur mesure", "gravure laser personnalisée", "découpe laser bois", "découpe laser inox", "découpe laser aluminium", "découpe laser plexiglas", "devis découpe laser en ligne", "fabrication de pièces DXF", "découpe laser professionnelle"],
  openGraph: { siteName: "Milimatiere", locale: "fr_FR", type: "website" },
};
export const viewport: Viewport = { themeColor: "#30392A" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className="min-h-screen">
        <JsonLd data={orgJsonLd()} />
        <SiteHeader />
        <main>{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
