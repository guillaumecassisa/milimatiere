import Link from "next/link";

export const SELLER_LINKS: [string, string][] = [
  ["/fabrication-a-la-demande", "Vendre sans atelier"],
  ["/fabrication-a-la-demande/simulation", "Simuler ma marge"],
  ["/fabrication-a-la-demande/tarifs", "Tarifs"],
  ["/fabrication-a-la-demande/idees-de-produits", "Idées de produits"],
  ["/fabrication-a-la-demande/studio", "Studio"],
  ["/espace-pro", "Espace vendeur"],
];

export function SellerNav({ current }: { current: string }) {
  return (
    <nav aria-label="Fabrication à la demande" className="border-b border-black/10 bg-white">
      <ul className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 py-2 text-sm font-semibold sm:px-6">
        {SELLER_LINKS.map(([href, label]) => (
          <li key={href} className="shrink-0"><Link href={href} aria-current={current === href ? "page" : undefined} className={`block rounded-full px-3 py-1.5 ${current === href ? "bg-anthracite text-cream" : "text-black/70 hover:bg-black/5"}`}>{label}</Link></li>
        ))}
      </ul>
    </nav>
  );
}
