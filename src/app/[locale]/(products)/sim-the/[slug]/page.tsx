"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import Link from "next/link";
import StructuredData from "@/components/seo/StructuredData";
import { getPricingLabels, formatLifetimePromo, formatLocalDate } from "@/lib/pricing-labels";
import AddToCartButton from "@/components/cart/AddToCartButton";

type Translation = { name: string; subtitle: string; description: string };
type MediaItem = { url: string; type: string; sortOrder: number };
type InfoSection = {
  sortOrder: number;
  translations: { title: string; description: string }[];
};

type Product = {
  id: string;
  slug: string;
  group: string;
  provider: string;
  dataCapacity: string;
  validityDays: number;
  sellingPrice: number | null;
  promoSellingPrice: number | null;
  promoSellingEnd: string | null;
  billingRate: number | null;
  promoBillingRate: number | null;
  promoBillingEnd: string | null;
  nextBillingDate: string | null;
  buybackPrice: number | null;
  translations: Translation[];
  media: MediaItem[];
  infoSections: InfoSection[];
};

const GROUP_LABELS: Record<string, string> = {
  POCKET: "Pocket WiFi",
  DATA: "Data Only",
  DATA_VOICE: "Data + Voice",
  HOME_WIFI: "Home Wifi",
};

function getYouTubeEmbedUrl(url: string): string | null {
  // Handle: youtube.com/watch?v=ID, youtube.com/embed/ID, youtu.be/ID, youtube.com/shorts/ID
  let videoId: string | null = null;
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtube.com")) {
      if (u.pathname.startsWith("/embed/")) {
        return url; // already embed format
      }
      if (u.pathname.startsWith("/shorts/")) {
        videoId = u.pathname.split("/shorts/")[1]?.split("/")[0] ?? null;
      } else {
        videoId = u.searchParams.get("v");
      }
    } else if (u.hostname === "youtu.be") {
      videoId = u.pathname.slice(1).split("/")[0];
    }
  } catch {
    return null;
  }
  return videoId ? `https://www.youtube.com/embed/${videoId}` : null;
}

function isYouTubeUrl(url: string): boolean {
  return url.includes("youtube.com") || url.includes("youtu.be");
}

const EXPAND_LABELS: Record<string, { more: string; less: string }> = {
  vi: { more: "Xem thêm", less: "Thu gọn" },
  en: { more: "Show more", less: "Show less" },
  ja: { more: "もっと見る", less: "折りたたむ" },
  th: { more: "ดูเพิ่มเติม", less: "ย่อ" },
  fil: { more: "Tingnan pa", less: "Bawasan" },
  hi: { more: "और देखें", less: "कम देखें" },
  my: { more: "ပိုမိုကြည့်ရန်", less: "ချုံ့ရန်" },
  id: { more: "Lihat lainnya", less: "Sembunyikan" },
};

