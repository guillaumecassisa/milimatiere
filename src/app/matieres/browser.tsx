"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { MaterialSwatch } from "@/components/illustrations";

type M = {
  id: string; name: string; family: string; subfamily: string; grade: string | null; color: string | null; finish: string | null; density: number;
  description: string; operations: string[]; technologies: string[]; active: boolean; isDemo: boolean; thicknesses: number[];
};

const swatch = (fam: string) => (["acier", "inox", "aluminium", "autres-metaux"].includes(fam) ? "metal" : fam === "plastiques" ? "plastique" : fam === "autres" ? "autres" : "bois");

export function MaterialBrowser({ materials, families, demo }: { materials: M[]; families: Record<string, string>; demo: boolean }) {
  const [q, setQ] = useState("");
  const [fam, setFam] = useState("tous");
  const [onlyActive, setOnlyActive] = useState(false);
  const list = useMemo(() => {
    const s = q.toLowerCase();
    return materials.filter((m) => (fam === "tous" || m.family === fam) && (!onlyActive || m.active) && (!s || `${m.name} ${m.subfamily} ${m.grade ?? ""} ${m.color ?? ""} ${m.finish ?? ""}`.toLowerCase().includes(s)));
  }, [materials, q, fam, onlyActive]);
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="sticky top-16 z-20 -mx-4 flex flex-wrap items-center gap-3 bg-cream/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-2xl">
        <div className="relative min-w-[220px] flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-black/40" />
          <input className="input !pl-9" placeholder="Rechercher : inox 316, bouleau, noir…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="select !w-auto" value={fam} onChange={(e) => setFam(e.target.value)}>
          <option value="tous">Toutes les familles</option>
          {Object.entries(families).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-orange" checked={onlyActive} onChange={(e) => setOnlyActive(e.target.checked)} />Commandables uniquement</label>
        <span className="text-sm text-black/50">{list.length} références</span>
      </div>
      {demo && <p className="mt-4 rounded-xl bg-orange/10 px-4 py-2 text-sm text-orange-dark">Catalogue de démonstration : la liste des références est indicative, les paramètres techniques restent à valider par l&apos;atelier.</p>}
      {Object.entries(families).map(([k, label]) => {
        const items = list.filter((m) => m.family === k);
        if (!items.length) return null;
        return (
          <section key={k} id={k} className="scroll-mt-36 pt-12">
            <h2 className="text-3xl font-bold">{label}</h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {items.map((m) => (
                <Link key={m.id} href={`/matieres/${m.id}`} className="card group overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg">
                  <div className="relative h-24 overflow-hidden"><MaterialSwatch kind={swatch(m.family)} />
                    <span className={`absolute right-2 top-2 rounded-full px-2.5 py-1 text-[11px] font-bold ${m.active ? "bg-kaki text-cream" : "bg-white/90 text-black/60"}`}>{m.active ? "Commandable" : "Sur demande"}</span>
                  </div>
                  <div className="p-4">
                    <p className="text-xs text-black/50">{m.subfamily}{m.grade ? ` · ${m.grade}` : ""}</p>
                    <h3 className="mt-0.5 font-display text-lg font-bold group-hover:text-orange">{m.name}</h3>
                    <p className="mt-1 line-clamp-2 text-sm text-black/60">{m.description}</p>
                    <p className="mt-3 text-xs text-black/55">{m.thicknesses.length} épaisseurs · {m.thicknesses[0]}–{m.thicknesses[m.thicknesses.length - 1]} mm · {m.operations.includes("cut") ? "découpe" : ""}{m.operations.length > 1 ? " + " : ""}{m.operations.includes("engrave") ? "gravure" : ""}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
