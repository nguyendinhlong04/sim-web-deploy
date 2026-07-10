import { prisma } from "@/lib/prisma";
import { getTranslations, setRequestLocale } from "next-intl/server";
import Link from "next/link";
import Image from "next/image";
import { ChevronRight, Smartphone } from "lucide-react";
import CatalogProductCard from "@/components/products/CatalogProductCard";
import StructuredData from "@/components/seo/StructuredData";
import { absoluteUrl, localizedAlternates } from "@/lib/seo";

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: { locale: string };
}) {
  const t = await getTranslations({
    locale: params.locale,
    namespace: "Products",
  });
  return {
    title: t("title"),
    description: t("catalogSubtitle"),
    alternates: localizedAlternates(params.locale, "/san-pham"),
    openGraph: {
      title: t("title"),
      description: t("catalogSubtitle"),
      type: "website",
    },
  };
}

function mapProduct(
  p: {
    id: string;
    slug: string;
    name: string;
    brand: string | null;
    condition: string | null;
    originalPrice: number;
    salePrice: number | null;
    rating: number;
    ratingCount: number;
    translations: { name: string }[];
    media: { url: string }[];
    category: {
      slug: string;
      name: string;
      translations: { name: string }[];
    };
    _count: { variants: number };
  },
  locale: string
) {
  const t = p.translations.find((tr) => "locale" in tr) ?? p.translations[0];
  const catT = p.category.translations[0];
  const discount =
    p.salePrice && p.salePrice < p.originalPrice
      ? Math.round(
          ((p.originalPrice - p.salePrice) / p.originalPrice) * 100
        )
      : null;
  return {
    id: p.id,
    slug: p.slug,
    name: t?.name || p.name,
    brand: p.brand,
    condition: p.condition,
    originalPrice: p.originalPrice,
    salePrice: p.salePrice,
    discount,
    rating: p.rating,
    ratingCount: p.ratingCount,
    imageUrl: p.media[0]?.url || null,
    category: {
      slug: p.category.slug,
      name: catT?.name || p.category.name,
    },
    variantCount: p._count.variants,
  };
}

