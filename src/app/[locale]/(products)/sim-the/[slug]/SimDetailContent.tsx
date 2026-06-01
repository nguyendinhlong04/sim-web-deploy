"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ChevronRight } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import StructuredData from "@/components/seo/StructuredData";
import { getPricingLabels, formatLifetimePromo, formatLocalDate } from "@/lib/pricing-labels";
import { SOLD_LABELS, NUMBER_LOCALE_MAP } from "@/lib/sold-labels";
import AddToCartButton from "@/components/cart/AddToCartButton";

type Translation = { name: string; subtitle: string; description: string };
type MediaItem = { url: string; type: string; sortOrder: number };
type InfoSection = {
  sortOrder: number;
  translations: { title: string; description: string }[];
};

export type OutrightOption = {
  id: string;
  sku: string;
  duration: number;
  durationUnit: "DAY" | "MONTH" | "YEAR";
  sortOrder: number;
  sellingPrice: number | null;
  promoSellingPrice: number | null;
  promoSellingEnd: string | null;
  billingRate: number | null;
  promoBillingRate: number | null;
  promoBillingEnd: string | null;
  nextBillingDate: string | null;
  buybackPrice: number | null;
  soldCount?: number;
};

export type SimDetailProduct = {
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
  outrightSkus?: OutrightOption[];
  soldCount?: number;
};

const GROUP_LABELS: Record<string, string> = {
  POCKET: "Pocket WiFi",
  DATA: "Data Only",
  DATA_VOICE: "Data + Voice",
  HOME_WIFI: "Home Wifi",
};

function getYouTubeEmbedUrl(url: string): string | null {
  let videoId: string | null = null;
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtube.com")) {
      if (u.pathname.startsWith("/embed/")) return url;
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
  pt: { more: "Ver mais", less: "Ver menos" },
};

const DURATION_LABELS: Record<
  string,
  {
    DAY: string;
    MONTH: string;
    YEAR: string;
    title: string;
    monthly: string;
    save: string;
    extra: string;
    vsMonthly: string;
    monthlyFeeStartFrom: string;
  }
> = {
  vi: {
    DAY: "ngày",
    MONTH: "tháng",
    YEAR: "năm",
    title: "Chọn gói",
    monthly: "Thanh toán theo tháng",
    save: "Tiết kiệm",
    extra: "Cao hơn",
    vsMonthly: "so với trả theo tháng",
    monthlyFeeStartFrom: "Phí hàng tháng bắt đầu từ ngày {date}",
  },
  en: {
    DAY: "days",
    MONTH: "months",
    YEAR: "years",
    title: "Choose plan",
    monthly: "Monthly plan",
    save: "Save",
    extra: "Extra",
    vsMonthly: "vs monthly plan",
    monthlyFeeStartFrom: "Monthly fee starts from {date}",
  },
  ja: {
    DAY: "日",
    MONTH: "ヶ月",
    YEAR: "年",
    title: "プランを選択",
    monthly: "月額プラン",
    save: "節約",
    extra: "追加",
    vsMonthly: "月額プラン比",
    monthlyFeeStartFrom: "月額料金は {date} から開始",
  },
  th: {
    DAY: "วัน",
    MONTH: "เดือน",
    YEAR: "ปี",
    title: "เลือกแพ็กเกจ",
    monthly: "แผนรายเดือน",
    save: "ประหยัด",
    extra: "เพิ่ม",
    vsMonthly: "เทียบรายเดือน",
    monthlyFeeStartFrom: "ค่ารายเดือนเริ่มตั้งแต่ {date}",
  },
  fil: {
    DAY: "araw",
    MONTH: "buwan",
    YEAR: "taon",
    title: "Pumili ng plano",
    monthly: "Buwanang plano",
    save: "Tipid",
    extra: "Dagdag",
    vsMonthly: "kumpara sa buwanan",
    monthlyFeeStartFrom: "Buwanang bayad magsisimula sa {date}",
  },
  hi: {
    DAY: "दिन",
    MONTH: "महीने",
    YEAR: "साल",
    title: "प्लान चुनें",
    monthly: "मासिक प्लान",
    save: "बचत",
    extra: "अतिरिक्त",
    vsMonthly: "मासिक की तुलना में",
    monthlyFeeStartFrom: "मासिक शुल्क {date} से शुरू होगा",
  },
  my: {
    DAY: "ရက်",
    MONTH: "လ",
    YEAR: "နှစ်",
    title: "အစီအစဉ် ရွေးပါ",
    monthly: "လစဉ်အစီအစဉ်",
    save: "သက်သာ",
    extra: "ပို",
    vsMonthly: "လစဉ်နှင့်နှိုင်း",
    monthlyFeeStartFrom: "လစဉ်ကြေး {date} မှ စတင်သည်",
  },
  id: {
    DAY: "hari",
    MONTH: "bulan",
    YEAR: "tahun",
    title: "Pilih paket",
    monthly: "Paket bulanan",
    save: "Hemat",
    extra: "Lebih",
    vsMonthly: "vs bulanan",
    monthlyFeeStartFrom: "Biaya bulanan dimulai {date}",
  },
  pt: {
    DAY: "dias",
    MONTH: "meses",
    YEAR: "anos",
    title: "Escolha o plano",
    monthly: "Plano mensal",
    save: "Economize",
    extra: "A mais",
    vsMonthly: "vs plano mensal",
    monthlyFeeStartFrom: "A taxa mensal começa em {date}",
  },
};

