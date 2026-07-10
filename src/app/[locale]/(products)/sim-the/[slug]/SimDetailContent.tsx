"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Check, CornerUpLeft, Smartphone } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import StructuredData from "@/components/seo/StructuredData";
import { getPricingLabels, formatLifetimePromo, formatLocalDate } from "@/lib/pricing-labels";
import { SOLD_LABELS, NUMBER_LOCALE_MAP } from "@/lib/sold-labels";
import { useCartStore } from "@/lib/cart-store";
import { useCartDrawer } from "@/components/cart/CartProvider";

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
  const pages = useTranslations("Pages");
  const common = useTranslations("Common");
  const [activeImage, setActiveImage] = useState(0);
  const [openInfo, setOpenInfo] = useState<number | null>(0);
  const [infoExpanded, setInfoExpanded] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);
  const [selectedOutright, setSelectedOutright] = useState<number | null>(null);
  const [added, setAdded] = useState(false);
  const addItem = useCartStore((s) => s.addItem);
  const { setOpen: setCartOpen } = useCartDrawer();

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
      <div className="py-16 text-center">
        <p className="text-sm text-ink-3">{pt("productNotFound")}</p>
        <button
          type="button"
          onClick={() => router.back()}
          className="mt-4 text-sm font-semibold text-accent hover:underline"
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
  const hasAnyPromo = hasSellingPromo || hasBillingPromo;

  const activeSoldCount = activeOutright?.soldCount ?? product.soldCount ?? null;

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

  const formatCount = (n: number) =>
    new Intl.NumberFormat(NUMBER_LOCALE_MAP[locale] ?? "en-US").format(n);

  // Cart payload for both CTAs — identical to the previous AddToCartButton
  // payload so cart lines/plan selection behave exactly the same.
  const cartPayload = {
    type: "sim" as const,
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
  };

  const handleAddToCart = () => {
    addItem(cartPayload);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
    setCartOpen(true);
  };

  const handleBuyNow = () => {
    addItem(cartPayload);
    router.push(`/${locale}/gio-hang`);
  };

  const getThumb = (p: SimDetailProduct) => p.media.find((m) => m.type === "IMAGE")?.url;
  const itemHasBillingPromo = (p: SimDetailProduct) =>
    p.promoBillingRate != null && p.billingRate != null;

  const specRows: { label: string; value: string }[] = [
    { label: pages("simFilterCarrier"), value: product.provider },
    { label: pages("simSpecSimType"), value: GROUP_LABELS[product.group] ?? product.group },
    { label: pages("simSpecCapacity"), value: product.dataCapacity || "—" },
    { label: pages("simSpecCycle"), value: `${product.validityDays} ${durationLabel.DAY}` },
    {
      label: pages("simSpecCalls"),
      value: product.group === "DATA_VOICE" ? pages("simSpecCallsYes") : pages("simSpecCallsNo"),
    },
    { label: pages("simSpecThrottle"), value: pages("simSpecThrottleValue") },
    { label: pages("simSpecCompat"), value: pages("simSpecCompatValue") },
    { label: pages("simSpecCoverage"), value: pages("simSpecCoverageValue") },
  ];

  const statCards = [
    {
      value: product.dataCapacity || (GROUP_LABELS[product.group] ?? product.group),
      label: pages("simSpecCapacity"),
    },
    { value: product.provider, label: pages("simFilterCarrier") },
    { value: `${product.validityDays}d`, label: pages("simSpecCycle") },
  ];

  return (
    <section>
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 font-mono text-[11.5px] text-[#A6AEBB]">
        <Link href={`/${locale}`} className="transition-colors hover:text-ink-2">
          {nav("home")}
        </Link>
        <span>/</span>
        <Link href={`/${locale}/sim-the`} className="transition-colors hover:text-ink-2">
          {nav("sim")}
        </Link>
        <span>/</span>
        <span className="line-clamp-1 text-ink-2">{t.name}</span>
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

      {/* Visual + buy box */}
      <div className="mt-7 grid items-start gap-8 lg:grid-cols-[1.1fr_.9fr] lg:gap-12">
        {/* Left: gallery + stats (sticky on desktop) */}
        <div className="lg:sticky lg:top-24">
          {galleryItems.length > 0 ? (
            <>
              <div className="group/gallery relative overflow-hidden rounded-[24px] border border-[#ECEEF2] bg-[repeating-linear-gradient(135deg,#F1F4F8_0_13px,#F7F9FC_13px_26px)]">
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
                <span
                  className={`absolute left-4 top-4 z-10 rounded-lg px-2.5 py-1 font-mono text-[11px] font-semibold tracking-[.04em] text-white ${
                    hasAnyPromo ? "bg-accent" : "bg-[#0B0F1A]"
                  }`}
                >
                  {hasAnyPromo ? common("sale") : common("bestSeller")}
                </span>
                {galleryItems.length > 1 && (
                  <>
                    <button type="button" onClick={() => setActiveImage((prev) => (prev === 0 ? galleryItems.length - 1 : prev - 1))} className="absolute left-3 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#ECEEF2] bg-white/90 text-ink-2 opacity-0 backdrop-blur-sm transition-all hover:bg-white hover:text-ink group-hover/gallery:opacity-100" aria-label="Previous">
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
                    </button>
                    <button type="button" onClick={() => setActiveImage((prev) => (prev === galleryItems.length - 1 ? 0 : prev + 1))} className="absolute right-3 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#ECEEF2] bg-white/90 text-ink-2 opacity-0 backdrop-blur-sm transition-all hover:bg-white hover:text-ink group-hover/gallery:opacity-100" aria-label="Next">
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
                    </button>
                    <div className="absolute bottom-3 left-1/2 z-10 -translate-x-1/2 rounded-badge bg-[#0B0F1A]/60 px-2.5 py-0.5 font-mono text-[11px] font-medium text-white backdrop-blur-sm">{activeImage + 1} / {galleryItems.length}</div>
                  </>
                )}
              </div>
              {galleryItems.length > 1 && (
                <div className="mt-3 flex gap-2 overflow-x-auto">
                  {galleryItems.map((item, idx) => (
                    <button key={idx} type="button" onClick={() => setActiveImage(idx)} className={`relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-[10px] border-2 transition-colors ${activeImage === idx ? "border-accent" : "border-transparent hover:border-line"}`}>
                      {item.type === "VIDEO" ? (
                        <>
                          {isYouTubeUrl(item.url) ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img src={`https://img.youtube.com/vi/${(() => { try { const u = new URL(item.url); if (u.hostname.includes("youtube.com")) { if (u.pathname.startsWith("/shorts/")) return u.pathname.split("/shorts/")[1]?.split("/")[0] ?? ""; return u.searchParams.get("v") ?? ""; } if (u.hostname === "youtu.be") return u.pathname.slice(1).split("/")[0]; return ""; } catch { return ""; } })()}/mqdefault.jpg`} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-[#F1F4F8]"><svg className="h-6 w-6 text-ink-3" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg></div>
                          )}
                          <div className="absolute inset-0 flex items-center justify-center bg-[#0B0F1A]/30"><svg className="h-5 w-5 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg></div>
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
            <div className="flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-[24px] border border-[#ECEEF2] bg-[repeating-linear-gradient(135deg,#F1F4F8_0_13px,#F7F9FC_13px_26px)]">
              <Smartphone className="h-24 w-24 text-[#C2CAD6]" strokeWidth={1.2} />
            </div>
          )}

          {/* Stat cards */}
          <div className="mt-[18px] grid grid-cols-3 gap-3.5">
            {statCards.map((s, i) => (
              <div key={i} className="rounded-2xl border border-[#ECEEF2] bg-white p-4 text-center">
                <div className="break-words text-base font-semibold tracking-[-.02em] text-ink sm:text-xl">{s.value}</div>
                <div className="mt-1 font-mono text-[10px] text-[#8A93A3]">{s.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: product info */}
        <div>
          {/* Tag chips */}
          <div className="flex flex-wrap gap-[7px]">
            <Link
              href={`/${locale}/sim-the?provider=${product.provider}`}
              className="rounded-md bg-accent/[.08] px-[9px] py-1 font-mono text-[10.5px] font-semibold tracking-[.04em] text-accent transition-colors hover:bg-accent/15"
            >
              {product.provider}
            </Link>
            <Link
              href={`/${locale}/sim-the?group=${product.group}`}
              className="rounded-md bg-[#F2F4F7] px-[9px] py-1 font-mono text-[10.5px] font-medium text-ink-2 transition-colors hover:bg-[#E9ECF1]"
            >
              {GROUP_LABELS[product.group] ?? product.group}
            </Link>
            {product.dataCapacity && (
              <Link
                href={`/${locale}/sim-the?dataCapacity=${encodeURIComponent(product.dataCapacity)}`}
                className="rounded-md bg-[#F2F4F7] px-[9px] py-1 font-mono text-[10.5px] font-medium text-ink-2 transition-colors hover:bg-[#E9ECF1]"
              >
                {product.dataCapacity}
              </Link>
            )}
            <span className="rounded-md bg-[#F2F4F7] px-[9px] py-1 font-mono text-[10.5px] font-medium text-ink-2">
              {product.validityDays} {durationLabel.DAY}
            </span>
          </div>

          <h1 className="mt-3.5 text-[26px] font-semibold leading-[1.15] tracking-[-.025em] text-ink sm:text-[32px]">
            {t.name}
          </h1>
          {t.subtitle && <p className="mt-2 text-sm leading-[1.5] text-ink-2">{t.subtitle}</p>}
          <div className="mt-2.5 flex items-center gap-3">
            <span className="text-[13px] text-ink-2">
              <span className="text-accent">★</span> 4.8
            </span>
            {activeSoldCount != null && (
              <>
                <span className="h-[3px] w-[3px] rounded-full bg-[#CBD2DD]" />
                <span className="font-mono text-xs text-[#8A93A3]">
                  {SOLD_LABELS[locale] ?? SOLD_LABELS.en}: {formatCount(activeSoldCount)}
                </span>
              </>
            )}
          </div>

          {/* Pricing card — hidden entirely when SQL Server pricing is unavailable */}
          {(billingRate != null || sellingPrice != null) && (
          <div className="mt-[22px] overflow-hidden rounded-card border border-[#ECEEF2] bg-white">
            {billingRate != null && (
              <div className="flex items-start justify-between gap-3 px-5 py-[18px]">
                <div className="flex-1">
                  <div className="font-mono text-[10.5px] uppercase tracking-[.04em] text-[#9AA3B2]">
                    {monthlyFeeStartLabel ?? pl.monthlyFee}
                  </div>
                  <div className="mt-[7px] flex flex-wrap items-baseline gap-2">
                    <span className="text-[26px] font-semibold tracking-[-.02em] text-ink">
                      {formatPrice(hasBillingPromo ? promoBillingRate! : billingRate)}
                    </span>
                    {hasBillingPromo && (
                      <span className="text-[13px] text-[#A6AEBB] line-through">{formatPrice(billingRate)}</span>
                    )}
                  </div>
                  {hasBillingPromo && promoBillingEnd && (
                    <div className="mt-[5px] text-xs leading-[1.45] text-[#697186]">
                      {formatLifetimePromo(promoBillingEnd, locale)}
                    </div>
                  )}
                </div>
                {hasBillingPromo && billingRate > 0 && (
                  <span className="rounded-[7px] bg-accent/[.09] px-[9px] py-1 font-mono text-xs font-semibold text-accent">
                    -{Math.round((1 - promoBillingRate! / billingRate) * 100)}%
                  </span>
                )}
              </div>
            )}
            {sellingPrice != null && (
              <div
                className={`flex items-start justify-between gap-3 px-5 py-[18px] ${
                  billingRate != null ? "border-t border-line-soft" : ""
                }`}
              >
                <div className="flex-1">
                  <div className="font-mono text-[10.5px] uppercase tracking-[.04em] text-[#9AA3B2]">
                    {pl.firstMonthFee}
                  </div>
                  <div className="mt-[7px] flex flex-wrap items-baseline gap-2">
                    <span className="text-[26px] font-semibold tracking-[-.02em] text-ink">
                      {formatPrice(hasSellingPromo ? promoSellingPrice! : sellingPrice)}
                    </span>
                    {hasSellingPromo && (
                      <span className="text-[13px] text-[#A6AEBB] line-through">{formatPrice(sellingPrice)}</span>
                    )}
                  </div>
                  {hasSellingPromo && promoSellingEnd && (
                    <div className="mt-[5px] text-xs leading-[1.45] text-[#697186]">
                      {pl.promoUntil} {formatLocalDate(promoSellingEnd, locale)}
                    </div>
                  )}
                  {activeOutright && activeSavings != null && activeSavings > 0 && (
                    <p className="mt-2 inline-flex items-center gap-1 rounded-md bg-ok/10 px-2 py-0.5 font-mono text-xs font-semibold text-ok">
                      ✓ {durationLabel.save} {formatPrice(activeSavings)} {durationLabel.vsMonthly}
                    </p>
                  )}
                  {activeOutright && activeSavings != null && activeSavings < 0 && (
                    <p className="mt-2 inline-flex items-center gap-1 rounded-md bg-warn/10 px-2 py-0.5 font-mono text-xs font-semibold text-warn">
                      ! {durationLabel.extra} {formatPrice(Math.abs(activeSavings))} {durationLabel.vsMonthly}
                    </p>
                  )}
                </div>
                {hasSellingPromo && sellingPrice > 0 && (
                  <span className="rounded-[7px] bg-accent/[.09] px-[9px] py-1 font-mono text-xs font-semibold text-accent">
                    -{Math.round((1 - promoSellingPrice! / sellingPrice) * 100)}%
                  </span>
                )}
              </div>
            )}
            {nextBillingDate &&
              (() => {
                const parts = nextBillingDate.split("/");
                const billingMonth = parts.length >= 2 ? parseInt(parts[1], 10) : null;
                const usageMonth =
                  billingMonth != null && !Number.isNaN(billingMonth)
                    ? String(billingMonth === 12 ? 1 : billingMonth + 1).padStart(2, "0")
                    : null;
                const parsedDate =
                  parts.length === 3
                    ? new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10))
                    : null;
                const formattedDate =
                  parsedDate && !Number.isNaN(parsedDate.getTime())
                    ? formatLocalDate(parsedDate, locale)
                    : nextBillingDate;
                return (
                  <div className="border-t border-line-soft bg-[#FAFBFC] px-5 py-4">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[13px] text-ink-2">{pl.nextBillingDate}</span>
                      <span className="font-mono text-[13px] font-semibold text-ink">{formattedDate}</span>
                    </div>
                    {usageMonth && (
                      <div className="mt-1 text-[11.5px] text-[#8A93A3]">
                        {pl.billingForMonth.replace("{month}", usageMonth)}
                      </div>
                    )}
                  </div>
                );
              })()}
          </div>
          )}

          {/* Buyback support */}
          {buybackPrice != null && buybackPrice > 0 && (
            <div className="mt-3 flex items-start gap-[9px]">
              <CornerUpLeft className="mt-[1px] h-4 w-4 flex-shrink-0 text-accent" strokeWidth={1.8} />
              <span className="text-[12.5px] leading-[1.5] text-[#697186]">
                {pl.buybackPerk.replace("{amount}", formatPrice(buybackPrice))}
              </span>
            </div>
          )}

          {/* Plan picker */}
          {hasOutrightSkus && (
            <div className="mt-6">
              <div className="font-mono text-[11px] uppercase tracking-[.08em] text-[#9AA3B2]">
                {durationLabel.title}
              </div>
              <div className="mt-3 grid grid-cols-3 gap-[9px]">
                <button
                  type="button"
                  onClick={() => setSelectedOutright(null)}
                  className={`rounded-[12px] px-2 py-[11px] text-center text-[13.5px] leading-tight transition-colors ${
                    selectedOutright === null
                      ? "border-[1.4px] border-accent font-semibold text-accent"
                      : "border border-line font-medium text-ink-2 hover:border-ink"
                  }`}
                >
                  {durationLabel.monthly}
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
                      className={`relative rounded-[12px] px-2 py-[11px] text-center text-[13.5px] leading-tight transition-colors ${
                        isSelected
                          ? "border-[1.4px] border-accent font-semibold text-accent"
                          : "border border-line font-medium text-ink-2 hover:border-ink"
                      }`}
                    >
                      {o.duration} {unitLabel}
                      {savings != null && savings > 0 && (
                        <span className="absolute -right-1.5 -top-2.5 rounded-md bg-[#0B0F1A] px-1.5 py-[2px] font-mono text-[9.5px] font-semibold text-white">
                          −{formatPrice(savings)}
                        </span>
                      )}
                      {savings != null && savings < 0 && (
                        <span className="absolute -right-1.5 -top-2.5 rounded-md bg-warn px-1.5 py-[2px] font-mono text-[9.5px] font-semibold text-white">
                          +{formatPrice(Math.abs(savings))}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Perk */}
          <div className="mt-3 flex items-start gap-2 rounded-[12px] border border-accent/[.14] bg-accent/5 px-3.5 py-3">
            <span className="text-sm leading-[1.3] text-accent">★</span>
            <span className="text-[12.5px] leading-[1.5] text-[#3F4754]">{pl.freeShippingPerk}</span>
          </div>

          {/* CTA */}
          <div className="mt-6 flex gap-3">
            <button
              type="button"
              onClick={handleAddToCart}
              className="flex flex-1 items-center justify-center gap-2 rounded-[13px] border border-[#E2E5EA] bg-white p-4 text-[15px] font-semibold text-ink transition-colors hover:border-ink"
            >
              {added ? (
                <>
                  <Check className="h-[18px] w-[18px] text-ok" strokeWidth={2} />
                  {pt("addedToCart")}
                </>
              ) : (
                pt("addToCart")
              )}
            </button>
            <button
              type="button"
              onClick={handleBuyNow}
              className="flex flex-1 items-center justify-center gap-2 rounded-[13px] bg-accent p-4 text-[15px] font-semibold text-white transition-all duration-200 hover:-translate-y-[1px] hover:bg-accent-dark"
            >
              {pt("buyNow")}
              <span className="text-base leading-none">→</span>
            </button>
          </div>

          {/* Description */}
          {t.description && (
            <div className="relative mt-6">
              <div
                className={`prose prose-sm max-w-none overflow-hidden text-[#3F4754] transition-all duration-300 prose-a:text-accent prose-a:underline ${descExpanded ? "" : "max-h-40"}`}
                dangerouslySetInnerHTML={{ __html: t.description }}
              />
              {!descExpanded && <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-white to-transparent" />}
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => setDescExpanded(!descExpanded)}
                  className="mt-2 flex items-center gap-1 text-sm font-semibold text-accent transition-colors hover:text-accent-dark"
                >
                  {descExpanded ? (
                    <>
                      {expandLabel.less}
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" /></svg>
                    </>
                  ) : (
                    <>
                      {expandLabel.more}
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Specs + activation guide */}
      <div className="mt-16 grid items-start gap-12 lg:grid-cols-[1.1fr_.9fr]">
        <div>
          <h2 className="text-2xl font-semibold tracking-[-.02em] text-ink">{pt("specs")}</h2>
          <div className="mt-5 overflow-hidden rounded-[18px] border border-[#ECEEF2] bg-white">
            {specRows.map((row, i) => (
              <div
                key={i}
                className={`flex justify-between gap-3.5 px-5 py-[15px] ${i > 0 ? "border-t border-[#F4F5F8]" : ""}`}
              >
                <span className="text-sm text-[#8A93A3]">{row.label}</span>
                <span className="text-right text-sm font-medium text-ink">{row.value}</span>
              </div>
            ))}
          </div>
        </div>
        <div>
          <h2 className="text-2xl font-semibold tracking-[-.02em] text-ink">{pages("simHowTitle")}</h2>
          <div className="mt-5 flex flex-col gap-3">
            {[pages("simHowStep1"), pages("simHowStep2"), pages("simHowStep3")].map((step, i) => (
              <div key={i} className="flex items-center gap-[13px] rounded-[14px] border border-[#ECEEF2] bg-white px-[18px] py-4">
                <span className="flex h-[26px] w-[26px] flex-shrink-0 items-center justify-center rounded-full bg-accent/[.09] font-mono text-[13px] font-semibold text-accent">
                  {i + 1}
                </span>
                <span className="text-sm leading-[1.5] text-[#3F4754]">{step}</span>
              </div>
            ))}
          </div>
          <div className="mt-[18px] flex flex-col gap-[11px] rounded-2xl border border-accent/[.14] bg-accent/5 p-5">
            {[pages("simFeat1"), pages("simFeat2"), pages("simFeat3")].map((feat, i) => (
              <div key={i} className="flex items-start gap-2.5">
                <Check className="mt-[1px] h-[17px] w-[17px] flex-shrink-0 text-accent" strokeWidth={2} />
                <span className="text-[13.5px] leading-[1.5] text-[#3F4754]">{feat}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Additional info */}
      {product.infoSections.length > 0 && (
        <div className="mt-16">
          <h2 className="text-2xl font-semibold tracking-[-.02em] text-ink">{pt("additionalInfo")}</h2>
          <div className="mt-5">
            <InfoAccordion
              sections={product.infoSections}
              openInfo={openInfo}
              setOpenInfo={setOpenInfo}
              infoExpanded={infoExpanded}
              setInfoExpanded={setInfoExpanded}
              expandLabel={expandLabel}
            />
          </div>
        </div>
      )}

      {/* Related products */}
      {relatedProducts.length > 0 && (
        <div className="mt-16">
          <h2 className="text-[26px] font-semibold tracking-[-.02em] text-ink">{pt("relatedProducts")}</h2>
          <div className="mt-7 grid gap-[22px] sm:grid-cols-2 lg:grid-cols-4">
            {relatedProducts.slice(0, 4).map((p) => {
              const rt = p.translations[0] ?? { name: p.slug, subtitle: "" };
              const thumb = getThumb(p);
              const promo = itemHasBillingPromo(p);
              return (
                <Link
                  key={p.id}
                  href={`/${locale}/sim-the/${p.slug}`}
                  className="group flex flex-col overflow-hidden rounded-card border border-[#ECEEF2] bg-white transition-all duration-200 hover:-translate-y-[3px] hover:border-accent/40 hover:shadow-[0_18px_36px_-22px_rgba(16,24,40,.3)]"
                >
                  <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-[repeating-linear-gradient(135deg,#F1F4F8_0_10px,#F7F9FC_10px_20px)]">
                    {thumb ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={thumb} alt={rt.name} className="h-full w-full object-cover" />
                    ) : (
                      <Smartphone className="h-[42px] w-[42px] text-[#C2CAD6]" strokeWidth={1.3} />
                    )}
                    <span className="absolute bottom-[11px] right-[11px] rounded-md bg-white/[.88] px-[7px] py-[3px] font-mono text-[9.5px] font-medium text-ink-2">
                      {p.dataCapacity || p.group}
                    </span>
                  </div>
                  <div className="p-4">
                    <span className="font-mono text-[9.5px] uppercase tracking-[.05em] text-accent">{p.provider}</span>
                    <h3 className="mt-[7px] text-sm font-semibold leading-[1.3] text-ink">{rt.name}</h3>
                    {p.billingRate != null && (
                      <div className="mt-[11px] flex flex-wrap items-baseline gap-[5px]">
                        {promo ? (
                          <>
                            <span className="text-[17px] font-semibold tracking-[-.02em] text-ink">
                              {formatPrice(p.promoBillingRate!)}
                            </span>
                            <span className="text-[11px] text-[#A6AEBB]">{common("perMonth")}</span>
                            <span className="text-[11px] text-[#A6AEBB] line-through">{formatPrice(p.billingRate)}</span>
                          </>
                        ) : (
                          <>
                            <span className="text-[17px] font-semibold tracking-[-.02em] text-ink">
                              {formatPrice(p.billingRate)}
                            </span>
                            <span className="text-[11px] text-[#A6AEBB]">{common("perMonth")}</span>
                          </>
                        )}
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
    <div className="divide-y divide-[#F4F5F8] overflow-hidden rounded-[18px] border border-[#ECEEF2] bg-white">
      {sections.map((section, idx) => {
        const st = section.translations[0] ?? { title: `Section ${idx + 1}`, description: "" };
        const isOpen = openInfo === idx;
        return (
          <div key={idx}>
            <button type="button" onClick={() => setOpenInfo(isOpen ? null : idx)} className="flex w-full items-center justify-between px-5 py-4 text-left">
              <span className="text-[15px] font-medium text-ink">{st.title}</span>
              <svg className={`ml-2 h-5 w-5 text-[#9AA3B2] transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
            </button>
            {isOpen && (
              <div className="relative px-5 pb-4">
                <div className={`prose prose-sm max-w-none overflow-hidden text-ink-2 transition-all duration-300 prose-a:text-accent prose-a:underline ${infoExpanded ? "" : "max-h-48"}`} dangerouslySetInnerHTML={{ __html: st.description }} />
                {!infoExpanded && <div className="pointer-events-none absolute bottom-4 left-0 right-0 h-16 bg-gradient-to-t from-white to-transparent" />}
                <div className="flex justify-center">
                  <button type="button" onClick={() => setInfoExpanded(!infoExpanded)} className="mt-2 flex items-center gap-1 text-sm font-semibold text-accent transition-colors hover:text-accent-dark">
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