export default async function ProductCatalogPage({
  params,
}: {
  params: { locale: string };
}) {
  const locale = params.locale;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "Products" });

  const productInclude = {
    category: { include: { translations: { where: { locale } } } },
    translations: { where: { locale } },
    media: { orderBy: { sortOrder: "asc" as const }, take: 1 },
    _count: { select: { variants: true } },
  };

  const [categories, featuredRaw, allProductsRaw] = await Promise.all([
    prisma.productCategory.findMany({
      where: { status: "PUBLISHED" },
      include: {
        translations: { where: { locale } },
        _count: { select: { products: { where: { status: "PUBLISHED" } } } },
        children: {
          where: { status: "PUBLISHED" },
          include: { translations: { where: { locale } } },
          orderBy: { sortOrder: "asc" },
        },
      },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    }),

    prisma.product.findMany({
      where: { status: "PUBLISHED" },
      include: productInclude,
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      take: 8,
    }),

    prisma.product.findMany({
      where: { status: "PUBLISHED" },
      include: productInclude,
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    }),
  ]);

  const cats = categories.map((cat) => {
    const ct = cat.translations.find((tr) => tr.locale === locale);
    return {
      id: cat.id,
      slug: cat.slug,
      name: ct?.name || cat.name,
      description: ct?.description || null,
      imageUrl: cat.imageUrl,
      productCount: cat._count.products,
    };
  });

  const featured = featuredRaw.map((p) => mapProduct(p as Parameters<typeof mapProduct>[0], locale));

  const groupedProducts: Record<string, ReturnType<typeof mapProduct>[]> = {};
  for (const p of allProductsRaw) {
    const catSlug = p.category.slug;
    if (!groupedProducts[catSlug]) groupedProducts[catSlug] = [];
    if (groupedProducts[catSlug].length < 4) {
      groupedProducts[catSlug].push(mapProduct(p as Parameters<typeof mapProduct>[0], locale));
    }
  }

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: t("home"),
        item: absoluteUrl(`/${locale}`),
      },
      {
        "@type": "ListItem",
        position: 2,
        name: t("title"),
        item: absoluteUrl(`/${locale}/san-pham`),
      },
    ],
  };

  const collectionLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: t("title"),
    description: t("catalogSubtitle"),
    url: absoluteUrl(`/${locale}/san-pham`),
    mainEntity: {
      "@type": "ItemList",
      itemListElement: cats.map((cat, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: cat.name,
        url: absoluteUrl(`/${locale}/san-pham/${cat.slug}`),
      })),
    },
  };

  return (
    <div className="space-y-12">
      <StructuredData data={breadcrumbLd} />
      <StructuredData data={collectionLd} />

      <header>
        <nav className="flex items-center gap-2 font-mono text-[11.5px] text-[#A6AEBB]">
          <Link href={`/${locale}`} className="transition hover:text-ink-2">
            {t("home")}
          </Link>
          <span>/</span>
          <span className="text-ink-2">{t("title")}</span>
        </nav>

        <div className="mt-5">
          <div className="font-mono text-xs uppercase tracking-[.16em] text-accent">
            {t("catalogEyebrow")}
          </div>
          <h1 className="mt-3 text-3xl font-semibold tracking-[-.03em] text-ink md:text-[40px] md:leading-[1.15]">
            {t("catalogTitle")}
          </h1>
          <p className="mt-3 max-w-[620px] text-base leading-[1.6] text-ink-2">
            {t("catalogSubtitle")}
          </p>
        </div>

        {cats.length > 0 && (
          <div className="mt-[30px] flex flex-wrap gap-3.5">
            {cats.map((cat) => (
              <Link
                key={cat.id}
                href={`/${locale}/san-pham/${cat.slug}`}
                className="flex min-w-[200px] flex-1 items-center gap-[13px] rounded-2xl border border-[#ECEEF2] bg-white px-[18px] py-4 transition-all duration-200 hover:-translate-y-[2px] hover:border-accent/40 hover:shadow-[0_14px_28px_-20px_rgba(16,24,40,.3)]"
              >
                {cat.imageUrl ? (
                  <Image
                    src={cat.imageUrl}
                    alt={cat.name}
                    width={42}
                    height={42}
                    className="h-[42px] w-[42px] flex-shrink-0 rounded-xl object-cover"
                  />
                ) : (
                  <div className="flex h-[42px] w-[42px] flex-shrink-0 items-center justify-center rounded-xl bg-accent/[.08] text-accent">
                    <Smartphone className="h-[21px] w-[21px]" strokeWidth={1.6} />
                  </div>
                )}
                <div>
                  <div className="text-sm font-semibold leading-[1.25] text-ink">
                    {cat.name}
                  </div>
                  <div className="mt-[3px] font-mono text-[10px] text-[#9AA3B2]">
                    {cat.productCount}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </header>

      {featured.length > 0 && (
        <section>
          <div className="border-b border-line-soft pb-5">
            <h2 className="text-2xl font-semibold tracking-[-.025em] text-ink">
              {t("featuredProducts")}
            </h2>
          </div>
          <div className="mt-[26px] grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 lg:gap-[22px]">
            {featured.map((p) => (
              <CatalogProductCard
                key={p.id}
                {...p}
                categorySlug={p.category.slug}
                locale={locale}
              />
            ))}
          </div>
        </section>
      )}

      {cats.map((cat) => {
        const items = groupedProducts[cat.slug];
        if (!items || items.length === 0) return null;
        return (
          <section key={cat.id}>
            <div className="flex items-center justify-between border-b border-line-soft pb-5">
              <h2 className="text-2xl font-semibold tracking-[-.025em] text-ink">
                {cat.name}
              </h2>
              <Link
                href={`/${locale}/san-pham/${cat.slug}`}
                className="inline-flex items-center gap-1 text-sm font-semibold text-accent transition hover:text-accent-dark"
              >
                {t("viewAll")}
                <ChevronRight className="h-4 w-4" strokeWidth={2} />
              </Link>
            </div>
            <div className="mt-[26px] grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 lg:gap-[22px]">
              {items.map((p) => (
                <CatalogProductCard
                  key={p.id}
                  {...p}
                  categorySlug={p.category.slug}
                  locale={locale}
                />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
