import { Metadata } from "next";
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
  const data = await getAboutData(params.locale);

  return (
    <div className="relative -mx-4 -my-10 sm:-mx-6">
      {/* Gradient background behind the grid */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-[500px] w-[500px] rounded-full bg-gradient-to-br from-blue-100/60 to-purple-100/40 blur-3xl" />
        <div className="absolute -right-32 top-1/3 h-[400px] w-[400px] rounded-full bg-gradient-to-bl from-cyan-100/50 to-blue-100/30 blur-3xl" />
        <div className="absolute -bottom-32 left-1/4 h-[350px] w-[350px] rounded-full bg-gradient-to-tr from-violet-100/40 to-pink-100/30 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <AboutBentoGrid sections={data.sections} />
      </div>
    </div>
  );
}
