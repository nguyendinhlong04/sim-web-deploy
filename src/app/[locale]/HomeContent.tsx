"use client";

import { useTranslations, useLocale } from "next-intl";
import Link from "next/link";
import Image from "next/image";
import FadeIn from "@/components/ui/FadeIn";
import { Zap, Smartphone, Laptop, Wifi, ArrowRight } from "lucide-react";
import CatalogProductCard from "@/components/products/CatalogProductCard";
import { SOLD_LABELS, NUMBER_LOCALE_MAP } from "@/lib/sold-labels";

type SimProduct = {
  id: string;
  slug: string;
  group: string;
  provider: string;
  dataCapacity: string;
  validityDays: number;
  sellingPrice: number | null;
  promoSellingPrice: number | null;
  billingRate: number | null;
  promoBillingRate: number | null;
  nextBillingDate: string | null;
  soldCount?: number;
  translations: { name: string; subtitle: string }[];
  media: { url: string; type: string }[];
};

type CatalogProduct = {
  id: string;
  slug: string;
  name: string;
  brand: string | null;
  condition: string | null;
  originalPrice: number;
  salePrice: number | null;
  discount: number | null;
  rating: number;
  ratingCount: number;
  imageUrl: string | null;
  category: { slug: string; name: string };
};

type PostTranslation = {
  title: string;
  excerpt?: string | null;
  featuredImg?: string | null;
};

type Post = {
  id: string;
  slug: string;
  category: string | null;
  publishedAt: string | null;
  author: { name: string };
  translations: PostTranslation[];
};

type LandingHero = {
  translation: {
    title: string;
    subtitle: string | null;
    buttonText: string | null;
    buttonUrl: string | null;
  } | null;
};

type LandingData = {
  hero: LandingHero | null;
};

export type HomeContentProps = {
  simProducts: SimProduct[];
  catalogProducts: CatalogProduct[];
  posts: Post[];
  landing: LandingData | null;
};

/* SkyMobile design tokens (see design-reference/CONVENTIONS.md) */
const STRIPES =
  "bg-[repeating-linear-gradient(135deg,#F1F4F8_0_10px,#F7F9FC_10px_20px)]";
const CARD_HOVER =
  "transition-all duration-200 hover:-translate-y-[3px] hover:border-accent/40 hover:shadow-[0_18px_36px_-22px_rgba(16,24,40,.3)]";

function FadeInSection({
  children,
  className = "",
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <FadeIn className={className} delay={delay}>
      {children}
    </FadeIn>
  );
}

function SectionHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:mb-9 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && (
          <span className="font-mono text-xs font-medium uppercase tracking-[.16em] text-[#9AA3B2]">
            {eyebrow}
          </span>
        )}
        <h2
          className={`text-[26px] font-semibold leading-tight tracking-[-0.025em] text-ink sm:text-[34px] ${
            eyebrow ? "mt-3" : ""
          }`}
        >
          {title}
        </h2>
        {description && (
          <p className="mt-3 max-w-xl text-[15px] leading-[1.6] text-ink-2">
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

function ViewAllLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-1.5 text-[15px] font-semibold text-accent transition-colors hover:text-accent-dark"
    >
      {label}
      <ArrowRight
        className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
        strokeWidth={2}
      />
    </Link>
  );
}

const SERVICES = [
  {
    key: "electric",
    icon: Zap,
    href: "/dien",
    descKey: "electricServiceDesc",
    tagKey: "serviceTagElectric",
  },
  {
    key: "sim",
    icon: Smartphone,
    href: "/sim-the",
    descKey: "simServiceDesc",
    tagKey: "serviceTagSim",
  },
  {
    key: "products",
    icon: Laptop,
    href: "/san-pham",
    descKey: "techServiceDesc",
    tagKey: "serviceTagProducts",
  },
  {
    key: "homeWifi",
    icon: Wifi,
    href: "/home-wifi",
    descKey: "wifiServiceDesc",
    tagKey: "serviceTagWifi",
  },
] as const;

