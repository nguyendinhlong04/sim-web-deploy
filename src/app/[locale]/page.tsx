import type { ReactNode } from "react";
import Link from "next/link";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight, Laptop, Smartphone, Wifi, Zap } from "lucide-react";
import NewsCardLink from "@/components/posts/NewsCardLink";
import StructuredData from "@/components/seo/StructuredData";
import AppFeatures from "@/components/shop/AppFeatures";
import Banners from "@/components/shop/Banners";
import FlashSales from "@/components/shop/FlashSales";
import ProductGrid from "@/components/shop/ProductGrid";
import RefreshIfStale from "@/components/shop/RefreshIfStale";
import ShopImage from "@/components/shop/ShopImage";
import FadeIn from "@/components/ui/FadeIn";
import { locales } from "@/i18n/routing";
import { productPath, yen } from "@/lib/format";
import { absoluteUrl, localizedAlternates } from "@/lib/seo";
import {
  getCategories,
  getCompany,
  getHome,
  getNews,
  getProducts,
  type ProductCardData,
} from "@/lib/simcard";

type Props = { params: { locale: string } };

const WIFI_KEYS = ["home_wifi", "fixed_broadband", "pocket_wifi"];

export function generateMetadata({ params }: Props) {
  return { alternates: localizedAlternates(params.locale, "") };
}

/** Lowest monthly (or, for devices, one-time) price in a group. */
function cheapest(products: ProductCardData[], unit: "month" | "once") {
  return products
    .filter((p) => p.priceUnit === unit)
    .reduce<ProductCardData | null>(
      (best, p) => (best && best.price <= p.price ? best : p),
      null,
    );
}

