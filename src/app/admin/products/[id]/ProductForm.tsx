"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  ArrowLeft,
  Plus,
  Trash2,
  ImageIcon,
  Save,
} from "lucide-react";
import { locales } from "@/i18n/routing";
import Toggle from "@/components/admin/Toggle";
import { useAdminLocale } from "@/contexts/AdminLocaleContext";

// Lazy-load the heavy TipTap editor; the form shell stays interactive while
// the editor chunk streams in.
const RichTextEditor = dynamic(
  () => import("@/components/admin/RichTextEditor"),
  { ssr: false }
);

type Category = {
  id: string;
  name: string;
  translations: { locale: string; name: string }[];
};

type MediaItem = { url: string; type: string; alt: string; sortOrder: number };
type SpecItem = { key: string; value: string };
type VariantItem = {
  name: string;
  sku: string;
  color: string;
  originalPrice: number;
  salePrice: number | string;
  stock: number;
  sortOrder: number;
};

type Translation = {
  locale: string;
  name: string;
  description: string;
  highlights: string[];
  specs: SpecItem[];
};

// Raw product as serialized by the server component.
export type ProductInitialData = {
  id: string;
  slug: string;
  sku: string | null;
  name: string;
  brand: string | null;
  categoryId: string;
  description: string | null;
  highlights: string[];
  condition: string | null;
  originalPrice: number;
  salePrice: number | null;
  status: string;
  sortOrder: number;
  showOnHome: boolean;
  translations: (Translation & { specs?: SpecItem[] | null })[];
  media: MediaItem[];
  specs: (SpecItem & { sortOrder?: number })[];
  variants: (VariantItem & { salePrice: number | null })[];
};

const emptyTranslation = (locale: string): Translation => ({
  locale,
  name: "",
  description: "",
  highlights: [""],
  specs: [],
});

function buildTranslations(data: ProductInitialData): Translation[] {
  const fallbackSpecs: SpecItem[] = (data.specs || []).map((s) => ({
    key: s.key,
    value: s.value,
  }));
  return locales.map((locale) => {
    const existing = data.translations?.find((tr) => tr.locale === locale);
    if (existing) {
      const tSpecs =
        existing.specs && Array.isArray(existing.specs) && existing.specs.length > 0
          ? existing.specs
          : locale === "vi"
            ? fallbackSpecs
            : [];
      return {
        locale,
        name: existing.name || "",
        description: existing.description || "",
        highlights:
          existing.highlights && existing.highlights.length > 0
            ? existing.highlights
            : [""],
        specs: tSpecs,
      };
    }
    if (locale === "vi") {
      return {
        locale: "vi",
        name: data.name || "",
        description: data.description || "",
        highlights: data.highlights && data.highlights.length > 0 ? data.highlights : [""],
        specs: fallbackSpecs,
      };
    }
    return emptyTranslation(locale);
  });
}

function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

const inputCls =
  "h-[42px] w-full rounded-[11px] border border-[#E2E5EA] bg-white px-3.5 text-[13.5px] focus:border-accent focus:outline-none";
const labelCls = "mb-1.5 block text-[12.5px] font-semibold text-[#3F4754]";

