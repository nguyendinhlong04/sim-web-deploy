import { prisma } from "@/lib/prisma";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import Image from "next/image";
import { ChevronRight, Sparkles, LayoutGrid } from "lucide-react";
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
    <div className="space-y-10">
      <StructuredData data={breadcrumbLd} />
      <StructuredData data={collectionLd} />
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-red-500 via-red-600 to-orange-500 px-6 py-10 text-white md:px-10 md:py-14">
        <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full bg-white/10" />
        <div className="absolute -bottom-12 -left-12 h-56 w-56 rounded-full bg-white/5" />
        <div className="relative">
          <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">
            {t("title")}
          </h1>
          <p className="mt-2 max-w-lg text-sm text-white/80 md:text-base">
            {t("catalogSubtitle")}
          </p>
        </div>
      </section>

      <nav className="flex items-center gap-1.5 text-sm text-gray-400">
        <Link href={`/${locale}`} className="transition hover:text-red-500">
          {t("home")}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-medium text-gray-900">{t("title")}</span>
      </nav>

      {cats.length > 0 && (
        <section>
          <div className="mb-3 flex items-center gap-2">
            <LayoutGrid className="h-4 w-4 text-red-500" />
            <h2 className="text-sm font-bold text-gray-900">
              {t("allCategories")}
            </h2>
          </div>
          <div className="flex gap-2.5 overflow-x-auto pb-2 scrollbar-none md:flex-wrap">
            {cats.map((cat) => (
              <Link
                key={cat.id}
                href={`/${locale}/san-pham/${cat.slug}`}
                className="group flex h-[100px] w-[100px] flex-shrink-0 flex-col items-center justify-center rounded-2xl bg-gray-50 pt-1 transition-all duration-200 hover:bg-red-50 hover:shadow-md sm:h-[128px] sm:w-[128px]"
              >
                {cat.imageUrl ? (
                  <Image
                    src={cat.imageUrl}
                    alt={cat.name}
                    width={64}
                    height={64}
                    className="mb-1.5 h-12 w-12 rounded-lg object-cover transition-transform group-hover:scale-110 sm:h-16 sm:w-16"
                  />
                ) : (
                  <div className="mb-1.5 flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br from-red-50 to-orange-50 sm:h-16 sm:w-16">
                    <LayoutGrid className="h-5 w-5 text-red-400 sm:h-6 sm:w-6" />
                  </div>
                )}
                <span className="max-w-[90px] text-center text-[11px] font-medium leading-tight text-gray-700 transition-colors group-hover:text-red-600 sm:max-w-[116px] sm:text-xs">
                  {cat.name}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {featured.length > 0 && (
        <section>
          <div className="mb-5 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-red-500" />
            <h2 className="text-lg font-bold text-gray-900">
              {t("featuredProducts")}
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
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
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">{cat.name}</h2>
              <Link
                href={`/${locale}/san-pham/${cat.slug}`}
                className="flex items-center gap-1 text-sm font-medium text-red-600 transition hover:text-red-700"
              >
                {t("viewAll")}
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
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
