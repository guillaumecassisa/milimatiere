import type { Metadata } from "next";
import { Configurator } from "@/components/configurator/configurator";

export const metadata: Metadata = { title: { absolute: "Devis découpe laser en ligne, prix instantané | Milimatiere" }, description: "Importez vos fichiers DXF ou SVG, choisissez matière, épaisseur et quantité : prix, poids et délai de votre découpe laser calculés instantanément en ligne.", alternates: { canonical: "/devis" } };

export default function DevisPage() {
  return <Configurator />;
}