/** Segmented locale switcher (admin design language). */
function LocaleTabs({
  active,
  onChange,
}: {
  active: string;
  onChange: (locale: string) => void;
}) {
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-[10px] bg-[#F2F4F7] p-1">
      {locales.map((locale) => (
        <button
          key={locale}
          type="button"
          onClick={() => onChange(locale)}
          className={`rounded-[8px] px-3 py-1.5 font-mono text-[11px] font-semibold uppercase transition-colors ${
            active === locale
              ? "bg-white text-accent shadow-sm"
              : "text-ink-2 hover:text-ink"
          }`}
        >
          {locale.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

export default function ProductForm({
  initialData,
  categories,
}: {
  initialData: ProductInitialData | null;
  categories: Category[];
}) {
  const { t } = useAdminLocale();
  const router = useRouter();
  const isNew = initialData == null;
  const productId = initialData?.id ?? null;

  const conditionOptions = [
    { value: "", label: t("productEdit.conditionNone") },
    { value: "CU_DEP", label: t("productEdit.conditionCuDep") },
    { value: "TRAY_XUOC", label: t("productEdit.conditionTrayXuoc") },
    { value: "XUOC_CAN", label: t("productEdit.conditionXuocCan") },
    { value: "DA_KICH_HOAT", label: t("productEdit.conditionDaKichHoat") },
    { value: "DOI_BAO_HANH", label: t("productEdit.conditionDoiBaoHanh") },
  ];

  const [saving, setSaving] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [activeLocale, setActiveLocale] = useState("vi");

  // Form state, seeded from server-fetched data (or empty for a new product).
  const [slug, setSlug] = useState(initialData?.slug ?? "");
  const [sku, setSku] = useState(initialData?.sku ?? "");
  const [brand, setBrand] = useState(initialData?.brand ?? "");
  const [categoryId, setCategoryId] = useState(initialData?.categoryId ?? "");
  const [condition, setCondition] = useState(initialData?.condition ?? "");
  const [originalPrice, setOriginalPrice] = useState(initialData?.originalPrice ?? 0);
  const [salePrice, setSalePrice] = useState<number | string>(initialData?.salePrice ?? "");
  const [status, setStatus] = useState(initialData?.status ?? "DRAFT");
  const [sortOrder, setSortOrder] = useState(initialData?.sortOrder ?? 0);
  const [showOnHome, setShowOnHome] = useState(initialData?.showOnHome ?? true);
  const [media, setMedia] = useState<MediaItem[]>(() =>
    (initialData?.media ?? []).map((m) => ({
      url: m.url,
      type: m.type,
      alt: m.alt || "",
      sortOrder: m.sortOrder,
    }))
  );
  const [variants, setVariants] = useState<VariantItem[]>(() =>
    (initialData?.variants ?? []).map((v) => ({
      name: v.name,
      sku: v.sku || "",
      color: v.color || "",
      originalPrice: v.originalPrice,
      salePrice: v.salePrice ?? "",
      stock: v.stock,
      sortOrder: v.sortOrder,
    }))
  );
  const [translations, setTranslations] = useState<Translation[]>(() =>
    initialData ? buildTranslations(initialData) : locales.map((l) => emptyTranslation(l))
  );

  const currentT = translations.find((tr) => tr.locale === activeLocale)!;
  const viName = translations.find((tr) => tr.locale === "vi")?.name || "";

  const updateTranslation = useCallback(
    (field: keyof Translation, value: string | string[] | SpecItem[]) => {
      setTranslations((prev) =>
        prev.map((tr) =>
          tr.locale === activeLocale ? { ...tr, [field]: value } : tr,
        ),
      );
    },
    [activeLocale],
  );

  const handleSlugFromName = () => {
    if (isNew && viName) setSlug(slugify(viName));
  };

  const handleMediaUpload = async (files: FileList) => {
    setUploadingMedia(true);
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const fd = new FormData();
      fd.append("file", file);
      try {
        const res = await fetch("/api/upload", { method: "POST", body: fd });
        if (!res.ok) continue;
        const data = await res.json();
        if (data.url) {
          setMedia((prev) => [
            ...prev,
            {
              url: data.url,
              type: "IMAGE",
              alt: file.name.replace(/\.[^.]+$/, ""),
              sortOrder: prev.length,
            },
          ]);
        }
      } catch {
        /* ignore */
      }
    }
    setUploadingMedia(false);
  };

  const addVideoUrl = (url: string) => {
    if (!url.trim()) return;
    setMedia((prev) => [
      ...prev,
      { url: url.trim(), type: "VIDEO", alt: "", sortOrder: prev.length },
    ]);
  };

  async function handleSave() {
    setSaving(true);
    const filledTranslations = translations
      .filter((tr) => tr.name.trim() !== "")
      .map((tr) => ({
        locale: tr.locale,
        name: tr.name,
        description: tr.description || null,
        highlights: tr.highlights.filter(Boolean),
        specs: tr.specs.filter((s) => s.key.trim() && s.value.trim()),
      }));

    const viT = filledTranslations.find((tr) => tr.locale === "vi");
    const primaryName = viT?.name || filledTranslations[0]?.name || "";
    const primaryDesc = viT?.description || filledTranslations[0]?.description || null;
    const primaryHighlights = viT?.highlights || filledTranslations[0]?.highlights || [];

    const viSpecs =
      filledTranslations.find((tr) => tr.locale === "vi")?.specs || [];

    const payload = {
      slug,
      sku: sku || null,
      name: primaryName,
      brand: brand || null,
      categoryId,
      description: primaryDesc,
      highlights: primaryHighlights,
      condition: condition || null,
      originalPrice,
      salePrice: salePrice === "" ? null : Number(salePrice),
      status,
      sortOrder,
      showOnHome,
      translations: filledTranslations,
      media: media.map((m, i) => ({ ...m, sortOrder: i })),
      specs: viSpecs.map((s, i) => ({ key: s.key, value: s.value, sortOrder: i })),
      variants: variants.map((v, i) => ({
        ...v,
        salePrice: v.salePrice === "" ? null : Number(v.salePrice),
        sortOrder: i,
      })),
    };

    const url = productId
      ? `/api/admin/products/${productId}`
      : "/api/admin/products";
    const method = productId ? "PUT" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    setSaving(false);

    if (res.ok) {
      router.push("/admin/products");
    } else {
      const err = await res.json().catch(() => ({}));
      const fieldErrs = err.details?.fieldErrors as
        | Record<string, string[]>
        | undefined;
      const detail =
        err.details?.formErrors?.[0] ||
        (fieldErrs && Object.values(fieldErrs)[0]?.[0]);
      alert(
        t("productEdit.errorPrefix") +
          (detail || err.error || t("productEdit.cannotSave")),
      );
    }
  }

  const discountPct =
    salePrice !== "" && Number(salePrice) < originalPrice
      ? Math.round(
          ((originalPrice - Number(salePrice)) / originalPrice) * 100,
        )
      : null;

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6 flex items-center gap-3.5">
        <Link
          href="/admin/products"
          className="flex h-[34px] w-[34px] items-center justify-center rounded-[10px] border border-[#E2E5EA] bg-white text-ink-2 transition-colors hover:border-ink hover:text-ink"
        >
          <ArrowLeft size={16} strokeWidth={1.8} />
        </Link>
        <h1 className="text-2xl font-semibold tracking-[-.02em] text-[#0E1116]">
          {isNew ? t("productEdit.addProduct") : t("productEdit.editProduct")}
        </h1>
      </div>

      {/* Language Tabs */}
      <div className="mb-6">
        <LocaleTabs active={activeLocale} onChange={setActiveLocale} />
      </div>

      <div className="space-y-6">
        {/* Basic Info */}
        <section className="rounded-[18px] border border-[#ECEEF2] bg-white p-6">
          <h2 className="mb-4 text-[15px] font-semibold tracking-[-.01em] text-[#0E1116]">
            {t("productEdit.basicInfo")}
            <span className="ml-2 align-middle font-mono text-[11px] font-semibold text-accent">
              ({activeLocale.toUpperCase()})
            </span>
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className={labelCls}>
                {t("productEdit.productName")} ({activeLocale.toUpperCase()})
              </label>
              <input
                className={inputCls}
                value={currentT.name}
                onChange={(e) => updateTranslation("name", e.target.value)}
                onBlur={handleSlugFromName}
                placeholder="iPhone 14 Pro Max 256GB - Cũ Đẹp"
              />
            </div>
            {activeLocale === "vi" && (
              <>
                <div>
                  <label className={labelCls}>{t("common.slug")}</label>
                  <input
                    className={`${inputCls} font-mono text-[13px]`}
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelCls}>SKU</label>
                  <input
                    className={`${inputCls} font-mono text-[13px]`}
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelCls}>{t("productEdit.brand")}</label>
                  <input
                    className={inputCls}
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="Apple, Samsung..."
                  />
                </div>
                <div>
                  <label className={labelCls}>{t("productEdit.categoryLabel")}</label>
                  <select
                    className={inputCls}
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                  >
                    <option value="">{t("productEdit.selectCategory")}</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.translations.find((tr) => tr.locale === "vi")?.name ||
                          c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>{t("productEdit.conditionLabel")}</label>
                  <select
                    className={inputCls}
                    value={condition}
                    onChange={(e) => setCondition(e.target.value)}
                  >
                    {conditionOptions.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>{t("productEdit.statusLabel")}</label>
                  <select
                    className={inputCls}
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                  >
                    <option value="DRAFT">DRAFT</option>
                    <option value="PUBLISHED">PUBLISHED</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>{t("productEdit.orderLabel")}</label>
                  <input
                    type="number"
                    className={inputCls}
                    value={sortOrder}
                    onChange={(e) =>
                      setSortOrder(parseInt(e.target.value) || 0)
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>{t("productEdit.showOnHome")}</label>
                  <div className="flex h-[42px] items-center gap-2.5">
                    <Toggle
                      checked={showOnHome}
                      onChange={setShowOnHome}
                      aria-label={t("productEdit.showOnHome")}
                    />
                    <span className="text-[13.5px] text-ink-2">
                      {showOnHome ? t("common.on") : t("common.off")}
                    </span>
                  </div>
                </div>
              </>
            )}
          </div>
        </section>

        {/* Pricing - only on VI tab */}
        {activeLocale === "vi" && (
          <section className="rounded-[18px] border border-[#ECEEF2] bg-white p-6">
            <h2 className="mb-4 text-[15px] font-semibold tracking-[-.01em] text-[#0E1116]">
              {t("productEdit.pricing")}
            </h2>
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <label className={labelCls}>{t("productEdit.originalPrice")}</label>
                <input
                  type="number"
                  className={inputCls}
                  value={originalPrice}
                  onChange={(e) =>
                    setOriginalPrice(parseFloat(e.target.value) || 0)
                  }
                />
              </div>
              <div>
                <label className={labelCls}>{t("productEdit.salePrice")}</label>
                <input
                  type="number"
                  className={inputCls}
                  value={salePrice}
                  onChange={(e) =>
                    setSalePrice(
                      e.target.value === "" ? "" : parseFloat(e.target.value),
                    )
                  }
                  placeholder={t("productEdit.salePricePlaceholder")}
                />
              </div>
              <div className="flex items-end">
                {discountPct && (
                  <span className="rounded-[9px] bg-[#FDECEC] px-3 py-2 font-mono text-[12.5px] font-semibold text-danger">
                    {t("productEdit.discountPct")} {discountPct}%
                  </span>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Description */}
        <section className="rounded-[18px] border border-[#ECEEF2] bg-white p-6">
          <h2 className="mb-4 text-[15px] font-semibold tracking-[-.01em] text-[#0E1116]">
            {t("productEdit.descriptionSection")} ({activeLocale.toUpperCase()})
          </h2>
          <RichTextEditor
            value={currentT.description}
            onChange={(html) => updateTranslation("description", html)}
            placeholder={t("productEdit.descriptionPlaceholder")}
            minHeight="180px"
          />
        </section>

        {/* Highlights */}
        <section className="rounded-[18px] border border-[#ECEEF2] bg-white p-6">
          <h2 className="mb-4 text-[15px] font-semibold tracking-[-.01em] text-[#0E1116]">
            {t("productEdit.highlights")} ({activeLocale.toUpperCase()})
          </h2>
          <div className="space-y-2">
            {currentT.highlights.map((h, i) => (
              <div key={i} className="flex gap-2">
                <input
                  className={inputCls}
                  value={h}
                  onChange={(e) => {
                    const copy = [...currentT.highlights];
                    copy[i] = e.target.value;
                    updateTranslation("highlights", copy);
                  }}
                  placeholder={t("productEdit.featurePlaceholder")}
                />
                <button
                  onClick={() =>
                    updateTranslation(
                      "highlights",
                      currentT.highlights.filter((_, j) => j !== i),
                    )
                  }
                  className="flex h-[34px] w-[34px] items-center justify-center rounded-[9px] text-ink-3 transition-colors hover:bg-[#FDECEC] hover:text-danger"
                  type="button"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
          <button
            onClick={() =>
              updateTranslation("highlights", [...currentT.highlights, ""])
            }
            className="mt-2.5 flex items-center gap-1 text-[12.5px] font-semibold text-accent transition-colors hover:text-accent-dark"
            type="button"
          >
            <Plus className="h-4 w-4" /> {t("productEdit.addFeature")}
          </button>
        </section>

        {/* Media - only on VI tab */}
        {activeLocale === "vi" && (
          <section className="rounded-[18px] border border-[#ECEEF2] bg-white p-6">
            <h2 className="mb-4 text-[15px] font-semibold tracking-[-.01em] text-[#0E1116]">
              {t("productEdit.mediaSection")}
            </h2>

            {media.length > 0 && (
              <div className="mb-4 flex flex-wrap gap-3">
                {media.map((m, idx) => (
                  <div key={idx} className="group relative">
                    {m.type === "IMAGE" ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={m.url}
                        alt={m.alt}
                        className="h-24 w-24 rounded-[11px] border border-[#ECEEF2] object-cover"
                      />
                    ) : (
                      <div className="flex h-24 w-24 flex-col items-center justify-center rounded-[11px] border border-[#ECEEF2] bg-[#F7F9FC] font-mono text-[10.5px] font-semibold text-ink-3">
                        <span className="text-lg">▶</span>
                        VIDEO
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setMedia(media.filter((_, j) => j !== idx))
                      }
                      className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-danger text-[10px] text-white opacity-0 transition-opacity group-hover:opacity-100"
                    >
                      ×
                    </button>
                    {idx === 0 && (
                      <span className="absolute bottom-1 left-1 rounded-[5px] bg-accent px-1 py-0.5 text-[9px] font-semibold text-white">
                        {t("productEdit.primaryBadge")}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center gap-3">
              <label className="cursor-pointer rounded-[10px] border-[1.5px] border-dashed border-[#C7D6F5] bg-[#F5F8FF] px-[15px] py-[9px] text-[12.5px] font-semibold text-accent transition-colors hover:bg-[#EDF3FF]">
                <span className="flex items-center gap-2">
                  <ImageIcon size={15} strokeWidth={1.8} />
                  {t("productEdit.uploadImages")}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    const files = e.target.files;
                    if (files && files.length > 0)
                      void handleMediaUpload(files);
                    e.target.value = "";
                  }}
                />
              </label>
              {uploadingMedia && (
                <span className="text-xs text-ink-3">{t("productEdit.uploadingMedia")}</span>
              )}
            </div>

            <div className="mt-4">
              <label className={labelCls}>{t("productEdit.addVideo")}</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  className={inputCls}
                  placeholder="https://youtube.com/watch?v=..."
                  id="product-video-url-input"
                />
                <button
                  type="button"
                  className="h-[42px] whitespace-nowrap rounded-[11px] border border-[#E2E5EA] bg-white px-4 text-[13.5px] font-semibold text-ink-2 transition-colors hover:border-ink hover:text-ink"
                  onClick={() => {
                    const input = document.getElementById(
                      "product-video-url-input",
                    ) as HTMLInputElement;
                    if (input?.value) {
                      addVideoUrl(input.value);
                      input.value = "";
                    }
                  }}
                >
                  {t("common.add")}
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Specs */}
        <section className="rounded-[18px] border border-[#ECEEF2] bg-white p-6">
          <h2 className="mb-4 text-[15px] font-semibold tracking-[-.01em] text-[#0E1116]">
            {t("productEdit.specs")}
            <span className="ml-2 align-middle font-mono text-[11px] font-semibold text-accent">
              ({activeLocale.toUpperCase()})
            </span>
          </h2>
          <div className="space-y-2">
            {currentT.specs.map((s, i) => (
              <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-2">
                <input
                  className={inputCls}
                  value={s.key}
                  onChange={(e) => {
                    const copy = [...currentT.specs];
                    copy[i] = { ...copy[i], key: e.target.value };
                    updateTranslation("specs", copy);
                  }}
                  placeholder={t("productEdit.specKeyPlaceholder")}
                />
                <input
                  className={inputCls}
                  value={s.value}
                  onChange={(e) => {
                    const copy = [...currentT.specs];
                    copy[i] = { ...copy[i], value: e.target.value };
                    updateTranslation("specs", copy);
                  }}
                  placeholder={t("productEdit.specValuePlaceholder")}
                />
                <button
                  onClick={() =>
                    updateTranslation(
                      "specs",
                      currentT.specs.filter((_, j) => j !== i),
                    )
                  }
                  className="flex h-[34px] w-[34px] items-center justify-center rounded-[9px] text-ink-3 transition-colors hover:bg-[#FDECEC] hover:text-danger"
                  type="button"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
          <button
            onClick={() =>
              updateTranslation("specs", [
                ...currentT.specs,
                { key: "", value: "" },
              ])
            }
            className="mt-2.5 flex items-center gap-1 text-[12.5px] font-semibold text-accent transition-colors hover:text-accent-dark"
            type="button"
          >
            <Plus className="h-4 w-4" /> {t("productEdit.addSpec")}
          </button>
        </section>

        {/* Variants - only on VI tab */}
        {activeLocale === "vi" && (
          <section className="rounded-[18px] border border-[#ECEEF2] bg-white p-6">
            <h2 className="mb-4 text-[15px] font-semibold tracking-[-.01em] text-[#0E1116]">
              {t("productEdit.variants")}
            </h2>
            <div className="space-y-3">
              {variants.map((v, i) => (
                <div
                  key={i}
                  className="grid grid-cols-[1fr_80px_1fr_1fr_80px_auto] items-center gap-2 rounded-[12px] border border-[#F0F2F5] bg-[#FAFBFC] p-3"
                >
                  <input
                    className={inputCls}
                    value={v.name}
                    onChange={(e) => {
                      const copy = [...variants];
                      copy[i] = { ...copy[i], name: e.target.value };
                      setVariants(copy);
                    }}
                    placeholder={t("productEdit.variantNamePlaceholder")}
                  />
                  <input
                    type="color"
                    className="h-[42px] w-full cursor-pointer rounded-[11px] border border-[#E2E5EA] bg-white p-1"
                    value={v.color || "#000000"}
                    onChange={(e) => {
                      const copy = [...variants];
                      copy[i] = { ...copy[i], color: e.target.value };
                      setVariants(copy);
                    }}
                  />
                  <input
                    type="number"
                    className={inputCls}
                    value={v.originalPrice}
                    onChange={(e) => {
                      const copy = [...variants];
                      copy[i] = {
                        ...copy[i],
                        originalPrice: parseFloat(e.target.value) || 0,
                      };
                      setVariants(copy);
                    }}
                    placeholder={t("productEdit.variantOriginalPrice")}
                  />
                  <input
                    type="number"
                    className={inputCls}
                    value={v.salePrice}
                    onChange={(e) => {
                      const copy = [...variants];
                      copy[i] = {
                        ...copy[i],
                        salePrice:
                          e.target.value === ""
                            ? ""
                            : parseFloat(e.target.value),
                      };
                      setVariants(copy);
                    }}
                    placeholder={t("productEdit.variantSalePrice")}
                  />
                  <input
                    type="number"
                    className={inputCls}
                    value={v.stock}
                    onChange={(e) => {
                      const copy = [...variants];
                      copy[i] = {
                        ...copy[i],
                        stock: parseInt(e.target.value) || 0,
                      };
                      setVariants(copy);
                    }}
                    placeholder={t("productEdit.variantStock")}
                  />
                  <button
                    onClick={() =>
                      setVariants(variants.filter((_, j) => j !== i))
                    }
                    className="flex h-[34px] w-[34px] items-center justify-center rounded-[9px] text-ink-3 transition-colors hover:bg-[#FDECEC] hover:text-danger"
                    type="button"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            <button
              onClick={() =>
                setVariants([
                  ...variants,
                  {
                    name: "",
                    sku: "",
                    color: "",
                    originalPrice: originalPrice,
                    salePrice: salePrice,
                    stock: 0,
                    sortOrder: variants.length,
                  },
                ])
              }
              className="mt-3 flex items-center gap-1 text-[12.5px] font-semibold text-accent transition-colors hover:text-accent-dark"
              type="button"
            >
              <Plus className="h-4 w-4" /> {t("productEdit.addVariant")}
            </button>
          </section>
        )}

        {/* Save — sticky footer (form is long) */}
        <div className="sticky bottom-0 z-10 flex justify-end gap-2.5 border-t border-[#ECEEF2] bg-[#F6F7FA]/95 py-4 backdrop-blur-sm">
          <Link
            href="/admin/products"
            className="rounded-[11px] border border-[#E2E5EA] bg-white px-[18px] py-[11px] text-[13.5px] font-semibold text-ink-2 transition-colors hover:border-ink hover:text-ink"
          >
            {t("productEdit.cancelButton")}
          </Link>
          <button
            onClick={handleSave}
            disabled={saving || !slug || !viName || !categoryId}
            className="flex items-center gap-2 rounded-[11px] bg-accent px-[18px] py-[11px] text-[13.5px] font-semibold text-white transition-colors hover:bg-accent-dark disabled:opacity-50"
          >
            <Save size={15} strokeWidth={1.8} />
            {saving ? t("common.saving") : t("productEdit.saveProduct")}
          </button>
        </div>
      </div>
    </div>
  );
}
