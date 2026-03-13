"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  Star,
  ShoppingCart,
  Check,
  Truck,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Shield,
  RefreshCw,
  Package,
} from "lucide-react";
import { useCartStore } from "@/lib/cart-store";
import { useCartDrawer } from "@/components/cart/CartProvider";
import CatalogProductCard from "@/components/products/CatalogProductCard";

type Variant = {
  id: string;
  name: string;
  color: string | null;
  originalPrice: number;
  salePrice: number | null;
  stock: number;
};

type ProductDetail = {
  id: string;
  slug: string;
  sku: string | null;
  name: string;
  brand: string | null;
  condition: string | null;
  description: string | null;
  highlights: string[];
  originalPrice: number;
  salePrice: number | null;
  discount: number | null;
  rating: number;
  ratingCount: number;
  category: { slug: string; name: string };
  media: { url: string; type: string; alt: string | null }[];
  specs: { key: string; value: string }[];
  variants: Variant[];
  related: {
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
  }[];
};

const CONDITION_KEYS: Record<string, string> = {
  CU_DEP: "conditionCuDep",
  TRAY_XUOC: "conditionTrayXuoc",
  XUOC_CAN: "conditionXuocCan",
  DA_KICH_HOAT: "conditionDaKichHoat",
  DOI_BAO_HANH: "conditionDoiBaoHanh",
};

function formatPrice(n: number) {
  return "￥" + new Intl.NumberFormat("ja-JP").format(n);
}

