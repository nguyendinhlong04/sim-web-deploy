import { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { getAboutData } from "@/lib/about-cache";
import { locales } from "@/i18n/routing";
import AboutBentoGrid from "./AboutBentoGrid";

// Revalidate so admin edits to the about page show up on the public site
// (matches the other public data pages). Without this the page is frozen at
// build time and never reflects saved changes.
export const revalidate = 300;

type Props = {
  params: { locale: string };
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await getAboutData(params.locale);
  const hero = data.sections.find((s) => s.sectionType === "HERO");
  const title = hero?.translation?.title || "About Us";
  const description = hero?.translation?.description || "";

  return {
    title,
    description: description.slice(0, 160),
    openGraph: {
      title,
      description: description.slice(0, 160),
      locale: params.locale,
      type: "website",
      ...(hero?.imageUrl ? { images: [{ url: hero.imageUrl }] } : {}),
    },
  };
}

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function AboutPage({ params }: Props) {
  setRequestLocale(params.locale);
  const data = await getAboutData(params.locale);

  return <AboutBentoGrid sections={data.sections} />;
}
