"use client";

import { useEffect, useState, useRef } from "react";
import { useTranslations, useLocale } from "next-intl";
import Link from "next/link";
import { motion, useInView } from "framer-motion";
import {
  Zap,
  Smartphone,
  Laptop,
  Wifi,
  ArrowRight,
  Users,
  Package,
  Headphones,
  ChevronRight,
  Clock,
  Newspaper,
} from "lucide-react";
import SimProductCard from "@/components/products/SimProductCard";
import CatalogProductCard from "@/components/products/CatalogProductCard";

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

function FadeInSection({
  children,
  className = "",
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-60px" });

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 32 }}
      animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 32 }}
      transition={{ duration: 0.55, delay, ease: "easeOut" }}
      className={className}
    >
      {children}
    </motion.div>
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
    <div className="mb-6 flex flex-col gap-1 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && (
          <span className="mb-1 inline-block text-[10px] font-bold uppercase tracking-widest text-blue-600 sm:mb-1.5 sm:text-xs">
            {eyebrow}
          </span>
        )}
        <h2 className="text-xl font-extrabold tracking-tight text-gray-900 sm:text-2xl md:text-3xl">
          {title}
        </h2>
        {description && (
          <p className="mt-1 max-w-xl text-xs text-gray-500 sm:mt-1.5 sm:text-sm md:text-base">
            {description}
          </p>
        )}
      </div>
      {action && <div className="mt-2 sm:mt-0">{action}</div>}
    </div>
  );
}

const SERVICES = [
  { key: "electric", icon: Zap, color: "orange", href: "/dien" },
  { key: "sim", icon: Smartphone, color: "blue", href: "/sim-the" },
  { key: "products", icon: Laptop, color: "red", href: "/san-pham" },
  { key: "homeWifi", icon: Wifi, color: "teal", href: "/home-wifi" },
] as const;

const COLOR_MAP: Record<string, { bg: string; text: string; border: string; iconBg: string }> = {
  orange: {
    bg: "bg-orange-50",
    text: "text-orange-600",
    border: "hover:border-orange-300",
    iconBg: "bg-orange-100",
  },
  blue: {
    bg: "bg-blue-50",
    text: "text-blue-600",
    border: "hover:border-blue-300",
    iconBg: "bg-blue-100",
  },
  red: {
    bg: "bg-red-50",
    text: "text-red-600",
    border: "hover:border-red-300",
    iconBg: "bg-red-100",
  },
  teal: {
    bg: "bg-teal-50",
    text: "text-teal-600",
    border: "hover:border-teal-300",
    iconBg: "bg-teal-100",
  },
};

const SERVICE_DESC_MAP: Record<string, string> = {
  electric: "electricServiceDesc",
  sim: "simServiceDesc",
  products: "techServiceDesc",
  homeWifi: "wifiServiceDesc",
};

