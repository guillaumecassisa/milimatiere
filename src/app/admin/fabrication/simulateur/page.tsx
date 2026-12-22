import { Simulator } from "@/components/fabrication/simulator";
import { FabTabs } from "../tabs";

export default function Page() {
  return (
    <div className="max-w-4xl">
      <FabTabs active="simulateur" />
      <p className="mb-4 max-w-[70ch] text-sm text-black/70">Matière + temps machine + main-d&apos;œuvre + préparation + emballage + pertes + transport + marge. Outil interne : les coûts de revient ne sont jamais affichés aux partenaires.</p>
      <Simulator />
    </div>
  );
}
