"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import Image from "next/image";
import {
  Check,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Package,
  Smartphone,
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

export type ProductDetail = {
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

function getEmbedUrl(url: string): string {
  const ytMatch = url.match(
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]+)/,
  );
  if (ytMatch) return `https://www.youtube.com/embed/${ytMatch[1]}`;
  return url;
}

export default function ProductDetailContent({
  product,
  categorySlug,
}: {
  product: ProductDetail | null;
  categorySlug: string;
}) {
  const locale = useLocale();
  const t = useTranslations("Products");
  const addItem = useCartStore((s) => s.addItem);
  const { setOpen } = useCartDrawer();

  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState<Variant | null>(
    product?.variants?.[0] ?? null,
  );
  const [showAllSpecs, setShowAllSpecs] = useState(false);
  const [showFullDesc, setShowFullDesc] = useState(false);
  const [added, setAdded] = useState(false);

  if (!product) {
    return (
      <div className="flex flex-col items-center py-20 text-center">
        <Package className="mb-4 h-16 w-16 text-[#C2CAD6]" strokeWidth={1.2} />
        <p className="text-lg font-semibold text-ink">
          {t("productNotFound")}
        </p>
        <Link
          href={`/${locale}/san-pham`}
          className="mt-5 rounded-[12px] bg-accent px-[22px] py-3 text-sm font-semibold text-white transition hover:bg-accent-dark"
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
    <section className="overflow-hidden rounded-[18px] border border-[#ECEEF2] bg-white">
      <div className="border-b border-line-soft px-5 py-4">
        <h2 className="text-lg font-semibold tracking-[-.02em] text-ink">{t("description")}</h2>
      </div>
      <div className="relative">
        <div className={`px-5 py-4 ${!showFullDesc ? "max-h-80 overflow-hidden" : ""}`}>
          <div className="prose prose-sm max-w-none text-ink-2" dangerouslySetInnerHTML={{ __html: product.description }} />
        </div>
        {!showFullDesc && (
          <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-white to-transparent" />
        )}
        <button onClick={() => setShowFullDesc(!showFullDesc)} className="flex w-full items-center justify-center gap-1 border-t border-line-soft py-3 text-sm font-semibold text-accent transition hover:bg-accent/5">
          {showFullDesc ? (<>{t("collapse")} <ChevronUp className="h-4 w-4" strokeWidth={2} /></>) : (<>{t("readMore")} <ChevronDown className="h-4 w-4" strokeWidth={2} /></>)}
        </button>
      </div>
    </section>
  );

  return (
    <div>
      <nav className="flex flex-wrap items-center gap-2 font-mono text-[11.5px] text-[#A6AEBB]">
        <Link href={`/${locale}`} className="transition hover:text-ink-2">{t("home")}</Link>
        <span>/</span>
        <Link href={`/${locale}/san-pham`} className="transition hover:text-ink-2">{t("title")}</Link>
        <span>/</span>
        <Link href={`/${locale}/san-pham/${categorySlug}`} className="transition hover:text-ink-2">{product.category.name}</Link>
        <span>/</span>
        <span className="line-clamp-1 text-ink-2">{product.name}</span>
      </nav>

      {/* Gallery + buy box */}
      <div className="mt-7 grid gap-10 lg:grid-cols-[1.15fr_.85fr] lg:items-start lg:gap-12">
        <div>
          <div className="relative aspect-square overflow-hidden rounded-[24px] bg-[repeating-linear-gradient(135deg,#F1F4F8_0_13px,#F7F9FC_13px_26px)]">
            {allMedia.length > 0 ? (
              allMedia[selectedImage]?.type === "VIDEO" ? (
                <iframe src={getEmbedUrl(allMedia[selectedImage].url)} className="absolute inset-0 h-full w-full" allowFullScreen allow="autoplay; encrypted-media" />
              ) : (
                <Image src={allMedia[selectedImage]?.url} alt={product.name} fill sizes="(max-width: 1024px) 100vw, 50vw" className="bg-white object-contain p-8" priority />
              )
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <Smartphone className="h-[84px] w-[84px] text-[#C2CAD6]" strokeWidth={1.2} />
              </div>
            )}
            {activeDiscount && activeDiscount > 0 && (
              <span className="absolute left-4 top-4 rounded-lg bg-accent px-2.5 py-1 font-mono text-[11px] font-semibold text-white">
                -{activeDiscount}%
              </span>
            )}
          </div>

          {allMedia.length > 1 && (
            <div className="mt-4 flex gap-3.5 overflow-x-auto pb-1">
              {allMedia.map((m, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedImage(i)}
                  className={`relative h-[76px] w-[76px] flex-shrink-0 overflow-hidden rounded-[14px] bg-[repeating-linear-gradient(135deg,#F1F4F8_0_9px,#F7F9FC_9px_18px)] transition ${
                    i === selectedImage
                      ? "border-[1.6px] border-accent"
                      : "border border-[#ECEEF2] hover:border-ink-3"
                  }`}
                >
                  {m.type === "VIDEO" ? (
                    <span className="flex h-full w-full items-center justify-center text-lg text-ink-3">▶</span>
                  ) : (
                    <Image src={m.url} alt="" fill sizes="76px" className="object-cover" />
                  )}
                </button>
              ))}
            </div>
          )}

          <div className="mt-10 hidden lg:block">{descriptionSection}</div>
        </div>

        {/* Buy box */}
        <div className="lg:sticky lg:top-24">
          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-[11px] uppercase tracking-[.08em] text-[#9AA3B2]">
              {product.brand || product.category.name}
            </span>
            {product.rating > 0 && (
              <span className="text-[13px] text-ink-2">
                <span className="text-accent">★</span> {product.rating.toFixed(1)} · {product.ratingCount} {t("reviews")}
              </span>
            )}
          </div>

          <h1 className="mt-3 text-[28px] font-semibold leading-[1.15] tracking-[-.025em] text-ink md:text-[34px]">
            {product.name}
          </h1>

          <div className="mt-5 flex flex-wrap items-baseline gap-3">
            <span className="text-4xl font-semibold tracking-[-.025em] text-ink">{formatPrice(activePrice)}</span>
            {activeDiscount && (
              <>
                <span className="text-[17px] text-[#A6AEBB] line-through">{formatPrice(activeOriginal)}</span>
                <span className="rounded-lg bg-accent/[.09] px-2.5 py-1 font-mono text-xs font-semibold text-accent">
                  {t("savingsAmount", { amount: formatPrice(activeOriginal - activePrice) })}
                </span>
              </>
            )}
          </div>

          {product.condition && (
            <div className="mt-[26px]">
              <div className="font-mono text-[11px] uppercase tracking-[.08em] text-[#9AA3B2]">{t("condition")}</div>
              <div className="mt-[11px] flex flex-wrap gap-[9px]">
                <span className="rounded-[11px] border-[1.4px] border-accent px-4 py-[9px] text-[13.5px] font-semibold text-accent">
                  {CONDITION_KEYS[product.condition] ? t(CONDITION_KEYS[product.condition]) : product.condition}
                </span>
              </div>
            </div>
          )}

          {product.variants.length > 0 && (
            <div className="mt-6">
              <div className="font-mono text-[11px] uppercase tracking-[.08em] text-[#9AA3B2]">{t("color")}</div>
              <div className="mt-[11px] flex flex-wrap gap-[9px]">
                {product.variants.map((v) => (
                  <button
                    key={v.id}
                    onClick={() => setSelectedVariant(v)}
                    className={`inline-flex items-center gap-2 rounded-[11px] px-4 py-[9px] text-[13.5px] transition ${
                      selectedVariant?.id === v.id
                        ? "border-[1.4px] border-accent font-semibold text-accent"
                        : "border border-line font-medium text-ink-2 hover:border-ink"
                    }`}
                  >
                    {v.color && (
                      <span className="inline-block h-3.5 w-3.5 rounded-full border border-line" style={{ backgroundColor: v.color }} />
                    )}
                    {v.name}
                    <span className="font-mono text-[10.5px] opacity-70">{formatPrice(v.salePrice ?? v.originalPrice)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {product.highlights.length > 0 && (
            <div className="mt-6 flex flex-col gap-3">
              {product.highlights.slice(0, 3).map((h, i) => (
                <div key={i} className="flex items-start gap-2.5">
                  <Check className="mt-[1px] h-[18px] w-[18px] flex-shrink-0 text-accent" strokeWidth={2} />
                  <span className="text-[14.5px] leading-[1.5] text-[#3F4754]">{h}</span>
                </div>
              ))}
            </div>
          )}

          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <button
              onClick={handleAddToCart}
              className={`flex flex-1 items-center justify-center gap-2 rounded-[13px] border p-4 text-[15px] font-semibold transition-all duration-200 ${
                added
                  ? "border-ok/30 bg-ok/10 text-ok"
                  : "border-[#E2E5EA] bg-white text-ink hover:border-ink"
              }`}
            >
              {added ? (
                <>
                  <Check className="h-[18px] w-[18px]" strokeWidth={2} />
                  {t("addedToCart")}
                </>
              ) : (
                t("addToCart")
              )}
            </button>
            <button
              onClick={handleAddToCart}
              className="flex flex-1 items-center justify-center gap-2 rounded-[13px] bg-accent p-4 text-[15px] font-semibold text-white transition-all duration-200 hover:-translate-y-[1px] hover:bg-accent-dark"
            >
              {t("buyNow")}
              <ArrowRight className="h-4 w-4" strokeWidth={2} />
            </button>
          </div>

          <div className="mt-[22px] flex flex-wrap gap-x-[22px] gap-y-2 border-t border-line-soft pt-[22px]">
            <span className="font-mono text-[11px] text-ink-3">✓ {t("freeShipping")}</span>
            <span className="font-mono text-[11px] text-ink-3">✓ {t("warranty")}</span>
            <span className="font-mono text-[11px] text-ink-3">✓ {t("returns")}</span>
          </div>
        </div>
      </div>

      {/* Specs + highlights */}
      {(product.specs.length > 0 || product.highlights.length > 0) && (
        <div className="mt-14 grid gap-10 lg:mt-16 lg:grid-cols-[1.15fr_.85fr] lg:items-start lg:gap-12">
          {product.specs.length > 0 && (
            <section>
              <h2 className="text-2xl font-semibold tracking-[-.02em] text-ink">{t("specs")}</h2>
              <div className="mt-5 overflow-hidden rounded-[18px] border border-[#ECEEF2] bg-white">
                {specsToShow.map((s, i) => (
                  <div
                    key={i}
                    className={`flex items-baseline justify-between gap-6 px-5 py-4 ${
                      i < specsToShow.length - 1 ? "border-b border-[#F4F5F8]" : ""
                    }`}
                  >
                    <span className="text-sm text-ink-3">{s.key}</span>
                    <span className="text-right text-sm font-medium text-ink">{s.value}</span>
                  </div>
                ))}
                {product.specs.length > 6 && (
                  <button onClick={() => setShowAllSpecs(!showAllSpecs)} className="flex w-full items-center justify-center gap-1 border-t border-[#F4F5F8] py-3 text-sm font-semibold text-accent transition hover:bg-accent/5">
                    {showAllSpecs ? (<>{t("collapse")} <ChevronUp className="h-4 w-4" strokeWidth={2} /></>) : (<>{t("viewAllSpecs")} ({product.specs.length}) <ChevronDown className="h-4 w-4" strokeWidth={2} /></>)}
                  </button>
                )}
              </div>
            </section>
          )}

          {product.highlights.length > 0 && (
            <section>
              <h2 className="text-2xl font-semibold tracking-[-.02em] text-ink">{t("highlights")}</h2>
              <div className="mt-5 flex flex-col gap-3.5 rounded-[18px] border border-accent/[.14] bg-accent/5 p-6">
                {product.highlights.map((h, i) => (
                  <div key={i} className="flex items-start gap-[11px]">
                    <Check className="mt-[1px] h-[18px] w-[18px] flex-shrink-0 text-accent" strokeWidth={2} />
                    <span className="text-[14.5px] leading-[1.5] text-[#3F4754]">{h}</span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Description (mobile) */}
      <div className="mt-10 lg:hidden">{descriptionSection}</div>

      {/* Related products */}
      {product.related.length > 0 && (
        <section className="mt-14 lg:mt-16">
          <h2 className="text-[26px] font-semibold tracking-[-.02em] text-ink">{t("relatedProducts")}</h2>
          <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 lg:gap-[22px]">
            {product.related.map((r) => (
              <CatalogProductCard key={r.id} {...r} categorySlug={categorySlug} locale={locale} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
