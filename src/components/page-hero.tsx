import Link from "next/link";

export function PageHero({ eyebrow, title, text, cta = true, dark = true }: { eyebrow: string; title: string; text?: string; cta?: boolean; dark?: boolean }) {
  return (
    <section className={`${dark ? "tex-grid-dark bg-kaki-dark text-cream" : "tex-grid bg-sand"} `}>
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20">
        <p className="eyebrow text-orange">{eyebrow}</p>
        <h1 className="mt-4 max-w-4xl text-4xl font-bold leading-[1.02] sm:text-6xl">{title}</h1>
        {text && <p className={`mt-5 max-w-2xl text-lg ${dark ? "text-cream/75" : "text-black/65"}`}>{text}</p>}
        {cta && (
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/devis" className="btn btn-orange">Obtenir mon devis</Link>
            <Link href="/matieres" className="btn btn-ghost">Voir les matières</Link>
          </div>
        )}
      </div>
    </section>
  );
}

export function Section({ title, eyebrow, children, className = "" }: { title?: string; eyebrow?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`mx-auto max-w-7xl px-4 py-16 sm:px-6 ${className}`}>
      {eyebrow && <p className="eyebrow text-kaki">{eyebrow}</p>}
      {title && <h2 className="mt-3 max-w-3xl text-3xl font-bold sm:text-4xl">{title}</h2>}
      <div className={title ? "mt-8" : ""}>{children}</div>
    </section>
  );
}

export function NeedsDatabase({ what }: { what: string }) {
  return (
    <div className="card mx-auto max-w-xl p-8 text-center">
      <p className="font-display text-xl font-bold">{what}</p>
      <p className="mt-3 text-sm text-black/60">
        Cette fonctionnalité utilise la base de données de production (comptes, devis, commandes). Elle s&apos;active dès que Supabase est
        relié à la plateforme (variables d&apos;environnement <code>NEXT_PUBLIC_SUPABASE_URL</code>, <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> et{" "}
        <code>SUPABASE_SERVICE_ROLE_KEY</code>).
      </p>
    </div>
  );
}
