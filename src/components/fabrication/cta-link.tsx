"use client";
import Link from "next/link";
import { track } from "@/lib/client/track";

/** Lien « Demander un devis » mesuré (clic uniquement, sans donnée personnelle). */
export function CtaLink({ href = "/fabrication-a-la-demande/demande", className = "btn btn-orange", children }: { href?: string; className?: string; children: React.ReactNode }) {
  return <Link href={href} className={className} onClick={() => track("cta_devis_click")}>{children}</Link>;
}
