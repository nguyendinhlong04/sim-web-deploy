import { prisma } from "@/lib/prisma";
import { getTranslations, setRequestLocale } from "next-intl/server";
import ProductDetailContent from "./ProductDetailContent";
import StructuredData from "@/components/seo/StructuredData";
import { absoluteUrl, localizedAlternates } from "@/lib/seo";

export const revalidate = 300;

// Empty list + dynamicParams (default true) = on-demand ISR: each product is
// generated on first request, then served from cache for `revalidate` seconds.
export function generateStaticParams() {
  return [];
}

/** Strip HTML tags and collapse whitespace for use in meta descriptions. */
function plainText(input: string | null | undefined): string | undefined {
  if (!input) return undefined;
  const text = input.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  return text ? text.slice(0, 200) : undefined;
}

export async function generateMetadata({
  params,
}: {
  params: { locale: string; categorySlug: string; productSlug: string };
}) {
  const { locale, categorySlug, productSlug } = params;
  const raw = await prisma.product.findUnique({
    where: { slug: productSlug },
    include: {
      translations: { where: { locale } },
      media: { orderBy: { sortOrder: "asc" }, take: 1 },
    },
  });

  if (!raw || raw.status !== "PUBLISHED") return { title: productSlug };

  const name = raw.translations[0]?.name || raw.name;
  const description = plainText(raw.translations[0]?.description ?? raw.description);
  const image = raw.media[0]?.url;

  return {
    title: name,
    description,
    alternates: localizedAlternates(
      locale,
      `/san-pham/${categorySlug}/${productSlug}`
    ),
    openGraph: {
      title: name,
      description,
      type: "website",
      ...(image ? { images: [image] } : {}),
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: { locale: string; categorySlug: string; productSlug: string };
}) {
  const { locale, categorySlug, productSlug } = params;
  setRequestLocale(locale);

  const raw = await prisma.product.findUnique({
    where: { slug: productSlug },
    include: {
      category: { include: { translations: true } },
      translations: true,
      media: { orderBy: { sortOrder: "asc" } },
      specs: { orderBy: { sortOrder: "asc" } },
      variants: { orderBy: { sortOrder: "asc" } },
    },
  });

  if (!raw || raw.status !== "PUBLISHED") {
    return <ProductDetailContent product={null} categorySlug={categorySlug} />;
  }

  const t = raw.translations.find((tr) => tr.locale === locale);
  const catT = raw.category.translations.find((tr) => tr.locale === locale);
  const discount =
    raw.salePrice && raw.salePrice < raw.originalPrice
      ? Math.round(((raw.originalPrice - raw.salePrice) / raw.originalPrice) * 100)
      : null;

  const related = await prisma.product.findMany({
    where: {
      status: "PUBLISHED",
      categoryId: raw.categoryId,
      id: { not: raw.id },
    },
    include: {
      translations: true,
      media: { orderBy: { sortOrder: "asc" }, take: 1 },
    },
    take: 8,
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });

  const product = {
    id: raw.id,
    slug: raw.slug,
    sku: raw.sku,
    name: t?.name || raw.name,
    brand: raw.brand,
    condition: raw.condition,
    description: t?.description || raw.description,
    highlights: (t?.highlights || raw.highlights) as string[],
    originalPrice: raw.originalPrice,
    salePrice: raw.salePrice,
    discount,
    rating: raw.rating,
    ratingCount: raw.ratingCount,
    category: {
      slug: raw.category.slug,
      name: catT?.name || raw.category.name,
    },
    media: raw.media.map((m) => ({ url: m.url, type: m.type, alt: m.alt })),
    specs: (() => {
      const tSpecs = t?.specs as { key: string; value: string }[] | null;
      if (tSpecs && Array.isArray(tSpecs) && tSpecs.length > 0) return tSpecs;
      return raw.specs.map((s) => ({ key: s.key, value: s.value }));
    })(),
    variants: raw.variants.map((v) => ({
      id: v.id,
      name: v.name,
      color: v.color,
      originalPrice: v.originalPrice,
      salePrice: v.salePrice,
      stock: v.stock,
    })),
    related: related.map((r) => {
      const rt = r.translations.find((tr) => tr.locale === locale);
      const rDiscount =
        r.salePrice && r.salePrice < r.originalPrice
          ? Math.round(((r.originalPrice - r.salePrice) / r.originalPrice) * 100)
          : null;
      return {
        id: r.id,
        slug: r.slug,
        name: rt?.name || r.name,
        brand: r.brand,
        condition: r.condition,
        originalPrice: r.originalPrice,
        salePrice: r.salePrice,
        discount: rDiscount,
        rating: r.rating,
        ratingCount: r.ratingCount,
        imageUrl: r.media[0]?.url || null,
      };
    }),
  };

  const tp = await getTranslations({ locale, namespace: "Products" });
  const productUrl = absoluteUrl(
    `/${locale}/san-pham/${categorySlug}/${product.slug}`
  );
  const desc = plainText(product.description);
  const price = product.salePrice ?? product.originalPrice;

  const productLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    ...(product.media.length ? { image: product.media.map((m) => m.url) } : {}),
    ...(desc ? { description: desc } : {}),
    ...(product.brand ? { brand: { "@type": "Brand", name: product.brand } } : {}),
    ...(product.sku ? { sku: product.sku } : {}),
    category: product.category.name,
    offers: {
      "@type": "Offer",
      price,
      priceCurrency: "JPY",
      availability: "https://schema.org/InStock",
      url: productUrl,
    },
    ...(product.ratingCount > 0 && product.rating > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: product.rating,
            reviewCount: product.ratingCount,
          },
        }
      : {}),
  };

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: tp("home"),
        item: absoluteUrl(`/${locale}`),
      },
      {
        "@type": "ListItem",
        position: 2,
        name: tp("title"),
        item: absoluteUrl(`/${locale}/san-pham`),
      },
      {
        "@type": "ListItem",
        position: 3,
        name: product.category.name,
        item: absoluteUrl(`/${locale}/san-pham/${categorySlug}`),
      },
      {
        "@type": "ListItem",
        position: 4,
        name: product.name,
        item: productUrl,
      },
    ],
  };

  return (
    <>
      <StructuredData data={productLd} />
      <StructuredData data={breadcrumbLd} />
      <ProductDetailContent product={product} categorySlug={categorySlug} />
    </>
  );
}