export default function SimDetailContent({
  product,
  allProducts,
}: {
  product: SimDetailProduct | null;
  allProducts: SimDetailProduct[];
}) {
  const locale = useLocale();
  const router = useRouter();
  const nav = useTranslations("Nav");
  const pt = useTranslations("Products");
  const [activeImage, setActiveImage] = useState(0);
  const [openInfo, setOpenInfo] = useState<number | null>(0);
  const [infoExpanded, setInfoExpanded] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);
  const [selectedOutright, setSelectedOutright] = useState<number | null>(null);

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

  if (!product) {
    return (
      <div className="py-12 text-center">
        <p className="text-gray-500">{pt("productNotFound")}</p>
        <button
          type="button"
          onClick={() => router.back()}
          className="mt-4 text-sm text-blue-600 hover:underline"
        >
          {pt("backToProducts")}
        </button>
      </div>
    );
  }

  const t = product.translations[0] ?? { name: product.slug, subtitle: "", description: "" };
  const expandLabel = EXPAND_LABELS[locale] ?? EXPAND_LABELS.en;
  const durationLabel = DURATION_LABELS[locale] ?? DURATION_LABELS.en;
  const pl = getPricingLabels(locale);
  const galleryItems = [...product.media].sort((a, b) => a.sortOrder - b.sortOrder);

  const outrightSkus = product.outrightSkus ?? [];
  const hasOutrightSkus = outrightSkus.length > 0;
  const activeOutright =
    selectedOutright != null ? outrightSkus[selectedOutright] ?? null : null;

  // Compute how many monthly billing cycles an outright duration covers
  const durationToMonths = (duration: number, unit: "DAY" | "MONTH" | "YEAR") => {
    if (unit === "YEAR") return duration * 12;
    if (unit === "MONTH") return duration;
    return Math.max(1, Math.ceil(duration / 30));
  };

  // Savings = (first-month fee + monthly rate * remaining months) - outright first-month fee
  // Positive => saving money by going outright; negative => outright costs more
  const calculateSavings = (option: OutrightOption): number | null => {
    const mainFirstMonth = product.promoSellingPrice ?? product.sellingPrice;
    const mainMonthly = product.promoBillingRate ?? product.billingRate;
    const outrightPrice = option.promoSellingPrice ?? option.sellingPrice;
    if (mainFirstMonth == null || mainMonthly == null || outrightPrice == null) {
      return null;
    }
    const totalMonths = durationToMonths(option.duration, option.durationUnit);
    const equivalentMonthlyCost = mainFirstMonth + mainMonthly * Math.max(0, totalMonths - 1);
    return equivalentMonthlyCost - outrightPrice;
  };

  const activeSavings = activeOutright ? calculateSavings(activeOutright) : null;

  // Effective pricing: use selected outright SKU's pricing if selected, otherwise use main product's pricing
  const pricing = activeOutright ?? product;
  const sellingPrice = pricing.sellingPrice;
  const promoSellingPrice = pricing.promoSellingPrice;
  const promoSellingEnd = pricing.promoSellingEnd;
  const billingRate = pricing.billingRate;
  const promoBillingRate = pricing.promoBillingRate;
  const promoBillingEnd = pricing.promoBillingEnd;
  const nextBillingDate = pricing.nextBillingDate;
  const buybackPrice = pricing.buybackPrice;

  const hasSellingPromo = promoSellingPrice != null && sellingPrice != null;
  const hasBillingPromo = promoBillingRate != null && billingRate != null;

  // When an outright plan is selected, compute the 1st of the month FOLLOWING
  // the nextBillingDate to show when monthly billing will resume.
  const monthlyFeeStartLabel = (() => {
    if (!activeOutright || !nextBillingDate) return null;
    const parts = nextBillingDate.split("/");
    if (parts.length !== 3) return null;
    const day = Number.parseInt(parts[0], 10);
    const month = Number.parseInt(parts[1], 10);
    const year = Number.parseInt(parts[2], 10);
    if (Number.isNaN(day) || Number.isNaN(month) || Number.isNaN(year)) return null;
    const nextMonth = month === 12 ? 1 : month + 1;
    const nextYear = month === 12 ? year + 1 : year;
    const startDate = new Date(nextYear, nextMonth - 1, 1);
    const formatted = formatLocalDate(startDate, locale);
    return durationLabel.monthlyFeeStartFrom.replace("{date}", formatted);
  })();

  const formatPrice = (n: number) =>
    new Intl.NumberFormat("ja-JP", { style: "currency", currency: "JPY" }).format(n);

  const getThumb = (p: SimDetailProduct) => p.media.find((m) => m.type === "IMAGE")?.url;
  const itemHasBillingPromo = (p: SimDetailProduct) =>
    p.promoBillingRate != null && p.billingRate != null;

  return (
    <section className="space-y-8">
      <nav className="flex items-center gap-1.5 text-sm text-gray-400">
        <Link href={`/${locale}`} className="transition hover:text-red-500">{nav("home")}</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href={`/${locale}/sim-the`} className="transition hover:text-red-500">{nav("sim")}</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="line-clamp-1 font-medium text-gray-700">{t.name}</span>
      </nav>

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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_400px]">
        {/* Gallery */}
        <div className="space-y-3">
          {galleryItems.length > 0 ? (
            <>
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
                      <video key={activeImage} src={v.url} controls autoPlay className="aspect-[4/3] w-full object-cover" />
                    );
                  })()
                ) : (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={galleryItems[activeImage]?.url ?? galleryItems[0]?.url} alt={t.name} className="aspect-[4/3] w-full object-cover" />
                )}
                {galleryItems.length > 1 && (
                  <>
                    <button type="button" onClick={() => setActiveImage((prev) => (prev === 0 ? galleryItems.length - 1 : prev - 1))} className="absolute left-2 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-white/80 text-gray-700 shadow-md backdrop-blur-sm transition-all hover:bg-white hover:scale-110 opacity-0 group-hover/gallery:opacity-100" aria-label="Previous">
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
                    </button>
                    <button type="button" onClick={() => setActiveImage((prev) => (prev === galleryItems.length - 1 ? 0 : prev + 1))} className="absolute right-2 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-white/80 text-gray-700 shadow-md backdrop-blur-sm transition-all hover:bg-white hover:scale-110 opacity-0 group-hover/gallery:opacity-100" aria-label="Next">
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
                    </button>
                    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/50 px-2.5 py-0.5 text-xs font-medium text-white backdrop-blur-sm">{activeImage + 1} / {galleryItems.length}</div>
                  </>
                )}
              </div>
              {galleryItems.length > 1 && (
                <div className="flex gap-2 overflow-x-auto">
                  {galleryItems.map((item, idx) => (
                    <button key={idx} type="button" onClick={() => setActiveImage(idx)} className={`relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-md border-2 ${activeImage === idx ? "border-blue-500" : "border-transparent"}`}>
                      {item.type === "VIDEO" ? (
                        <>
                          {isYouTubeUrl(item.url) ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img src={`https://img.youtube.com/vi/${(() => { try { const u = new URL(item.url); if (u.hostname.includes("youtube.com")) { if (u.pathname.startsWith("/shorts/")) return u.pathname.split("/shorts/")[1]?.split("/")[0] ?? ""; return u.searchParams.get("v") ?? ""; } if (u.hostname === "youtu.be") return u.pathname.slice(1).split("/")[0]; return ""; } catch { return ""; } })()}/mqdefault.jpg`} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-gray-200"><svg className="h-6 w-6 text-gray-500" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg></div>
                          )}
                          <div className="absolute inset-0 flex items-center justify-center bg-black/30"><svg className="h-5 w-5 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg></div>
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
            <div className="overflow-hidden rounded-xl border border-dashed border-gray-300 bg-gray-50">
              <div className="flex aspect-[4/3] w-full items-center justify-center text-sm text-gray-400">
                {pt("noProducts")}
              </div>
            </div>
          )}
          {product.infoSections.length > 0 && (
            <div className="hidden space-y-2 lg:block">
              <h2 className="text-xl font-semibold text-gray-900">{pt("additionalInfo")}</h2>
              <InfoAccordion sections={product.infoSections} openInfo={openInfo} setOpenInfo={setOpenInfo} infoExpanded={infoExpanded} setInfoExpanded={setInfoExpanded} expandLabel={expandLabel} />
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            <Link href={`/${locale}/sim-the?provider=${product.provider}`} className="rounded-full bg-purple-100 px-3 py-1 text-sm font-medium text-purple-800 transition hover:bg-purple-200 hover:shadow-sm">{product.provider}</Link>
            <Link href={`/${locale}/sim-the?group=${product.group}`} className="rounded-full bg-blue-100 px-3 py-1 text-sm font-medium text-blue-800 transition hover:bg-blue-200 hover:shadow-sm">{GROUP_LABELS[product.group] ?? product.group}</Link>
            {product.dataCapacity && (<Link href={`/${locale}/sim-the?dataCapacity=${encodeURIComponent(product.dataCapacity)}`} className="rounded-full bg-gray-100 px-3 py-1 text-sm font-medium text-gray-700 transition hover:bg-gray-200 hover:shadow-sm">{product.dataCapacity}</Link>)}
            <span className="rounded-full bg-gray-100 px-3 py-1 text-sm font-medium text-gray-700">{product.validityDays} days</span>
          </div>
          <div>
            <h1 className="text-xl font-extrabold leading-tight text-gray-900 lg:text-2xl">{t.name}</h1>
            {(() => {
              const activeSoldCount =
                activeOutright?.soldCount ?? product.soldCount ?? null;
              const hasSubtitle = Boolean(t.subtitle);
              const hasSold = activeSoldCount != null;
              if (!hasSubtitle && !hasSold) return null;
              return (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  {hasSubtitle ? (
                    <p className="text-lg text-gray-600">{t.subtitle}</p>
                  ) : (
                    <span />
                  )}
                  {hasSold && (
                    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-200">
                      {SOLD_LABELS[locale] ?? SOLD_LABELS.en}:{" "}
                      {new Intl.NumberFormat(NUMBER_LOCALE_MAP[locale] ?? "en-US").format(activeSoldCount!)}
                    </span>
                  )}
                </div>
              );
            })()}
          </div>

          {/* Pricing */}
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
            {billingRate != null && (
              <div className="bg-gradient-to-br from-indigo-50 via-white to-purple-50 px-5 py-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-indigo-500">{monthlyFeeStartLabel ?? pl.monthlyFee}</p>
                {hasBillingPromo ? (
                  <div className="mt-2">
                    <div className="flex items-baseline gap-3">
                      <span className="text-3xl font-extrabold text-indigo-700">{formatPrice(promoBillingRate!)}</span>
                      <span className="text-lg text-gray-400 line-through">{formatPrice(billingRate)}</span>
                      {billingRate > 0 && <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-600">-{Math.round((1 - promoBillingRate! / billingRate) * 100)}%</span>}
                    </div>
                    {promoBillingEnd && <p className="mt-1 text-sm italic text-indigo-600/80">{formatLifetimePromo(promoBillingEnd, locale)}</p>}
                  </div>
                ) : (
                  <span className="mt-2 block text-3xl font-extrabold text-gray-900">{formatPrice(billingRate)}</span>
                )}
              </div>
            )}
            {billingRate != null && (sellingPrice != null || nextBillingDate) && <div className="border-t border-gray-200" />}
            {(sellingPrice != null || nextBillingDate) && (
              <div className="grid gap-px bg-gray-200">
                {sellingPrice != null && (
                  <div className="bg-white px-5 py-4">
                    <p className="text-[11px] font-semibold uppercase tracking-widest text-gray-400">{pl.firstMonthFee}</p>
                    {hasSellingPromo ? (
                      <div className="mt-1.5">
                        <div className="flex items-baseline gap-2">
                          <span className="text-xl font-bold text-red-600">{formatPrice(promoSellingPrice!)}</span>
                          <span className="text-sm text-gray-400 line-through">{formatPrice(sellingPrice)}</span>
                          {sellingPrice > 0 && <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-600">-{Math.round((1 - promoSellingPrice! / sellingPrice) * 100)}%</span>}
                        </div>
                        {promoSellingEnd && <p className="mt-0.5 text-xs text-green-600">{pl.promoUntil} {formatLocalDate(promoSellingEnd, locale)}</p>}
                      </div>
                    ) : (
                      <span className="mt-1.5 block text-xl font-bold text-gray-900">{formatPrice(sellingPrice)}</span>
                    )}
                    {activeOutright && activeSavings != null && (
                      activeSavings > 0 ? (
                        <p className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                          <span>✓</span>
                          <span>{durationLabel.save} {formatPrice(activeSavings)} {durationLabel.vsMonthly}</span>
                        </p>
                      ) : activeSavings < 0 ? (
                        <p className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700">
                          <span>!</span>
                          <span>{durationLabel.extra} {formatPrice(Math.abs(activeSavings))} {durationLabel.vsMonthly}</span>
                        </p>
                      ) : null
                    )}
                  </div>
                )}
                {nextBillingDate && (() => {
                  const parts = nextBillingDate.split("/");
                  const billingMonth = parts.length >= 2 ? parseInt(parts[1], 10) : null;
                  const usageMonth = billingMonth != null && !Number.isNaN(billingMonth) ? String(billingMonth === 12 ? 1 : billingMonth + 1).padStart(2, "0") : null;
                  const parsedDate = parts.length === 3
                    ? new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10))
                    : null;
                  const formattedDate = parsedDate && !Number.isNaN(parsedDate.getTime())
                    ? formatLocalDate(parsedDate, locale)
                    : nextBillingDate;
                  return (
                    <div className="bg-white px-5 py-4">
                      <p className="text-[11px] font-semibold uppercase tracking-widest text-gray-400">{pl.nextBillingDate}</p>
                      <span className="mt-1.5 block text-xl font-bold text-gray-900">{formattedDate}</span>
                      {usageMonth && <p className="mt-1 text-xs text-gray-500">{pl.billingForMonth.replace("{month}", usageMonth)}</p>}
                    </div>
                  );
                })()}
              </div>
            )}
            {buybackPrice != null && buybackPrice > 0 && (
              <div className="border-t border-gray-200 bg-gradient-to-r from-emerald-50 to-teal-50 px-5 py-3">
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-emerald-500 text-[11px] font-bold text-white">↩</span>
                  <p className="text-sm font-medium leading-snug text-emerald-900">{pl.buybackPerk.replace("{amount}", formatPrice(buybackPrice))}</p>
                </div>
              </div>
            )}
            {hasOutrightSkus && (
              <div className="border-t border-gray-200 bg-gradient-to-br from-slate-50 to-gray-50 px-5 py-4">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-widest text-gray-500">{durationLabel.title}</p>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedOutright(null)}
                    className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-lg border-2 px-2 py-2 text-center text-xs font-semibold leading-tight transition-all ${
                      selectedOutright === null
                        ? "border-indigo-500 bg-indigo-50 text-indigo-700 shadow-sm"
                        : "border-gray-200 bg-white text-gray-700 hover:border-indigo-300 hover:bg-indigo-50/30"
                    }`}
                  >
                    <span>{durationLabel.monthly}</span>
                  </button>
                  {outrightSkus.map((o, idx) => {
                    const isSelected = selectedOutright === idx;
                    const unitLabel = durationLabel[o.durationUnit];
                    const savings = calculateSavings(o);
                    return (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => setSelectedOutright(idx)}
                        className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-lg border-2 px-2 py-2 text-center text-sm font-semibold leading-tight transition-all ${
                          isSelected
                            ? "border-indigo-500 bg-indigo-50 text-indigo-700 shadow-sm"
                            : "border-gray-200 bg-white text-gray-700 hover:border-indigo-300 hover:bg-indigo-50/30"
                        }`}
                      >
                        <span>{o.duration} {unitLabel}</span>
                        {savings != null && savings > 0 && (
                          <span className="text-[10px] font-semibold leading-tight text-emerald-600">
                            -{formatPrice(savings)}
                          </span>
                        )}
                        {savings != null && savings < 0 && (
                          <span className="text-[10px] font-semibold leading-tight text-amber-600">
                            +{formatPrice(Math.abs(savings))}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            <div className="border-t border-gray-200 bg-gradient-to-r from-amber-50 to-orange-50 px-5 py-3">
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-amber-400 text-[11px] font-bold text-white">★</span>
                <p className="text-sm font-medium leading-snug text-amber-900">{pl.freeShippingPerk}</p>
              </div>
            </div>
          </div>

          <AddToCartButton
            product={{
              type: "sim",
              productId: product.id,
              slug: product.slug,
              // Distinguish each outright plan as its own cart line so adding a
              // different plan of the same SIM doesn't merge into the first one.
              variantId: activeOutright?.id ?? undefined,
              variantName: activeOutright
                ? `${activeOutright.duration} ${durationLabel[activeOutright.durationUnit]}`
                : undefined,
              name: activeOutright
                ? `${t.name} - ${activeOutright.duration} ${durationLabel[activeOutright.durationUnit]}`
                : t.name,
              imageUrl: product.media.find((m) => m.type === "IMAGE")?.url ?? "",
              provider: product.provider,
              group: product.group,
              dataCapacity: product.dataCapacity,
              validityDays: product.validityDays,
              unitPrice: hasSellingPromo ? promoSellingPrice! : sellingPrice ?? 0,
              monthlyRate: hasBillingPromo ? promoBillingRate! : billingRate,
              nextBillingDate: nextBillingDate,
            }}
          />

          {t.description && (
            <div className="relative">
              <div className={`prose prose-sm max-w-none text-gray-700 prose-a:text-blue-600 prose-a:underline overflow-hidden transition-all duration-300 ${descExpanded ? "" : "max-h-40"}`} dangerouslySetInnerHTML={{ __html: t.description }} />
              {!descExpanded && <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-white to-transparent" />}
              <div className="flex justify-center">
                <button type="button" onClick={() => setDescExpanded(!descExpanded)} className="mt-2 flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-800 transition-colors">
                  {descExpanded ? (<>{expandLabel.less}<svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" /></svg></>) : (<>{expandLabel.more}<svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg></>)}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {product.infoSections.length > 0 && (
        <div className="space-y-2 lg:hidden">
          <h2 className="text-xl font-semibold text-gray-900">{pt("additionalInfo")}</h2>
          <InfoAccordion sections={product.infoSections} openInfo={openInfo} setOpenInfo={setOpenInfo} infoExpanded={infoExpanded} setInfoExpanded={setInfoExpanded} expandLabel={expandLabel} />
        </div>
      )}

      {relatedProducts.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-semibold text-gray-900">{pt("relatedProducts")}</h2>
            <div className="h-px flex-1 bg-gray-200" />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5 lg:gap-5">
            {relatedProducts.map((p) => {
              const pt = p.translations[0] ?? { name: p.slug, subtitle: "" };
              const thumb = getThumb(p);
              const promo = itemHasBillingPromo(p);
              const discount = promo && p.billingRate! > 0 ? Math.round((1 - p.promoBillingRate! / p.billingRate!) * 100) : 0;
              return (
                <Link key={p.id} href={`/${locale}/sim-the/${p.slug}`} className="group overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:border-purple-300 hover:ring-2 hover:ring-purple-100">
                  <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
                    {thumb ? (/* eslint-disable-next-line @next/next/no-img-element */<img src={thumb} alt={pt.name} className="h-full w-full object-cover transition group-hover:scale-105" />) : (<div className="flex h-full items-center justify-center text-sm text-gray-400">No image</div>)}
                    {promo && <span className="absolute left-0 top-2 rounded-r-full bg-red-500 px-2 py-0.5 text-[10px] font-bold text-white shadow-sm lg:text-[9px]">SALE</span>}
                  </div>
                  <div className="p-3 lg:p-2.5">
                    <div className="mb-1.5 flex flex-wrap items-center gap-1">
                      <span className="rounded bg-purple-50 px-1.5 py-0.5 text-[10px] font-medium text-purple-700 lg:text-[9px]">{p.provider}</span>
                      <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700 lg:text-[9px]">{p.dataCapacity || p.group}</span>
                      <span className="text-[10px] text-gray-400 lg:text-[9px]">{p.validityDays}d</span>
                    </div>
                    <h3 className="text-sm font-semibold leading-snug text-gray-900 lg:text-xs">{pt.name}</h3>
                    {p.billingRate != null && (
                      <div className="mt-2">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-indigo-500 lg:text-[9px]">{pl.monthlyShort}</p>
                        <div className="mt-0.5 flex flex-wrap items-baseline gap-1.5">
                          {promo ? (<><span className="text-base font-bold text-indigo-700 lg:text-sm">{formatPrice(p.promoBillingRate!)}</span><span className="text-xs text-gray-400 line-through lg:text-[11px]">{formatPrice(p.billingRate)}</span>{discount > 0 && <span className="rounded bg-red-100 px-1 py-0.5 text-[10px] font-semibold text-red-600 lg:text-[9px]">-{discount}%</span>}</>) : (<span className="text-base font-bold text-gray-900 lg:text-sm">{formatPrice(p.billingRate)}</span>)}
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

function InfoAccordion({ sections, openInfo, setOpenInfo, infoExpanded, setInfoExpanded, expandLabel }: {
  sections: InfoSection[];
  openInfo: number | null;
  setOpenInfo: (v: number | null) => void;
  infoExpanded: boolean;
  setInfoExpanded: (v: boolean) => void;
  expandLabel: { more: string; less: string };
}) {
  return (
    <div className="divide-y divide-gray-200 rounded-xl border border-gray-200 bg-white">
      {sections.map((section, idx) => {
        const st = section.translations[0] ?? { title: `Section ${idx + 1}`, description: "" };
        const isOpen = openInfo === idx;
        return (
          <div key={idx}>
            <button type="button" onClick={() => setOpenInfo(isOpen ? null : idx)} className="flex w-full items-center justify-between px-5 py-4 text-left">
              <span className="font-medium text-gray-900">{st.title}</span>
              <svg className={`ml-2 h-5 w-5 text-gray-400 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
            </button>
            {isOpen && (
              <div className="relative px-5 pb-4">
                <div className={`prose prose-sm max-w-none text-gray-600 prose-a:text-blue-600 prose-a:underline overflow-hidden transition-all duration-300 ${infoExpanded ? "" : "max-h-48"}`} dangerouslySetInnerHTML={{ __html: st.description }} />
                {!infoExpanded && <div className="pointer-events-none absolute bottom-4 left-0 right-0 h-16 bg-gradient-to-t from-white to-transparent" />}
                <div className="flex justify-center">
                  <button type="button" onClick={() => setInfoExpanded(!infoExpanded)} className="mt-2 flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-800 transition-colors">
                    {infoExpanded ? (<>{expandLabel.less}<svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" /></svg></>) : (<>{expandLabel.more}<svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg></>)}
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