export default function SimProductDetailPage({ params }: { params: { slug: string } }) {
  const locale = useLocale();
  const router = useRouter();
  const [product, setProduct] = useState<Product | null>(null);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [openInfo, setOpenInfo] = useState<number | null>(0);
  const [infoExpanded, setInfoExpanded] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);

  useEffect(() => {
    fetch(`/api/sim-products?locale=${locale}`)
      .then((r) => r.json())
      .then((data) => {
        const items: Product[] = data.items ?? [];
        setAllProducts(items);
        const found = items.find((p) => p.slug === params.slug);
        if (found) setProduct(found);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [locale, params.slug]);

  // --- Related Products: score by matching group, provider, dataCapacity ---
  // Must be called before early returns to satisfy Rules of Hooks
  const relatedProducts = useMemo(() => {
    if (!product) return [];
    return allProducts
      .filter((p) => p.id !== product.id)
      .map((p) => {
        let score = 0;
        if (p.group === product.group) score += 3;
        if (p.provider === product.provider) score += 2;
        if (p.dataCapacity === product.dataCapacity) score += 1;
        return { product: p, score };
      })
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map((r) => r.product);
  }, [product, allProducts]);

  if (loading) {
    return <p className="py-12 text-center text-sm text-gray-500">Loading...</p>;
  }

  if (!product) {
    return (
      <div className="py-12 text-center">
        <p className="text-gray-500">Product not found.</p>
        <button
          type="button"
          onClick={() => router.back()}
          className="mt-4 text-sm text-blue-600 hover:underline"
        >
          Go back
        </button>
      </div>
    );
  }

  const t = product.translations[0] ?? { name: product.slug, subtitle: "", description: "" };
  const expandLabel = EXPAND_LABELS[locale] ?? EXPAND_LABELS.en;
  const pl = getPricingLabels(locale);
  const galleryItems = [...product.media].sort((a, b) => a.sortOrder - b.sortOrder);
  const hasSellingPromo =
    product.promoSellingPrice != null && product.sellingPrice != null;
  const hasBillingPromo =
    product.promoBillingRate != null && product.billingRate != null;

  const formatPrice = (n: number) =>
    new Intl.NumberFormat("ja-JP", { style: "currency", currency: "JPY" }).format(n);

  const getThumb = (p: Product) => p.media.find((m) => m.type === "IMAGE")?.url;
  const itemHasBillingPromo = (p: Product) =>
    p.promoBillingRate != null && p.billingRate != null;

  return (
    <section className="space-y-8">
      <StructuredData
        data={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: t.name,
          description: t.subtitle || t.description?.slice(0, 200),
          brand: { "@type": "Brand", name: product.provider },
          offers: {
            "@type": "Offer",
            price: hasSellingPromo ? product.promoSellingPrice : product.sellingPrice,
            priceCurrency: "JPY",
            availability: "https://schema.org/InStock",
          },
        }}
      />

      <div className="grid gap-8 lg:grid-cols-2">
        {/* Gallery */}
        <div className="space-y-3">
          {galleryItems.length > 0 ? (
            <>
              {/* Main display area */}
              <div className="group/gallery relative overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
                {galleryItems[activeImage]?.type === "VIDEO" ? (
                  (() => {
                    const v = galleryItems[activeImage];
                    const embedUrl = isYouTubeUrl(v.url) ? getYouTubeEmbedUrl(v.url) : null;
                    return embedUrl ? (
                      <iframe
                        src={embedUrl}
                        className="aspect-[4/3] w-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        referrerPolicy="strict-origin-when-cross-origin"
                        allowFullScreen
                        title={`Video`}
                      />
                    ) : (
                      <video
                        key={activeImage}
                        src={v.url}
                        controls
                        autoPlay
                        className="aspect-[4/3] w-full object-cover"
                      />
                    );
                  })()
                ) : (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={galleryItems[activeImage]?.url ?? galleryItems[0]?.url}
                    alt={t.name}
                    className="aspect-[4/3] w-full object-cover"
                  />
                )}

                {galleryItems.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setActiveImage((prev) => (prev === 0 ? galleryItems.length - 1 : prev - 1))}
                      className="absolute left-2 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-white/80 text-gray-700 shadow-md backdrop-blur-sm transition-all hover:bg-white hover:scale-110 opacity-0 group-hover/gallery:opacity-100"
                      aria-label="Previous"
                    >
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveImage((prev) => (prev === galleryItems.length - 1 ? 0 : prev + 1))}
                      className="absolute right-2 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-white/80 text-gray-700 shadow-md backdrop-blur-sm transition-all hover:bg-white hover:scale-110 opacity-0 group-hover/gallery:opacity-100"
                      aria-label="Next"
                    >
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/50 px-2.5 py-0.5 text-xs font-medium text-white backdrop-blur-sm">
                      {activeImage + 1} / {galleryItems.length}
                    </div>
                  </>
                )}
              </div>

              {/* Thumbnails */}
              {galleryItems.length > 1 && (
                <div className="flex gap-2 overflow-x-auto">
                  {galleryItems.map((item, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveImage(idx)}
                      className={`relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-md border-2 ${
                        activeImage === idx ? "border-blue-500" : "border-transparent"
                      }`}
                    >
                      {item.type === "VIDEO" ? (
                        <>
                          {/* Video thumbnail: show play icon overlay */}
                          {isYouTubeUrl(item.url) ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={`https://img.youtube.com/vi/${(() => {
                                try {
                                  const u = new URL(item.url);
                                  if (u.hostname.includes("youtube.com")) {
                                    if (u.pathname.startsWith("/shorts/"))
                                      return u.pathname.split("/shorts/")[1]?.split("/")[0] ?? "";
                                    return u.searchParams.get("v") ?? "";
                                  }
                                  if (u.hostname === "youtu.be")
                                    return u.pathname.slice(1).split("/")[0];
                                  return "";
                                } catch { return ""; }
                              })()}/mqdefault.jpg`}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-gray-200">
                              <svg className="h-6 w-6 text-gray-500" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M8 5v14l11-7z" />
                              </svg>
                            </div>
                          )}
                          {/* Play icon overlay */}
                          <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                            <svg className="h-5 w-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                              <path d="M8 5v14l11-7z" />
                            </svg>
                          </div>
                        </>
                      ) : (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img src={item.url} alt="" className="h-full w-full object-cover" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="flex aspect-[4/3] items-center justify-center rounded-xl border border-dashed border-gray-300 bg-gray-50 text-sm text-gray-400">
              No images
            </div>
          )}

          {/* Additional Info Sections – desktop only (left column, under gallery) */}
          {product.infoSections.length > 0 && (
            <div className="hidden space-y-2 lg:block">
              <h2 className="text-xl font-semibold text-gray-900">Additional Information</h2>
              <div className="divide-y divide-gray-200 rounded-xl border border-gray-200 bg-white">
                {product.infoSections.map((section, idx) => {
                  const st = section.translations[0] ?? { title: `Section ${idx + 1}`, description: "" };
                  const isOpen = openInfo === idx;
                  return (
                    <div key={idx}>
                      <button
                        type="button"
                        onClick={() => setOpenInfo(isOpen ? null : idx)}
                        className="flex w-full items-center justify-between px-5 py-4 text-left"
                      >
                        <span className="font-medium text-gray-900">{st.title}</span>
                        <svg
                          className={`ml-2 h-5 w-5 text-gray-400 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={2}
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                      {isOpen && (
                        <div className="relative px-5 pb-4">
                          <div
                            className={`prose prose-sm max-w-none text-gray-600 prose-a:text-blue-600 prose-a:underline overflow-hidden transition-all duration-300 ${
                              infoExpanded ? "" : "max-h-48"
                            }`}
                            dangerouslySetInnerHTML={{ __html: st.description }}
                          />
                          {!infoExpanded && (
                            <div className="pointer-events-none absolute bottom-4 left-0 right-0 h-16 bg-gradient-to-t from-white to-transparent" />
                          )}
                          <div className="flex justify-center">
                            <button
                              type="button"
                              onClick={() => setInfoExpanded(!infoExpanded)}
                              className="mt-2 flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-800 transition-colors"
                            >
                              {infoExpanded ? (
                                <>
                                  {expandLabel.less}
                                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
                                  </svg>
                                </>
                              ) : (
                                <>
                                  {expandLabel.more}
                                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                                  </svg>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="space-y-6">
          {/* Badges */}
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/${locale}/sim-the?provider=${product.provider}`}
              className="rounded-full bg-purple-100 px-3 py-1 text-sm font-medium text-purple-800 transition hover:bg-purple-200 hover:shadow-sm"
            >
              {product.provider}
            </Link>
            <Link
              href={`/${locale}/sim-the?group=${product.group}`}
              className="rounded-full bg-blue-100 px-3 py-1 text-sm font-medium text-blue-800 transition hover:bg-blue-200 hover:shadow-sm"
            >
              {GROUP_LABELS[product.group] ?? product.group}
            </Link>
            {product.dataCapacity && (
              <Link
                href={`/${locale}/sim-the?dataCapacity=${encodeURIComponent(product.dataCapacity)}`}
                className="rounded-full bg-gray-100 px-3 py-1 text-sm font-medium text-gray-700 transition hover:bg-gray-200 hover:shadow-sm"
              >
                {product.dataCapacity}
              </Link>
            )}
            <span className="rounded-full bg-gray-100 px-3 py-1 text-sm font-medium text-gray-700">
              {product.validityDays} days
            </span>
          </div>

          {/* Name & subtitle */}
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{t.name}</h1>
            {t.subtitle && (
              <p className="mt-2 text-lg text-gray-600">{t.subtitle}</p>
            )}
          </div>

          {/* Pricing */}
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
            {/* Monthly fee -- primary / prominent */}
            {product.billingRate != null && (
              <div className="bg-gradient-to-br from-indigo-50 via-white to-purple-50 px-5 py-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-indigo-500">
                  {pl.monthlyFee}
                </p>
                {hasBillingPromo ? (
                  <div className="mt-2">
                    <div className="flex items-baseline gap-3">
                      <span className="text-3xl font-extrabold text-indigo-700">
                        {formatPrice(product.promoBillingRate!)}
                      </span>
                      <span className="text-lg text-gray-400 line-through">
                        {formatPrice(product.billingRate)}
                      </span>
                      {product.billingRate > 0 && (
                        <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-600">
                          -{Math.round((1 - product.promoBillingRate! / product.billingRate) * 100)}%
                        </span>
                      )}
                    </div>
                    {product.promoBillingEnd && (
                      <p className="mt-1 text-sm italic text-indigo-600/80">
                        {formatLifetimePromo(product.promoBillingEnd, locale)}
                      </p>
                    )}
                  </div>
                ) : (
                  <span className="mt-2 block text-3xl font-extrabold text-gray-900">
                    {formatPrice(product.billingRate)}
                  </span>
                )}
              </div>
            )}

            {/* Divider */}
            {product.billingRate != null && (product.sellingPrice != null || product.nextBillingDate) && (
              <div className="border-t border-gray-200" />
            )}

            {/* First month fee + Next billing date */}
            {(product.sellingPrice != null || product.nextBillingDate) && (
              <div className="grid gap-px bg-gray-200 sm:grid-cols-2">
                {product.sellingPrice != null && (
                  <div className="bg-white px-5 py-4">
                    <p className="text-[11px] font-semibold uppercase tracking-widest text-gray-400">
                      {pl.firstMonthFee}
                    </p>
                    {hasSellingPromo ? (
                      <div className="mt-1.5">
                        <div className="flex items-baseline gap-2">
                          <span className="text-xl font-bold text-red-600">
                            {formatPrice(product.promoSellingPrice!)}
                          </span>
                          <span className="text-sm text-gray-400 line-through">
                            {formatPrice(product.sellingPrice)}
                          </span>
                          {product.sellingPrice > 0 && (
                            <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-600">
                              -{Math.round((1 - product.promoSellingPrice! / product.sellingPrice) * 100)}%
                            </span>
                          )}
                        </div>
                        {product.promoSellingEnd && (
                          <p className="mt-0.5 text-xs text-green-600">
                            {pl.promoUntil} {formatLocalDate(product.promoSellingEnd, locale)}
                          </p>
                        )}
                      </div>
                    ) : (
                      <span className="mt-1.5 block text-xl font-bold text-gray-900">
                        {formatPrice(product.sellingPrice)}
                      </span>
                    )}
                  </div>
                )}
                {product.nextBillingDate && (() => {
                  const parts = product.nextBillingDate.split("/");
                  const billingMonth = parts.length >= 2 ? parseInt(parts[1], 10) : null;
                  const usageMonth = billingMonth != null && !Number.isNaN(billingMonth)
                    ? String(billingMonth === 12 ? 1 : billingMonth + 1).padStart(2, "0")
                    : null;
                  return (
                    <div className="bg-white px-5 py-4">
                      <p className="text-[11px] font-semibold uppercase tracking-widest text-gray-400">
                        {pl.nextBillingDate}
                      </p>
                      <span className="mt-1.5 block text-xl font-bold text-gray-900">
                        {product.nextBillingDate}
                      </span>
                      {usageMonth && (
                        <p className="mt-1 text-xs text-gray-500">
                          {pl.billingForMonth.replace("{month}", usageMonth)}
                        </p>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}

            {/* Buyback support banner */}
            {product.buybackPrice != null && product.buybackPrice > 0 && (
              <div className="border-t border-gray-200 bg-gradient-to-r from-emerald-50 to-teal-50 px-5 py-3">
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-emerald-500 text-[11px] font-bold text-white">
                    ↩
                  </span>
                  <p className="text-sm font-medium leading-snug text-emerald-900">
                    {pl.buybackPerk.replace("{amount}", formatPrice(product.buybackPrice))}
                  </p>
                </div>
              </div>
            )}

            {/* Free shipping perk banner */}
            <div className="border-t border-gray-200 bg-gradient-to-r from-amber-50 to-orange-50 px-5 py-3">
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-amber-400 text-[11px] font-bold text-white">
                  ★
                </span>
                <p className="text-sm font-medium leading-snug text-amber-900">
                  {pl.freeShippingPerk}
                </p>
              </div>
            </div>
          </div>

          {/* Add to Cart */}
          <AddToCartButton
            product={{
              type: "sim",
              productId: product.id,
              slug: product.slug,
              name: t.name,
              imageUrl: product.media.find((m) => m.type === "IMAGE")?.url ?? "",
              provider: product.provider,
              group: product.group,
              dataCapacity: product.dataCapacity,
              validityDays: product.validityDays,
              unitPrice: hasSellingPromo
                ? product.promoSellingPrice!
                : product.sellingPrice ?? 0,
              monthlyRate: hasBillingPromo
                ? product.promoBillingRate!
                : product.billingRate,
              nextBillingDate: product.nextBillingDate,
            }}
          />

          {/* Description */}
          {t.description && (
            <div className="relative">
              <div
                className={`prose prose-sm max-w-none text-gray-700 prose-a:text-blue-600 prose-a:underline overflow-hidden transition-all duration-300 ${
                  descExpanded ? "" : "max-h-40"
                }`}
                dangerouslySetInnerHTML={{ __html: t.description }}
              />
              {!descExpanded && (
                <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-white to-transparent" />
              )}
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => setDescExpanded(!descExpanded)}
                  className="mt-2 flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-800 transition-colors"
                >
                  {descExpanded ? (
                    <>
                      {expandLabel.less}
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
                      </svg>
                    </>
                  ) : (
                    <>
                      {expandLabel.more}
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                      </svg>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Additional Info Sections – mobile only */}
      {product.infoSections.length > 0 && (
        <div className="space-y-2 lg:hidden">
          <h2 className="text-xl font-semibold text-gray-900">Additional Information</h2>
          <div className="divide-y divide-gray-200 rounded-xl border border-gray-200 bg-white">
            {product.infoSections.map((section, idx) => {
              const st = section.translations[0] ?? { title: `Section ${idx + 1}`, description: "" };
              const isOpen = openInfo === idx;
              return (
                <div key={idx}>
                  <button
                    type="button"
                    onClick={() => setOpenInfo(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between px-5 py-4 text-left"
                  >
                    <span className="font-medium text-gray-900">{st.title}</span>
                    <svg
                      className={`ml-2 h-5 w-5 text-gray-400 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                  {isOpen && (
                    <div className="relative px-5 pb-4">
                      <div
                        className={`prose prose-sm max-w-none text-gray-600 prose-a:text-blue-600 prose-a:underline overflow-hidden transition-all duration-300 ${
                          infoExpanded ? "" : "max-h-48"
                        }`}
                        dangerouslySetInnerHTML={{ __html: st.description }}
                      />
                      {!infoExpanded && (
                        <div className="pointer-events-none absolute bottom-4 left-0 right-0 h-16 bg-gradient-to-t from-white to-transparent" />
                      )}
                      <div className="flex justify-center">
                        <button
                          type="button"
                          onClick={() => setInfoExpanded(!infoExpanded)}
                          className="mt-2 flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-800 transition-colors"
                        >
                          {infoExpanded ? (
                            <>
                              {expandLabel.less}
                              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
                              </svg>
                            </>
                          ) : (
                            <>
                              {expandLabel.more}
                              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                              </svg>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-semibold text-gray-900">Related Products</h2>
            <div className="h-px flex-1 bg-gray-200" />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5 lg:gap-5">
            {relatedProducts.map((p) => {
              const pt = p.translations[0] ?? { name: p.slug, subtitle: "" };
              const thumb = getThumb(p);
              const promo = itemHasBillingPromo(p);
              const discount =
                promo && p.billingRate! > 0
                  ? Math.round((1 - p.promoBillingRate! / p.billingRate!) * 100)
                  : 0;
              return (
                <Link
                  key={p.id}
                  href={`/${locale}/sim-the/${p.slug}`}
                  className="group overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:border-purple-300 hover:ring-2 hover:ring-purple-100"
                >
                  {/* Image */}
                  <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
                    {thumb ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={thumb}
                        alt={pt.name}
                        className="h-full w-full object-cover transition group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-sm text-gray-400">
                        No image
                      </div>
                    )}
                    {promo && (
                      <span className="absolute left-0 top-2 rounded-r-full bg-red-500 px-2 py-0.5 text-[10px] font-bold text-white shadow-sm lg:text-[9px]">
                        SALE
                      </span>
                    )}
                  </div>

                  {/* Content */}
                  <div className="p-3 lg:p-2.5">
                    <div className="mb-1.5 flex flex-wrap items-center gap-1">
                      <span className="rounded bg-purple-50 px-1.5 py-0.5 text-[10px] font-medium text-purple-700 lg:text-[9px]">
                        {p.provider}
                      </span>
                      <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700 lg:text-[9px]">
                        {p.dataCapacity || p.group}
                      </span>
                      <span className="text-[10px] text-gray-400 lg:text-[9px]">{p.validityDays}d</span>
                    </div>
                    <h3 className="text-sm font-semibold leading-snug text-gray-900 lg:text-xs">{pt.name}</h3>
                    {p.billingRate != null && (
                      <div className="mt-2">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-indigo-500 lg:text-[9px]">
                          {pl.monthlyShort}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-baseline gap-1.5">
                          {promo ? (
                            <>
                              <span className="text-base font-bold text-indigo-700 lg:text-sm">
                                {formatPrice(p.promoBillingRate!)}
                              </span>
                              <span className="text-xs text-gray-400 line-through lg:text-[11px]">
                                {formatPrice(p.billingRate)}
                              </span>
                              {discount > 0 && (
                                <span className="rounded bg-red-100 px-1 py-0.5 text-[10px] font-semibold text-red-600 lg:text-[9px]">
                                  -{discount}%
                                </span>
                              )}
                            </>
                          ) : (
                            <span className="text-base font-bold text-gray-900 lg:text-sm">
                              {formatPrice(p.billingRate)}
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