export default async function HomePage({ params: { locale } }: Props) {
  setRequestLocale(locale);
  const [t, nav, common, shop, home, company, categories, products, news] =
    await Promise.all([
      getTranslations({ locale, namespace: "Home" }),
      getTranslations({ locale, namespace: "Nav" }),
      getTranslations({ locale, namespace: "Common" }),
      getTranslations({ locale, namespace: "Shop" }),
      getHome(locale),
      getCompany(),
      getCategories(locale),
      getProducts(locale),
      getNews(locale),
    ]);

  const sims = products.filter((p) => p.categoryKey === "sim");
  const wifi = products.filter((p) => WIFI_KEYS.includes(p.categoryKey));
  const electricity = products.filter((p) => p.categoryKey === "electricity");
  const tech = products.filter(
    (p) => ![...sims, ...wifi, ...electricity].includes(p),
  );
  const heroSim = cheapest(sims, "month");

  const from = (product: ProductCardData | null) =>
    product && shop("from", { price: yen(product.price) });
  const services = [
    {
      name: nav("electric"),
      Icon: Zap,
      href: "/dien",
      text: t("electricServiceDesc"),
      tag: shop("denkiTitle"),
    },
    {
      name: nav("sim"),
      Icon: Smartphone,
      href: "/san-pham/sim",
      text: t("simServiceDesc"),
      tag: from(heroSim),
    },
    {
      name: nav("products"),
      Icon: Laptop,
      href: "/san-pham",
      text: shop("techDesc"),
      tag: from(cheapest(tech, "once")),
    },
    {
      name: nav("homeWifi"),
      Icon: Wifi,
      href: "/home-wifi",
      text: t("wifiServiceDesc"),
      tag: from(cheapest(wifi, "month")),
    },
  ];
  const stats = [
    { value: products.length, label: t("statsProducts") },
    { value: categories.length, label: shop("categories") },
    { value: locales.length, label: nav("lang") },
  ];

  return (
    <div className="flex flex-col gap-14 md:gap-20">
      <RefreshIfStale renderedAt={Date.now()} />
      <StructuredData
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Product categories",
          itemListElement: categories.map((category, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: category.name,
            url: absoluteUrl(`/${locale}/san-pham/${category.key}`),
          })),
        }}
      />

      {/* Hero */}
      <section className="grid items-center gap-10 pt-2 md:pt-6 lg:grid-cols-[1.05fr_.95fr] lg:gap-16">
        <div className="min-w-0">
          <div className="hero-animate font-mono text-xs font-medium uppercase tracking-[.18em] text-accent">
            {t("heroEyebrow")}
          </div>
          <h1
            className="hero-animate mt-5 text-[36px] font-semibold leading-[1.08] tracking-[-0.03em] text-ink [text-wrap:balance] sm:text-[44px] lg:text-[56px] lg:leading-[1.04]"
            style={{ animationDelay: "0.1s" }}
          >
            {t("heroTitle")}
          </h1>
          <p
            className="hero-animate mt-5 max-w-[520px] text-base leading-[1.6] text-ink-2 sm:text-lg"
            style={{ animationDelay: "0.2s" }}
          >
            {t("heroSubtitle")}
          </p>
          <div
            className="hero-animate mt-8 flex flex-wrap gap-3"
            style={{ animationDelay: "0.3s" }}
          >
            <Link
              href={`/${locale}/lien-he`}
              className="inline-flex items-center gap-2 rounded-[14px] bg-accent px-6 py-3.5 text-[15px] font-semibold text-white transition-all duration-200 hover:-translate-y-[1px] hover:bg-accent-dark sm:px-7 sm:py-4 sm:text-base"
            >
              {t("cta")}
              <ArrowRight className="h-[18px] w-[18px]" strokeWidth={2} />
            </Link>
            <a
              href="#services"
              className="inline-flex items-center rounded-[14px] border border-[#E2E5EA] bg-white px-6 py-3.5 text-[15px] font-semibold text-ink transition-colors hover:border-ink sm:px-[26px] sm:py-4 sm:text-base"
            >
              {t("heroSecondaryCta")}
            </a>
          </div>
          <div
            className="hero-animate mt-10 flex items-center gap-6 sm:gap-[34px]"
            style={{ animationDelay: "0.4s" }}
          >
            {stats.map((s, i) => (
              <div
                key={s.label}
                className="flex items-center gap-6 sm:gap-[34px]"
              >
                {i > 0 && <div className="h-[38px] w-px bg-line" />}
                <div>
                  <div className="text-2xl font-semibold tracking-[-0.02em] text-ink sm:text-[30px]">
                    {s.value}
                  </div>
                  <div className="mt-1 font-mono text-[11px] tracking-[.04em] text-ink-3">
                    {s.label}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div
          className="hero-animate relative h-[420px] sm:h-[440px]"
          style={{ animationDelay: "0.25s" }}
        >
          <div className="absolute inset-0 rounded-[28px] border border-[#ECEEF2] bg-[linear-gradient(150deg,#E3EAFC_0%,#F4F6FA_100%)]" />
          {heroSim && (
            <Link
              href={productPath(locale, heroSim)}
              className="absolute left-4 top-6 w-[200px] overflow-hidden rounded-card border border-[#ECEEF2] bg-white shadow-[0_24px_50px_-24px_rgba(16,24,40,.28)] sm:left-[52px] sm:top-[42px] sm:w-[230px]"
            >
              <div className="relative flex aspect-[5/3] items-center justify-center bg-[repeating-linear-gradient(135deg,#F1F4F8_0_10px,#F7F9FC_10px_20px)]">
                {heroSim.imageUrl ? (
                  <ShopImage
                    src={heroSim.imageUrl}
                    alt=""
                    sizes="230px"
                    className="object-cover"
                    priority
                  />
                ) : (
                  <Smartphone
                    className="h-11 w-11 text-[#C2CAD6]"
                    strokeWidth={1.3}
                  />
                )}
              </div>
              <div className="px-4 py-[15px]">
                <div className="font-mono text-[9.5px] uppercase tracking-[.06em] text-accent">
                  {nav("sim")}
                </div>
                <div className="mt-1.5 text-sm font-semibold leading-snug text-ink">
                  {heroSim.name}
                </div>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="text-[19px] font-semibold tracking-[-0.02em] text-ink">
                    {yen(heroSim.price)}
                  </span>
                  <span className="text-[11px] text-[#A6AEBB]">
                    {common("perMonth")}
                  </span>
                </div>
              </div>
            </Link>
          )}
          <Link
            href={`/${locale}/dien`}
            className="absolute bottom-6 right-4 w-[190px] overflow-hidden rounded-card bg-[#0B0F1A] p-5 shadow-[0_24px_50px_-24px_rgba(16,24,40,.4)] sm:bottom-[46px] sm:right-[46px] sm:w-[230px]"
          >
            <div
              aria-hidden="true"
              className="absolute -right-[26px] -top-[30px] h-[120px] w-[120px] rounded-full bg-[radial-gradient(circle,#6689ED_0%,transparent_70%)] opacity-50"
            />
            <div className="relative">
              <div className="inline-flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[.08em] text-[#87A3F1]">
                <Zap className="h-3 w-3" strokeWidth={1.9} />
                {nav("electric")}
              </div>
              <div className="mt-2.5 flex items-baseline gap-2">
                <span className="text-[27px] font-semibold tracking-[-0.02em] text-white">
                  {electricity.length}
                </span>
                <span className="text-[13px] text-[#AEB6C6]">
                  {shop("plans")}
                </span>
              </div>
              <div className="mt-2 text-[13px] font-semibold leading-snug text-white">
                {shop("denkiTitle")} →
              </div>
            </div>
          </Link>
        </div>
      </section>

      {home.banners.length > 0 && (
        <Banners banners={home.banners} products={products} />
      )}

      {/* Services */}
      <FadeIn>
        <section
          id="services"
          className="scroll-mt-24 rounded-[28px] border border-line-soft bg-white p-6 sm:p-10 lg:p-14"
        >
          <div className="font-mono text-xs font-medium uppercase tracking-[.16em] text-[#9AA3B2]">
            {t("servicesTitle")}
          </div>
          <h2 className="mt-3 text-[26px] font-semibold leading-tight tracking-[-0.025em] text-ink sm:text-[34px]">
            {t("servicesDesc")}
          </h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:mt-10 lg:grid-cols-4 lg:gap-5">
            {services.map(({ name, Icon, href, text, tag }) => (
              <Link
                key={href}
                href={`/${locale}${href}`}
                className="flex min-w-0 flex-col rounded-card border border-[#ECEEF2] bg-page p-6 transition-all duration-200 hover:-translate-y-[3px] hover:border-accent/40 hover:shadow-[0_18px_36px_-22px_rgba(16,24,40,.3)] sm:p-7"
              >
                <div className="flex h-[50px] w-[50px] items-center justify-center rounded-[14px] bg-accent/[0.08] text-accent">
                  <Icon className="h-6 w-6" strokeWidth={1.7} />
                </div>
                <h3 className="mt-5 text-[17px] font-semibold text-ink sm:text-[19px]">
                  {name}
                </h3>
                <p className="mt-2 flex-1 text-sm leading-[1.55] text-[#697186]">
                  {text}
                </p>
                {tag && (
                  <span className="mt-4 self-start rounded-[7px] bg-accent/[0.09] px-[9px] py-1 font-mono text-[11px] text-accent">
                    {tag}
                  </span>
                )}
              </Link>
            ))}
          </div>
        </section>
      </FadeIn>

      {home.flashSales.length > 0 && (
        <FadeIn>
          <SectionHeader eyebrow={common("sale")} title={shop("flashSale")} />
          <FlashSales sales={home.flashSales} products={products} />
        </FadeIn>
      )}

      <FadeIn>
        <SectionHeader
          eyebrow={t("featuredSim")}
          title={t("simSectionTitle")}
          href={`/${locale}/san-pham/sim`}
          linkText={t("viewAllSim")}
        />
        <ProductGrid products={sims.slice(0, 8)} />
      </FadeIn>

      <FadeIn>
        <SectionHeader
          eyebrow={t("techEyebrow")}
          title={t("featuredProducts")}
          href={`/${locale}/san-pham`}
          linkText={t("viewAllProducts")}
        />
        <ProductGrid products={tech.slice(0, 8)} />
      </FadeIn>

      <FadeIn>
        <AppFeatures enabled={company.features} />
      </FadeIn>

      {news.length > 0 && (
        <FadeIn>
          <SectionHeader
            eyebrow={nav("news")}
            title={t("newsTitle")}
            href={`/${locale}/tin-tuc`}
            linkText={t("viewAllNews")}
          />
          <div className="grid gap-8 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
            {news.slice(0, 3).map((article) => (
              <NewsCardLink key={article.id} article={article} />
            ))}
          </div>
        </FadeIn>
      )}

      {/* About */}
      <FadeIn>
        <section className="relative overflow-hidden rounded-[28px] bg-[#0B0F1A] px-6 py-12 sm:px-10 sm:py-14 lg:px-14 lg:py-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-[50px] -top-[70px] h-[320px] w-[320px] rounded-full bg-[radial-gradient(circle,#6689ED_0%,transparent_68%)] opacity-[0.34]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-[90px] -left-10 h-[260px] w-[260px] rounded-full bg-[radial-gradient(circle,#4F2FD0_0%,transparent_70%)] opacity-[0.26]"
          />
          <div className="relative grid items-center gap-10 lg:grid-cols-[1.1fr_.9fr] lg:gap-14">
            <div>
              <div className="font-mono text-[11.5px] uppercase tracking-[.16em] text-[#87A3F1]">
                {t("aboutTitle")}
              </div>
              <h2 className="mt-4 text-[28px] font-semibold leading-[1.12] tracking-[-0.025em] text-white sm:text-4xl">
                {t("aboutHeadline")}
              </h2>
              <p className="mt-4 max-w-[480px] text-[15px] leading-[1.62] text-[#AEB6C6] sm:text-base">
                {t("aboutDesc")}
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href={`/${locale}/lien-he`}
                  className="inline-flex items-center gap-2 rounded-[13px] bg-white px-6 py-3.5 text-[15px] font-semibold text-[#0B0F1A] transition-transform duration-200 hover:-translate-y-[1px]"
                >
                  {t("ctaButton")}
                  <ArrowRight className="h-4 w-4" strokeWidth={2} />
                </Link>
                <Link
                  href={`/${locale}/gioi-thieu`}
                  className="inline-flex items-center rounded-[13px] border border-white/15 px-6 py-3.5 text-[15px] font-semibold text-white transition-colors hover:border-white/40"
                >
                  {common("learnMore")}
                </Link>
              </div>
            </div>
            <div className="flex flex-col gap-4">
              {stats.map((s) => (
                <div
                  key={s.label}
                  className="flex items-center gap-[18px] rounded-[18px] border border-white/10 bg-white/5 px-6 py-5"
                >
                  <div className="min-w-[86px] text-[32px] font-semibold tracking-[-0.02em] text-white sm:text-[38px]">
                    {s.value}
                  </div>
                  <div className="text-sm text-[#AEB6C6]">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </FadeIn>
    </div>
  );
}

function SectionHeader({
  eyebrow,
  title,
  href,
  linkText,
}: {
  eyebrow: string;
  title: string;
  href?: string;
  linkText?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:mb-9 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <span className="font-mono text-xs font-medium uppercase tracking-[.16em] text-[#9AA3B2]">
          {eyebrow}
        </span>
        <h2 className="mt-3 text-[26px] font-semibold leading-tight tracking-[-0.025em] text-ink sm:text-[34px]">
          {title}
        </h2>
      </div>
      {href && (
        <Link
          href={href}
          className="group inline-flex shrink-0 items-center gap-1.5 text-[15px] font-semibold text-accent transition-colors hover:text-accent-dark"
        >
          {linkText}
          <ArrowRight
            className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
            strokeWidth={2}
          />
        </Link>
      )}
    </div>
  );
}
