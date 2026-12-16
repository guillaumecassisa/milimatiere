import { notFound } from "next/navigation";
import { seoMeta } from "@/lib/seo/meta";
import { landingBySlug } from "@/lib/seo/landings";
import { LandingPage } from "@/components/landing-page";

const SLUG = "/lettres-et-prenoms-en-bois";
export const generateMetadata = () => { const l = landingBySlug(SLUG)!; return seoMeta(SLUG, { title: l.title, description: l.description }); };

export default function Page() {
  const l = landingBySlug(SLUG);
  if (!l) notFound();
  return <LandingPage l={l} />;
}