export default function ProductDetailPage() {
  const locale = useLocale();
  const t = useTranslations("Products");
  const params = useParams();
  const productSlug = params.productSlug as string;
  const categorySlug = params.categorySlug as string;

  const addItem = useCartStore((s) => s.addItem);
  const { setOpen } = useCartDrawer();

  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState<Variant | null>(null);
  const [showAllSpecs, setShowAllSpecs] = useState(false);
  const [showFullDesc, setShowFullDesc] = useState(false);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    fetch(`/api/products/${productSlug}?locale=${locale}`)
      .then((r) => {
        if (!r.ok) throw new Error("Not found");
        return r.json();
      })
      .then((p) => {
        setProduct(p);
        if (p.variants.length > 0) setSelectedVariant(p.variants[0]);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [productSlug, locale]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-4 w-48 animate-pulse rounded bg-gray-100" />
        <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
          <div className="aspect-square animate-pulse rounded-2xl bg-gray-100" />
          <div className="space-y-4">
            <div className="h-8 w-3/4 animate-pulse rounded-lg bg-gray-100" />
            <div className="h-5 w-1/3 animate-pulse rounded bg-gray-100" />
            <div className="h-20 animate-pulse rounded-xl bg-gray-100" />
            <div className="h-12 animate-pulse rounded-xl bg-gray-100" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="flex flex-col items-center py-20 text-center">
        <Package className="mb-4 h-16 w-16 text-gray-200" />
        <p className="text-lg font-medium text-gray-900">
          {t("productNotFound")}
        </p>
        <Link
          href={`/${locale}/san-pham`}
          className="mt-4 rounded-lg bg-red-500 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-red-600"
        >
          {t("backToProducts")}
        </Link>
      </div>
    );
  }

  const activePrice = selectedVariant
    ? selectedVariant.salePrice ?? selectedVariant.originalPrice
    : product.salePrice ?? product.originalPrice;
  const activeOriginal = selectedVariant
    ? selectedVariant.originalPrice
    : product.originalPrice;
  const activeDiscount =
    activePrice < activeOriginal
      ? Math.round(((activeOriginal - activePrice) / activeOriginal) * 100)
      : null;

  function handleAddToCart() {
    if (!product) return;
    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      imageUrl: product.media[0]?.url || "",
      unitPrice: activePrice,
      type: "product",
      brand: product.brand || undefined,
      condition: product.condition || undefined,
      originalPrice: activeOriginal,
      variantId: selectedVariant?.id,
      variantName: selectedVariant?.name,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
    setOpen(true);
  }

  const images = product.media.filter((m) => m.type === "IMAGE");
  const videos = product.media.filter((m) => m.type === "VIDEO");
  const allMedia = [...images, ...videos];
  const specsToShow = showAllSpecs ? product.specs : product.specs.slice(0, 6);

  const descriptionSection = product.description && (
    <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white">
      <div className="border-b border-gray-100 px-5 py-3">
        <h2 className="text-base font-bold text-gray-900">
          {t("description")}
        </h2>
      </div>
      <div className="relative">
        <div
          className={`px-5 py-4 ${!showFullDesc ? "max-h-80 overflow-hidden" : ""}`}
        >
          <div
            className="prose prose-sm max-w-none text-gray-700"
            dangerouslySetInnerHTML={{ __html: product.description }}
          />
        </div>
        {!showFullDesc && (
          <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-white to-transparent" />
        )}
        <button
          onClick={() => setShowFullDesc(!showFullDesc)}
          className="flex w-full items-center justify-center gap-1 border-t border-gray-100 py-3 text-sm font-medium text-red-600 transition hover:bg-red-50"
        >
          {showFullDesc ? (
            <>
              {t("collapse")} <ChevronUp className="h-4 w-4" />
            </>
          ) : (
            <>
              {t("readMore")} <ChevronDown className="h-4 w-4" />
            </>
          )}
        </button>
      </div>
    </section>
  );

  const specsSection = product.specs.length > 0 && (
    <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white">
      <div className="border-b border-gray-100 px-5 py-3">
        <h2 className="text-base font-bold text-gray-900">{t("specs")}</h2>
      </div>
      <table className="w-full text-sm">
        <tbody>
          {specsToShow.map((s, i) => (
            <tr
              key={i}
              className={i % 2 === 0 ? "bg-gray-50/50" : "bg-white"}
            >
              <td className="w-2/5 px-5 py-2.5 font-medium text-gray-500">
                {s.key}
              </td>
              <td className="px-5 py-2.5 text-gray-900">{s.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {product.specs.length > 6 && (
        <button
          onClick={() => setShowAllSpecs(!showAllSpecs)}
          className="flex w-full items-center justify-center gap-1 border-t border-gray-100 py-3 text-sm font-medium text-red-600 transition hover:bg-red-50"
        >
          {showAllSpecs ? (
            <>
              {t("collapse")} <ChevronUp className="h-4 w-4" />
            </>
          ) : (
            <>
              {t("viewAllSpecs")} ({product.specs.length}){" "}
              <ChevronDown className="h-4 w-4" />
            </>
          )}
        </button>
      )}
    </section>
  );

  return (
    <div className="space-y-8">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-sm text-gray-400">
        <Link href={`/${locale}`} className="transition hover:text-red-500">
          {t("home")}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link
          href={`/${locale}/san-pham`}
          className="transition hover:text-red-500"
        >
          {t("title")}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link
          href={`/${locale}/san-pham/${categorySlug}`}
          className="transition hover:text-red-500"
        >
          {product.category.name}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="line-clamp-1 font-medium text-gray-700">
          {product.name}
        </span>
      </nav>

      {/* Main layout */}
      <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
        {/* Left: Gallery + Description (desktop) */}
        <div className="space-y-3">
          <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white">
            {allMedia.length > 0 ? (
              allMedia[selectedImage]?.type === "VIDEO" ? (
                <div className="aspect-square">
                  <iframe
                    src={getEmbedUrl(allMedia[selectedImage].url)}
                    className="h-full w-full"
                    allowFullScreen
                    allow="autoplay; encrypted-media"
                  />
                </div>
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={allMedia[selectedImage]?.url}
                  alt={product.name}
                  className="aspect-square w-full object-contain p-6"
                />
              )
            ) : (
              <div className="flex aspect-square items-center justify-center bg-gray-50">
                <Package className="h-20 w-20 text-gray-200" />
              </div>
            )}
          </div>

          {allMedia.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {allMedia.map((m, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedImage(i)}
                  className={`relative flex-shrink-0 overflow-hidden rounded-lg border-2 transition-all ${
                    i === selectedImage
                      ? "border-red-500 shadow-sm"
                      : "border-transparent hover:border-gray-300"
                  }`}
                >
                  {m.type === "VIDEO" ? (
                    <div className="flex h-16 w-16 items-center justify-center bg-gray-100 text-gray-400">
                      <span className="text-xl">▶</span>
                    </div>
                  ) : (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={m.url}
                      alt=""
                      className="h-16 w-16 object-cover"
                    />
                  )}
                </button>
              ))}
            </div>
          )}

          {/* Description – desktop only (left column) */}
          <div className="hidden lg:block">{descriptionSection}</div>
        </div>

        {/* Right: Product Info */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {product.brand && (
              <span className="text-sm font-medium uppercase tracking-wide text-gray-400">
                {product.brand}
              </span>
            )}
            {product.condition && (
              <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-xs font-semibold text-orange-600">
                {CONDITION_KEYS[product.condition]
                  ? t(CONDITION_KEYS[product.condition])
                  : product.condition}
              </span>
            )}
          </div>

          <h1 className="text-xl font-extrabold leading-tight text-gray-900 lg:text-2xl">
            {product.name}
          </h1>

          {product.rating > 0 && (
            <div className="flex items-center gap-2">
              <div className="flex">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    className={`h-4 w-4 ${
                      s <= Math.round(product.rating)
                        ? "fill-yellow-400 text-yellow-400"
                        : "text-gray-200"
                    }`}
                  />
                ))}
              </div>
              <span className="text-sm text-gray-500">
                {product.rating.toFixed(1)} ({product.ratingCount}{" "}
                {t("reviews")})
              </span>
            </div>
          )}

          {/* Price box */}
          <div className="rounded-xl bg-gradient-to-r from-red-50 to-orange-50 p-4">
            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-extrabold text-red-600">
                {formatPrice(activePrice)}
              </span>
              {activeDiscount && (
                <>
                  <span className="text-base text-gray-400 line-through">
                    {formatPrice(activeOriginal)}
                  </span>
                  <span className="rounded-md bg-red-500 px-2 py-0.5 text-xs font-bold text-white">
                    -{activeDiscount}%
                  </span>
                </>
              )}
            </div>
            {activeDiscount && (
              <p className="mt-1 text-xs text-red-500">
                {t("savingsAmount", {
                  amount: formatPrice(activeOriginal - activePrice),
                })}
              </p>
            )}
          </div>

          {/* Variants */}
          {product.variants.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-semibold text-gray-900">
                {t("color")}
              </h3>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v) => (
                  <button
                    key={v.id}
                    onClick={() => setSelectedVariant(v)}
                    className={`flex items-center gap-2 rounded-xl border-2 px-3 py-2 text-sm transition-all ${
                      selectedVariant?.id === v.id
                        ? "border-red-500 bg-red-50 shadow-sm"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    {v.color && (
                      <span
                        className="inline-block h-5 w-5 rounded-full border border-gray-200 shadow-inner"
                        style={{ backgroundColor: v.color }}
                      />
                    )}
                    <div className="text-left">
                      <span className="block text-sm font-medium text-gray-900">
                        {v.name}
                      </span>
                      <span className="block text-[11px] text-gray-500">
                        {formatPrice(v.salePrice ?? v.originalPrice)}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Highlights */}
          {product.highlights.length > 0 && (
            <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
              <h3 className="mb-2.5 text-sm font-bold text-gray-900">
                {t("highlights")}
              </h3>
              <ul className="grid grid-cols-2 gap-x-4 gap-y-2">
                {product.highlights.map((h, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 text-sm text-gray-700"
                  >
                    <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-green-500" />
                    {h}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Policy badges */}
          <div className="grid grid-cols-3 gap-2">
            <div className="flex flex-col items-center gap-1 rounded-xl bg-green-50 p-3 text-center">
              <Truck className="h-5 w-5 text-green-600" />
              <span className="text-[11px] font-medium text-green-700">
                {t("freeShipping")}
              </span>
            </div>
            <div className="flex flex-col items-center gap-1 rounded-xl bg-blue-50 p-3 text-center">
              <Shield className="h-5 w-5 text-blue-600" />
              <span className="text-[11px] font-medium text-blue-700">
                {t("warranty")}
              </span>
            </div>
            <div className="flex flex-col items-center gap-1 rounded-xl bg-orange-50 p-3 text-center">
              <RefreshCw className="h-5 w-5 text-orange-600" />
              <span className="text-[11px] font-medium text-orange-700">
                {t("returns")}
              </span>
            </div>
          </div>

          {/* CTA Button */}
          <button
            onClick={handleAddToCart}
            className={`flex w-full items-center justify-center gap-2 rounded-xl py-4 text-lg font-bold transition-all duration-200 ${
              added
                ? "bg-green-500 text-white"
                : "bg-red-600 text-white shadow-lg shadow-red-200 hover:bg-red-700 hover:shadow-xl hover:shadow-red-300"
            }`}
          >
            {added ? (
              <>
                <Check className="h-5 w-5" /> {t("addedToCart")}
              </>
            ) : (
              <>
                <ShoppingCart className="h-5 w-5" /> {t("buyNow")}
              </>
            )}
          </button>

          {/* Installment */}
          <div className="rounded-xl bg-blue-50 px-4 py-3 text-center text-sm font-semibold text-blue-700">
            {t("installment")}
          </div>

          {/* Specs – desktop only (right sidebar) */}
          <div className="hidden lg:block">{specsSection}</div>
        </div>
      </div>

      {/* Mobile only: Specs + Description */}
      <div className="space-y-6 lg:hidden">
        {specsSection}
        {descriptionSection}
      </div>

      {/* Related Products */}
      {product.related.length > 0 && (
        <section>
          <h2 className="mb-4 text-lg font-bold text-gray-900">
            {t("relatedProducts")}
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {product.related.map((r) => (
              <CatalogProductCard
                key={r.id}
                {...r}
                categorySlug={categorySlug}
                locale={locale}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function getEmbedUrl(url: string): string {
  const ytMatch = url.match(
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]+)/,
  );
  if (ytMatch) return `https://www.youtube.com/embed/${ytMatch[1]}`;
  return url;
}
