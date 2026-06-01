"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Plus,
  Trash2,
  ImageIcon,
  Save,
} from "lucide-react";
import { locales } from "@/i18n/routing";
import LanguageTabs from "@/components/admin/LanguageTabs";
import RichTextEditor from "@/components/admin/RichTextEditor";
import Toggle from "@/components/admin/Toggle";
import { useAdminLocale } from "@/contexts/AdminLocaleContext";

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

const emptyTranslation = (locale: string): Translation => ({
  locale,
  name: "",
  description: "",
  highlights: [""],
  specs: [],
});

function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

const inputCls =
  "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none";
const labelCls = "mb-1 block text-sm font-medium text-gray-700";

export default function ProductFormPage() {
  const { t } = useAdminLocale();
  const router = useRouter();
  const params = useParams();
  const isNew = params.id === "new";
  const productId = isNew ? null : (params.id as string);

  const conditionOptions = [
    { value: "", label: t("productEdit.conditionNone") },
    { value: "CU_DEP", label: t("productEdit.conditionCuDep") },
    { value: "TRAY_XUOC", label: t("productEdit.conditionTrayXuoc") },
    { value: "XUOC_CAN", label: t("productEdit.conditionXuocCan") },
    { value: "DA_KICH_HOAT", label: t("productEdit.conditionDaKichHoat") },
    { value: "DOI_BAO_HANH", label: t("productEdit.conditionDoiBaoHanh") },
  ];

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [activeLocale, setActiveLocale] = useState("vi");

  // Form state
  const [slug, setSlug] = useState("");
  const [sku, setSku] = useState("");
  const [brand, setBrand] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [condition, setCondition] = useState("");
  const [originalPrice, setOriginalPrice] = useState(0);
  const [salePrice, setSalePrice] = useState<number | string>("");
  const [status, setStatus] = useState("DRAFT");
  const [sortOrder, setSortOrder] = useState(0);
  const [showOnHome, setShowOnHome] = useState(true);
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [variants, setVariants] = useState<VariantItem[]>([]);

  // Multi-language translations
  const [translations, setTranslations] = useState<Translation[]>(
    locales.map((l) => emptyTranslation(l)),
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

  const loadCategories = useCallback(async () => {
    const res = await fetch("/api/admin/categories");
    const data = await res.json();
    setCategories(data.items || []);
  }, []);

  const loadProduct = useCallback(async () => {
    if (!productId) return;
    setLoading(true);
    const res = await fetch(`/api/admin/products/${productId}`);
    if (!res.ok) {
      router.push("/admin/products");
      return;
    }
    const p = await res.json();
    setSlug(p.slug);
    setSku(p.sku || "");
    setBrand(p.brand || "");
    setCategoryId(p.categoryId);
    setCondition(p.condition || "");
    setOriginalPrice(p.originalPrice);
    setSalePrice(p.salePrice ?? "");
    setStatus(p.status);
    setSortOrder(p.sortOrder);
    setShowOnHome(p.showOnHome ?? true);
    setMedia(
      p.media.map((m: MediaItem) => ({
        url: m.url,
        type: m.type,
        alt: m.alt || "",
        sortOrder: m.sortOrder,
      })),
    );
    setVariants(
      p.variants.map(
        (v: VariantItem & { salePrice: number | null }) => ({
          name: v.name,
          sku: v.sku || "",
          color: v.color || "",
          originalPrice: v.originalPrice,
          salePrice: v.salePrice ?? "",
          stock: v.stock,
          sortOrder: v.sortOrder,
        }),
      ),
    );

    const fallbackSpecs: SpecItem[] = (p.specs || []).map(
      (s: SpecItem & { sortOrder?: number }) => ({
        key: s.key,
        value: s.value,
      }),
    );

    const loadedTranslations = locales.map((locale) => {
      const existing = (
        p.translations as (Translation & { specs?: SpecItem[] | null })[]
      )?.find((tr) => tr.locale === locale);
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
          name: p.name || "",
          description: p.description || "",
          highlights:
            p.highlights && p.highlights.length > 0 ? p.highlights : [""],
          specs: fallbackSpecs,
        };
      }
      return emptyTranslation(locale);
    });
    setTranslations(loadedTranslations);

    setLoading(false);
  }, [productId, router]);

  useEffect(() => {
    loadCategories();
    loadProduct();
  }, [loadCategories, loadProduct]);

  useEffect(() => {
    if (!isNew) return;
    if (viName) {
      setSlug(slugify(viName));
    }
  }, [viName, isNew]);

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

  if (loading) {
    return <p className="text-gray-500">{t("common.loading")}</p>;
  }

  const discountPct =
    salePrice !== "" && Number(salePrice) < originalPrice
      ? Math.round(
          ((originalPrice - Number(salePrice)) / originalPrice) * 100,
        )
      : null;

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6 flex items-center gap-4">
        <Link
          href="/admin/products"
          className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">
          {isNew ? t("productEdit.addProduct") : t("productEdit.editProduct")}
        </h1>
      </div>

      {/* Language Tabs */}
      <div className="mb-6">
        <LanguageTabs activeLocale={activeLocale} onChange={setActiveLocale} />
      </div>

      <div className="space-y-6">
        {/* Basic Info */}
        <section className="rounded-lg border border-gray-200 bg-white p-6">
          <h2 className="mb-4 text-base font-semibold text-gray-900">
            {t("productEdit.basicInfo")}
            <span className="ml-2 text-sm font-normal text-blue-600">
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
                placeholder="iPhone 14 Pro Max 256GB - Cũ Đẹp"
              />
            </div>
            {activeLocale === "vi" && (
              <>
                <div>
                  <label className={labelCls}>{t("common.slug")}</label>
                  <input
                    className={inputCls}
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelCls}>SKU</label>
                  <input
                    className={inputCls}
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
                  <div className="flex h-9 items-center gap-2">
                    <Toggle
                      checked={showOnHome}
                      onChange={setShowOnHome}
                      aria-label={t("productEdit.showOnHome")}
                    />
                    <span className="text-sm text-gray-600">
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
          <section className="rounded-lg border border-gray-200 bg-white p-6">
            <h2 className="mb-4 text-base font-semibold text-gray-900">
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
                  <span className="rounded bg-red-100 px-3 py-2 text-sm font-bold text-red-600">
                    {t("productEdit.discountPct")} {discountPct}%
                  </span>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Description */}
        <section className="rounded-lg border border-gray-200 bg-white p-6">
          <h2 className="mb-4 text-base font-semibold text-gray-900">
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
        <section className="rounded-lg border border-gray-200 bg-white p-6">
          <h2 className="mb-4 text-base font-semibold text-gray-900">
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
                  className="rounded p-2 text-gray-400 hover:bg-red-50 hover:text-red-500"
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
            className="mt-2 flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700"
            type="button"
          >
            <Plus className="h-4 w-4" /> {t("productEdit.addFeature")}
          </button>
        </section>

        {/* Media - only on VI tab */}
        {activeLocale === "vi" && (
          <section className="rounded-lg border border-gray-200 bg-white p-6">
            <h2 className="mb-4 text-base font-semibold text-gray-900">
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
                        className="h-24 w-24 rounded-lg border object-cover"
                      />
                    ) : (
                      <div className="flex h-24 w-24 flex-col items-center justify-center rounded-lg border bg-gray-100 text-xs text-gray-500">
                        <span className="text-lg">▶</span>
                        VIDEO
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setMedia(media.filter((_, j) => j !== idx))
                      }
                      className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] text-white opacity-0 transition-opacity group-hover:opacity-100"
                    >
                      ×
                    </button>
                    {idx === 0 && (
                      <span className="absolute bottom-1 left-1 rounded bg-blue-600 px-1 py-0.5 text-[9px] font-medium text-white">
                        {t("productEdit.primaryBadge")}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center gap-3">
              <label className="cursor-pointer rounded-lg border-2 border-dashed border-gray-300 px-4 py-2 text-sm text-gray-600 transition-colors hover:border-blue-400 hover:bg-blue-50 hover:text-blue-600">
                <span className="flex items-center gap-2">
                  <ImageIcon className="h-4 w-4" />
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
                <span className="text-xs text-gray-500">{t("productEdit.uploadingMedia")}</span>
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
                  className="whitespace-nowrap rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50"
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
        <section className="rounded-lg border border-gray-200 bg-white p-6">
          <h2 className="mb-4 text-base font-semibold text-gray-900">
            {t("productEdit.specs")}
            <span className="ml-2 text-sm font-normal text-blue-600">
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
                  className="rounded p-2 text-gray-400 hover:bg-red-50 hover:text-red-500"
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
            className="mt-2 flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700"
            type="button"
          >
            <Plus className="h-4 w-4" /> {t("productEdit.addSpec")}
          </button>
        </section>

        {/* Variants - only on VI tab */}
        {activeLocale === "vi" && (
          <section className="rounded-lg border border-gray-200 bg-white p-6">
            <h2 className="mb-4 text-base font-semibold text-gray-900">
              {t("productEdit.variants")}
            </h2>
            <div className="space-y-3">
              {variants.map((v, i) => (
                <div
                  key={i}
                  className="grid grid-cols-[1fr_80px_1fr_1fr_80px_auto] items-center gap-2 rounded-lg border border-gray-100 bg-gray-50 p-3"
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
                    className="h-9 w-full cursor-pointer rounded border border-gray-300"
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
                    className="rounded p-2 text-gray-400 hover:bg-red-50 hover:text-red-500"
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
              className="mt-3 flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700"
              type="button"
            >
              <Plus className="h-4 w-4" /> {t("productEdit.addVariant")}
            </button>
          </section>
        )}

        {/* Save */}
        <div className="flex justify-end gap-3 pb-8">
          <Link
            href="/admin/products"
            className="rounded-lg border border-gray-300 px-6 py-2.5 text-sm text-gray-700 hover:bg-gray-50"
          >
            {t("productEdit.cancelButton")}
          </Link>
          <button
            onClick={handleSave}
            disabled={saving || !slug || !viName || !categoryId}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? t("common.saving") : t("productEdit.saveProduct")}
          </button>
        </div>
      </div>
    </div>
  );
}
