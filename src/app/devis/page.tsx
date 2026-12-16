import type { Metadata } from "next";
import { Configurator } from "@/components/configurator/configurator";

export const metadata: Metadata = {
  title: "Devis découpe laser en ligne — prix instantané",
  description: "Importez vos fichiers DXF ou SVG, choisissez matière, épaisseur et quantité : prix, poids et délai calculés instantanément.",
};

export default function DevisPage() {
  return <Configurator />;
}