export default function HomePage() {
  const t = useTranslations("Home");
  const nav = useTranslations("Nav");
  const common = useTranslations("Common");
  const locale = useLocale();

  const [simProducts, setSimProducts] = useState<SimProduct[]>([]);
  const [catalogProducts, setCatalogProducts] = useState<CatalogProduct[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loadingSim, setLoadingSim] = useState(true);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [landing, setLanding] = useState<LandingData | null>(null);

  useEffect(() => {
    fetch(`/api/sim-products?locale=${locale}&limit=10`)
      .then((r) => r.json())
      .then((data) => setSimProducts(data.items ?? []))
      .catch(() => {})
      .finally(() => setLoadingSim(false));

    fetch(`/api/landing?locale=${locale}`)
      .then((r) => r.json())
      .then((data) => {
        if (data && !data.error) setLanding(data);
      })
      .catch(() => {});

    fetch(`/api/products?locale=${locale}&limit=4&sort=popular&brands=false`)
      .then((r) => r.json())
      .then((data) => setCatalogProducts(data.items ?? []))
      .catch(() => {})
      .finally(() => setLoadingProducts(false));

    fetch(`/api/posts?locale=${locale}&limit=3`)
      .then((r) => r.json())
      .then((data) => setPosts(data.items ?? []))
      .catch(() => {})
      .finally(() => setLoadingPosts(false));
  }, [locale]);

  const getSimName = (p: SimProduct) => p.translations[0]?.name ?? p.slug;
  const getSimSubtitle = (p: SimProduct) => p.translations[0]?.subtitle ?? "";
  const getSimThumb = (p: SimProduct) =>
    p.media.find((m) => m.type === "IMAGE")?.url;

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

  return (
    <div className="flex flex-col gap-12 md:gap-20">
      {/* ====== 1. HERO SECTION ====== */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 px-6 py-12 text-white shadow-xl md:px-12 md:py-16">
        {/* Animated background shapes */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/5 blur-3xl" />
          <div className="absolute -bottom-20 -left-12 h-64 w-64 rounded-full bg-indigo-500/20 blur-3xl" />
          <div className="absolute right-1/4 top-1/3 h-32 w-32 rounded-full bg-blue-400/10 blur-2xl" />
          <div
            className="absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage:
                "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.4'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")",
            }}
          />
        </div>

        <div className="relative z-10 text-center">
          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="mx-auto max-w-3xl text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl md:text-4xl lg:text-5xl"
          >
            {heroTitle}
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="mx-auto mt-4 max-w-2xl text-sm text-blue-100/90 md:text-base"
          >
            {heroSubtitle}
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <Link
              href={heroUrl}
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-blue-700 shadow-lg shadow-blue-900/20 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl md:mt-8 md:px-8 md:py-3.5"
            >
              {heroCta}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </motion.div>

          {/* Trust bar */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.5 }}
            className="mx-auto mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[11px] text-blue-200/80 sm:text-xs md:mt-10 md:gap-x-8 md:text-sm"
          >
            <span className="flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5" />
              500+ {t("trustClients")}
            </span>
            <span className="h-3 w-px bg-blue-400/30 sm:h-4" />
            <span className="flex items-center gap-1.5">
              <Package className="h-3.5 w-3.5" />
              1000+ {t("statsProducts")}
            </span>
            <span className="h-3 w-px bg-blue-400/30 sm:h-4" />
            <span className="flex items-center gap-1.5">
              <Headphones className="h-3.5 w-3.5" />
              {t("trustSupport")}
            </span>
          </motion.div>
        </div>
      </section>

      {/* ====== 2. SERVICES OVERVIEW ====== */}
      <FadeInSection>
        <section>
          <SectionHeader
            title={t("servicesTitle")}
            description={t("servicesDesc")}
          />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SERVICES.map((svc, i) => {
              const colors = COLOR_MAP[svc.color];
              const Icon = svc.icon;
              return (
                <motion.div
                  key={svc.key}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: i * 0.08 }}
                >
                  <Link
                    href={`/${locale}${svc.href}`}
                    className={`group flex flex-col rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-gray-300 sm:p-5`}
                  >
                    <div
                      className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl sm:mb-4 sm:h-11 sm:w-11 ${colors.iconBg} transition-transform duration-300 group-hover:scale-110`}
                    >
                      <Icon className={`h-4.5 w-4.5 sm:h-5 sm:w-5 ${colors.text}`} />
                    </div>
                    <h3 className="text-sm font-bold text-gray-900 sm:text-base">
                      {nav(svc.key)}
                    </h3>
                    <p className="mt-1 flex-1 text-xs leading-relaxed text-gray-500 sm:mt-1.5 sm:text-sm">
                      {t(SERVICE_DESC_MAP[svc.key])}
                    </p>
                    <span
                      className={`mt-4 inline-flex items-center gap-1 text-xs font-semibold ${colors.text}`}
                    >
                      {common("learnMore")}
                      <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </section>
      </FadeInSection>

      {/* ====== 3. FEATURED SIM PRODUCTS ====== */}
      <FadeInSection>
        <section>
          <SectionHeader
            title={t("featuredSim")}
            description={t("featuredSimDesc")}
            action={
              <Link
                href={`/${locale}/sim-the`}
                className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-100 sm:gap-1.5 sm:px-5 sm:py-2 sm:text-sm"
              >
                {t("viewAllSim")}
                <ChevronRight className="h-4 w-4" />
              </Link>
            }
          />

          {loadingSim ? (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
              {[1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className="animate-pulse rounded-2xl border border-gray-200 bg-white shadow-sm"
                >
                  <div className="aspect-[4/3] rounded-t-2xl bg-gray-50" />
                  <div className="space-y-2 p-3">
                    <div className="flex gap-1">
                      <div className="h-4 w-10 rounded bg-gray-100" />
                      <div className="h-4 w-8 rounded bg-gray-100" />
                    </div>
                    <div className="h-4 w-3/4 rounded bg-gray-100" />
                    <div className="h-5 w-16 rounded bg-gray-100" />
                  </div>
                </div>
              ))}
            </div>
          ) : simProducts.length > 0 ? (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
              {simProducts.map((p, i) => (
                <motion.div
                  key={p.id}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.35, delay: i * 0.05 }}
                >
                  <SimProductCard
                    slug={p.slug}
                    locale={locale}
                    name={getSimName(p)}
                    subtitle={getSimSubtitle(p)}
                    imageUrl={getSimThumb(p)}
                    provider={p.provider}
                    group={p.group}
                    dataCapacity={p.dataCapacity}
                    validityDays={p.validityDays}
                    sellingPrice={p.sellingPrice}
                    promoSellingPrice={p.promoSellingPrice}
                    billingRate={p.billingRate}
                    promoBillingRate={p.promoBillingRate}
                    nextBillingDate={p.nextBillingDate}
                    daysLabel={t("days")}
                    promoLabel={t("promo")}
                    ctaLabel={common("learnMore")}
                  />
                </motion.div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-400">{t("noProducts")}</p>
          )}
        </section>
      </FadeInSection>

      {/* ====== 4. FEATURED TECH PRODUCTS ====== */}
      <FadeInSection>
        <section>
          <SectionHeader
            title={t("featuredProducts")}
            description={t("featuredProductsDesc")}
            action={
              <Link
                href={`/${locale}/san-pham`}
                className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-3.5 py-1.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-100 sm:gap-1.5 sm:px-5 sm:py-2 sm:text-sm"
              >
                {t("viewAllProducts")}
                <ChevronRight className="h-4 w-4" />
              </Link>
            }
          />

          {loadingProducts ? (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="animate-pulse rounded-2xl border border-gray-100 bg-white"
                >
                  <div className="aspect-square bg-gray-50" />
                  <div className="space-y-2 p-3">
                    <div className="h-3 w-12 rounded bg-gray-100" />
                    <div className="h-4 w-3/4 rounded bg-gray-100" />
                    <div className="h-5 w-16 rounded bg-gray-100" />
                  </div>
                </div>
              ))}
            </div>
          ) : catalogProducts.length > 0 ? (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {catalogProducts.map((p, i) => (
                <motion.div
                  key={p.id}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.35, delay: i * 0.07 }}
                >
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
                </motion.div>
              ))}
            </div>
          ) : null}
        </section>
      </FadeInSection>

      {/* ====== 5. NEWS / TIN TUC ====== */}
      <FadeInSection>
        <section>
          <SectionHeader
            eyebrow={nav("news")}
            title={t("newsTitle")}
            description={t("newsDesc")}
            action={
              <Link
                href={`/${locale}/tin-tuc`}
                className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-gray-50 px-3.5 py-1.5 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-100 sm:gap-1.5 sm:px-5 sm:py-2 sm:text-sm"
              >
                {t("viewAllNews")}
                <ChevronRight className="h-4 w-4" />
              </Link>
            }
          />

          {loadingPosts ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="animate-pulse overflow-hidden rounded-2xl border border-gray-100 bg-white"
                >
                  <div className="aspect-[16/9] bg-gray-100" />
                  <div className="space-y-2 p-4">
                    <div className="h-3 w-20 rounded bg-gray-100" />
                    <div className="h-5 w-3/4 rounded bg-gray-100" />
                    <div className="h-3 w-full rounded bg-gray-100" />
                  </div>
                </div>
              ))}
            </div>
          ) : posts.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {posts.map((post, i) => (
                <motion.div
                  key={post.id}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: i * 0.1 }}
                >
                  <Link
                    href={`/${locale}/tin-tuc/${post.slug}`}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-gray-300"
                  >
                    <div className="relative aspect-[16/9] overflow-hidden bg-gray-100">
                      {getPostImg(post) ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={getPostImg(post)!}
                          alt={getPostTitle(post)}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center">
                          <Newspaper className="h-10 w-10 text-gray-200" />
                        </div>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-3 sm:p-4">
                      <div className="mb-1.5 flex items-center gap-2 text-[10px] text-gray-400 sm:mb-2 sm:text-xs">
                        {post.category && (
                          <span className="rounded-full bg-blue-50 px-2 py-0.5 font-medium text-blue-600 sm:px-2.5">
                            {post.category}
                          </span>
                        )}
                        {post.publishedAt && (
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatDate(post.publishedAt)}
                          </span>
                        )}
                      </div>
                      <h3 className="line-clamp-2 text-sm font-bold text-gray-900 transition-colors group-hover:text-blue-600 sm:text-base">
                        {getPostTitle(post)}
                      </h3>
                      {getPostExcerpt(post) && (
                        <p className="mt-1 line-clamp-2 flex-1 text-xs text-gray-500 sm:mt-1.5 sm:text-sm">
                          {getPostExcerpt(post)}
                        </p>
                      )}
                      <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 sm:mt-3">
                        {t("readMore")}
                        <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          ) : (
            !loadingPosts && (
              <p className="text-sm text-gray-400">{t("noNews")}</p>
            )
          )}
        </section>
      </FadeInSection>

      {/* ====== 6. ABOUT + STATS ====== */}
      <FadeInSection>
        <section className="overflow-hidden rounded-3xl border border-gray-200 bg-gradient-to-br from-white via-gray-50/50 to-blue-50/30">
          <div className="grid gap-6 p-5 sm:p-8 md:grid-cols-2 md:gap-8 md:p-10">
            {/* Stats side */}
            <div className="flex flex-col justify-center">
              <div className="grid grid-cols-3 gap-3 sm:gap-4">
                {[
                  {
                    icon: Package,
                    value: "1000+",
                    label: t("statsProducts"),
                    color: "text-blue-600 bg-blue-50",
                  },
                  {
                    icon: Users,
                    value: "500+",
                    label: t("statsCustomers"),
                    color: "text-purple-600 bg-purple-50",
                  },
                  {
                    icon: Headphones,
                    value: "24/7",
                    label: t("statsSupport"),
                    color: "text-teal-600 bg-teal-50",
                  },
                ].map((stat, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, scale: 0.9 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.4, delay: i * 0.1 }}
                    className="flex flex-col items-center rounded-2xl border border-gray-100 bg-white p-3 text-center shadow-sm sm:p-4"
                  >
                    <div
                      className={`mb-1.5 flex h-9 w-9 items-center justify-center rounded-xl sm:mb-2 sm:h-10 sm:w-10 ${stat.color}`}
                    >
                      <stat.icon className="h-4 w-4 sm:h-5 sm:w-5" />
                    </div>
                    <span className="text-lg font-extrabold text-gray-900 sm:text-xl md:text-2xl">
                      {stat.value}
                    </span>
                    <span className="mt-0.5 text-[10px] text-gray-500 sm:text-xs">
                      {stat.label}
                    </span>
                  </motion.div>
                ))}
              </div>
            </div>

            {/* About text side */}
            <div className="flex flex-col justify-center">
              <h2 className="text-xl font-extrabold text-gray-900 sm:text-2xl">
                {t("aboutTitle")}
              </h2>
              <p className="mt-2 max-w-lg text-sm leading-relaxed text-gray-600 sm:mt-3 sm:text-base">
                {t("aboutDesc")}
              </p>
              <Link
                href={`/${locale}/gioi-thieu`}
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 transition-colors hover:text-blue-800 sm:mt-5"
              >
                {common("learnMore")}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      </FadeInSection>

      {/* ====== 7. CTA BANNER ====== */}
      <FadeInSection>
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 px-6 py-10 text-center text-white shadow-xl sm:px-8 sm:py-12 md:px-16 md:py-14">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-3xl sm:h-56 sm:w-56" />
            <div className="absolute -bottom-12 -left-12 h-36 w-36 rounded-full bg-purple-400/20 blur-3xl sm:h-48 sm:w-48" />
          </div>
          <div className="relative z-10">
            <h2 className="text-xl font-extrabold sm:text-2xl md:text-3xl">
              {t("ctaTitle")}
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-blue-100/90 sm:mt-3 md:text-base">
              {t("ctaDesc")}
            </p>
            <Link
              href={`/${locale}/lien-he`}
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-blue-700 shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl sm:mt-8 sm:px-8 sm:py-3.5"
            >
              {t("ctaButton")}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </FadeInSection>
    </div>
  );
}
