import type { Metadata } from "next";
import { withSeo } from "@/lib/seo/meta";
import { Configurator } from "@/components/configurator/configurator";

const baseMetadata: Metadata = {
  title: {
    absolute: "Devis découpe laser : bois, métal et plexiglas | Milimatiere"
  },
  description: "Importez votre fichier DXF ou SVG. Obtenez un prix instantané pour le bois massif éligible au format A3, ou demandez un devis pour vos pièces métalliques et plexiglas.",
  alternates: { canonical: "/devis" }
};
export const generateMetadata = () => withSeo("/devis", baseMetadata);

export default function DevisPage() {
  return <Configurator />;
}