export default function HomeContent({
  simProducts,
  catalogProducts,
  posts,
  landing,
}: HomeContentProps) {
  const t = useTranslations("Home");
  const nav = useTranslations("Nav");
  const common = useTranslations("Common");
  const locale = useLocale();

  const getSimName = (p: SimProduct) => p.translations[0]?.name ?? p.slug;
  const getSimSubtitle = (p: SimProduct) => p.translations[0]?.subtitle ?? "";
  const getSimThumb = (p: SimProduct) =>
    p.media.find((m) => m.type === "IMAGE")?.url;

  const formatPrice = (n: number) =>
    new Intl.NumberFormat("ja-JP", {
      style: "currency",
      currency: "JPY",
    }).format(n);

  const formatCount = (n: number) =>
    new Intl.NumberFormat(NUMBER_LOCALE_MAP[locale] ?? "en-US").format(n);

  const getSimPricing = (p: SimProduct) => {
    const monthly = p.billingRate != null;
    const price = monthly
      ? p.promoBillingRate ?? p.billingRate
      : p.promoSellingPrice ?? p.sellingPrice;
    const original = monthly
      ? p.promoBillingRate != null
        ? p.billingRate
        : null
      : p.promoSellingPrice != null
        ? p.sellingPrice
        : null;
    const discount =
      price != null && original != null && original > 0
        ? Math.round((1 - price / original) * 100)
        : 0;
    return { monthly, price, original, discount };
  };

  const getPostTitle = (p: Post) => p.translations[0]?.title ?? p.slug;
  const getPostExcerpt = (p: Post) => p.translations[0]?.excerpt ?? "";
  const getPostImg = (p: Post) => p.translations[0]?.featuredImg;
  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "";
    return new Date(dateStr).toLocaleDateString(locale, {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const heroTitle = landing?.hero?.translation?.title || t("heroTitle");
  const heroSubtitle =
    landing?.hero?.translation?.subtitle || t("heroSubtitle");
  const heroCta = landing?.hero?.translation?.buttonText || t("cta");
  const heroUrl =
    landing?.hero?.translation?.buttonUrl || `/${locale}/lien-he`;

  const heroStats = [
    { value: "15,000+", label: t("statsCustomers") },
    { value: "100+", label: t("statsProducts") },
    { value: "24/7", label: t("trustSupport") },
  ];

  const aboutStats = [
    { value: "15K+", label: t("statsCustomers") },
    { value: "8", label: t("statsYears") },
    { value: "24/7", label: t("trustSupport") },
  ];

  return (
    <div className="flex flex-col gap-14 md:gap-20">
      {/* ====== 1. HERO ====== */}
      <section className="grid items-center gap-10 pt-2 md:pt-6 lg:grid-cols-[1.05fr_.95fr] lg:gap-16">
        <div>
          <div className="hero-animate font-mono text-xs font-medium uppercase tracking-[.18em] text-accent">
            {t("heroEyebrow")}
          </div>
          <h1
            className="hero-animate mt-5 text-[36px] font-semibold leading-[1.08] tracking-[-0.03em] text-ink [text-wrap:balance] sm:text-[44px] lg:text-[56px] lg:leading-[1.04]"
            style={{ animationDelay: "0.1s" }}
          >
            {heroTitle}
          </h1>
          <p
            className="hero-animate mt-5 max-w-[520px] text-base leading-[1.6] text-ink-2 sm:text-lg"
            style={{ animationDelay: "0.2s" }}
          >
            {heroSubtitle}
          </p>
          <div
            className="hero-animate mt-8 flex flex-wrap gap-3"
            style={{ animationDelay: "0.3s" }}
          >
            <Link
              href={heroUrl}
              className="inline-flex items-center gap-2 rounded-[14px] bg-accent px-6 py-3.5 text-[15px] font-semibold text-white transition-all duration-200 hover:-translate-y-[1px] hover:bg-accent-dark sm:px-7 sm:py-4 sm:text-base"
            >
              {heroCta}
              <ArrowRight className="h-[18px] w-[18px]" strokeWidth={2} />
            </Link>
            <Link
              href="#services"
              className="inline-flex items-center rounded-[14px] border border-[#E2E5EA] bg-white px-6 py-3.5 text-[15px] font-semibold text-ink transition-colors hover:border-ink sm:px-[26px] sm:py-4 sm:text-base"
            >
              {t("heroSecondaryCta")}
            </Link>
          </div>
          <div
            className="hero-animate mt-10 flex items-center gap-6 sm:gap-[34px]"
            style={{ animationDelay: "0.4s" }}
          >
            {heroStats.map((s, i) => (
              <div key={i} className="flex items-center gap-6 sm:gap-[34px]">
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

        {/* hero visual */}
        <div
          className="hero-animate relative h-[340px] sm:h-[440px]"
          style={{ animationDelay: "0.25s" }}
        >
          <div className="absolute inset-0 rounded-[28px] border border-[#ECEEF2] bg-[linear-gradient(150deg,#E3EAFC_0%,#F4F6FA_100%)]" />
          {/* floating SIM card */}
          <div className="absolute left-4 top-7 w-[200px] overflow-hidden rounded-card border border-[#ECEEF2] bg-white shadow-[0_24px_50px_-24px_rgba(16,24,40,.28)] sm:left-[52px] sm:top-[42px] sm:w-[230px]">
            <div
              className={`flex aspect-[5/3] items-center justify-center ${STRIPES}`}
            >
              <Smartphone
                className="h-11 w-11 text-[#C2CAD6]"
                strokeWidth={1.3}
              />
            </div>
            <div className="px-4 py-[15px]">
              <div className="font-mono text-[9.5px] uppercase tracking-[.06em] text-accent">
                SkyMobile · SIM
              </div>
              <div className="mt-1.5 text-sm font-semibold text-ink">
                {t("heroCardPlan")}
              </div>
              <div className="mt-2 flex items-baseline gap-1.5">
                <span className="text-[19px] font-semibold tracking-[-0.02em] text-ink">
                  ¥1,980
                </span>
                <span className="text-[11px] text-[#A6AEBB]">
                  {t("perMonth")}
                </span>
              </div>
            </div>
          </div>
          {/* floating electricity card */}
          <div className="absolute bottom-7 right-4 w-[210px] overflow-hidden rounded-card bg-[#0B0F1A] p-5 shadow-[0_24px_50px_-24px_rgba(16,24,40,.4)] sm:bottom-[46px] sm:right-[46px] sm:w-[248px]">
            <div
              aria-hidden="true"
              className="absolute -right-[26px] -top-[30px] h-[120px] w-[120px] rounded-full bg-[radial-gradient(circle,#6689ED_0%,transparent_70%)] opacity-50"
            />
            <div className="relative">
              <div className="inline-flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[.08em] text-[#87A3F1]">
                <Zap className="h-3 w-3" strokeWidth={1.9} />
                {t("heroCardElec")}
              </div>
              <div className="mt-3 text-[11px] text-[#9AA3B2]">
                {t("heroCardSaveYear")}
              </div>
              <div className="mt-1 text-[27px] font-semibold tracking-[-0.02em] text-white">
                ¥33,600
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-[3px] bg-white/10">
                <div className="h-full w-[70%] rounded-[3px] bg-accent" />
              </div>
              <div className="mt-2 font-mono text-[9.5px] text-ink-3">
                −30% {t("perMonth")}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ====== 2. SERVICES ====== */}
      <FadeInSection>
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
            {SERVICES.map((svc) => {
              const Icon = svc.icon;
              return (
                <Link
                  key={svc.key}
                  href={`/${locale}${svc.href}`}
                  className={`flex flex-col rounded-card border border-[#ECEEF2] bg-page p-6 sm:p-7 ${CARD_HOVER}`}
                >
                  <div className="flex h-[50px] w-[50px] items-center justify-center rounded-[14px] bg-accent/[0.08] text-accent">
                    <Icon className="h-6 w-6" strokeWidth={1.7} />
                  </div>
                  <h3 className="mt-5 text-[17px] font-semibold text-ink sm:text-[19px]">
                    {nav(svc.key)}
                  </h3>
                  <p className="mt-2 flex-1 text-sm leading-[1.55] text-[#697186]">
                    {t(svc.descKey)}
                  </p>
                  <span className="mt-4 self-start rounded-[7px] bg-accent/[0.09] px-[9px] py-1 font-mono text-[11px] text-accent">
                    {t(svc.tagKey)}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      </FadeInSection>

      {/* ====== 3. FEATURED SIM PRODUCTS ====== */}
      <FadeInSection>
        <section>
          <SectionHeader
            eyebrow={t("featuredSim")}
            title={t("simSectionTitle")}
            action={
              <ViewAllLink
                href={`/${locale}/sim-the`}
                label={t("viewAllSim")}
              />
            }
          />
          {simProducts.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-[22px]">
              {simProducts.map((p) => {
                const pricing = getSimPricing(p);
                const thumb = getSimThumb(p);
                const subtitle = getSimSubtitle(p);
                const onSale = pricing.original != null;
                return (
                  <Link
                    key={p.id}
                    href={`/${locale}/sim-the/${p.slug}`}
                    title={subtitle || undefined}
                    className={`group flex flex-col overflow-hidden rounded-card border border-[#ECEEF2] bg-white ${CARD_HOVER}`}
                  >
                    <div
                      className={`relative aspect-[4/3] overflow-hidden ${STRIPES}`}
                    >
                      {thumb ? (
                        <Image
                          src={thumb}
                          alt={getSimName(p)}
                          fill
                          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                          className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center">
                          <Smartphone
                            className="h-11 w-11 text-[#C2CAD6]"
                            strokeWidth={1.3}
                          />
                        </div>
                      )}
                      <span
                        className={`absolute left-3 top-3 rounded-md px-2 py-[3px] font-mono text-[10px] font-semibold tracking-[.04em] text-white ${
                          onSale ? "bg-accent" : "bg-[#0B0F1A]"
                        }`}
                      >
                        {onSale ? common("sale") : common("bestSeller")}
                      </span>
                      {(p.dataCapacity || p.group) && (
                        <span className="absolute bottom-3 right-3 rounded-md bg-white/[.88] px-2 py-[3px] font-mono text-[10px] font-medium text-ink-2">
                          {p.dataCapacity || p.group}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-[18px]">
                      <span className="font-mono text-[10px] uppercase tracking-[.05em] text-accent">
                        {p.provider} · {p.validityDays}d
                      </span>
                      <h3 className="mt-2 text-[15.5px] font-semibold leading-[1.3] text-ink">
                        {getSimName(p)}
                      </h3>
                      {p.soldCount != null && p.soldCount > 0 && (
                        <div className="mt-[7px] font-mono text-[10.5px] text-[#9AA3B2]">
                          {SOLD_LABELS[locale] ?? SOLD_LABELS.en}:{" "}
                          {formatCount(p.soldCount)}
                        </div>
                      )}
                      {pricing.price != null && (
                        <div className="mt-auto flex flex-wrap items-baseline gap-1.5 pt-[13px]">
                          <span className="text-xl font-semibold tracking-[-0.02em] text-ink">
                            {formatPrice(pricing.price)}
                          </span>
                          {pricing.monthly && (
                            <span className="text-xs text-[#A6AEBB]">
                              {t("perMonth")}
                            </span>
                          )}
                          {pricing.original != null && (
                            <span className="text-xs text-[#A6AEBB] line-through">
                              {formatPrice(pricing.original)}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-ink-3">{t("noProducts")}</p>
          )}
        </section>
      </FadeInSection>

      {/* ====== 4. FEATURED TECH PRODUCTS ====== */}
      <FadeInSection>
        <section>
          <SectionHeader
            eyebrow={t("techEyebrow")}
            title={t("featuredProducts")}
            action={
              <ViewAllLink
                href={`/${locale}/san-pham`}
                label={t("viewAllProducts")}
              />
            }
          />
          {catalogProducts.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4 lg:gap-[22px]">
              {catalogProducts.map((p) => (
                <div key={p.id}>
                  <CatalogProductCard
                    id={p.id}
                    slug={p.slug}
                    name={p.name}
                    brand={p.brand}
                    condition={p.condition}
                    originalPrice={p.originalPrice}
                    salePrice={p.salePrice}
                    discount={p.discount}
                    rating={p.rating}
                    ratingCount={p.ratingCount}
                    imageUrl={p.imageUrl}
                    categorySlug={p.category.slug}
                    locale={locale}
                  />
                </div>
              ))}
            </div>
          ) : null}
        </section>
      </FadeInSection>

      {/* ====== 5. NEWS ====== */}
      <FadeInSection>
        <section>
          <SectionHeader
            eyebrow={nav("news")}
            title={t("newsTitle")}
            action={
              <ViewAllLink
                href={`/${locale}/tin-tuc`}
                label={t("viewAllNews")}
              />
            }
          />
          {posts.length > 0 ? (
            <div className="grid gap-8 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
              {posts.map((post) => {
                const img = getPostImg(post);
                const excerpt = getPostExcerpt(post);
                const meta = [post.category, formatDate(post.publishedAt)]
                  .filter(Boolean)
                  .join(" · ");
                return (
                  <Link
                    key={post.id}
                    href={`/${locale}/tin-tuc/${post.slug}`}
                    className="group block"
                  >
                    <div
                      className={`relative aspect-[16/10] overflow-hidden rounded-[18px] ${STRIPES}`}
                    >
                      {img ? (
                        <Image
                          src={img}
                          alt={getPostTitle(post)}
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                          className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                        />
                      ) : (
                        <span className="absolute inset-0 flex items-center justify-center font-mono text-[10px] uppercase tracking-[.12em] text-[#AAB2C0]">
                          image
                        </span>
                      )}
                    </div>
                    {meta && (
                      <div className="mt-4 font-mono text-[10.5px] uppercase tracking-[.06em] text-accent">
                        {meta}
                      </div>
                    )}
                    <h3 className="mt-2 line-clamp-2 text-[17px] font-semibold leading-[1.32] tracking-[-0.01em] text-ink transition-colors group-hover:text-accent sm:text-lg">
                      {getPostTitle(post)}
                    </h3>
                    {excerpt && (
                      <p className="mt-2 line-clamp-2 text-[13.5px] leading-[1.55] text-[#697186]">
                        {excerpt}
                      </p>
                    )}
                  </Link>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-ink-3">{t("noNews")}</p>
          )}
        </section>
      </FadeInSection>

      {/* ====== 6. ABOUT + CTA (dark panel) ====== */}
      <FadeInSection>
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
              {aboutStats.map((s, i) => (
                <div
                  key={i}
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
      </FadeInSection>
    </div>
  );
}
