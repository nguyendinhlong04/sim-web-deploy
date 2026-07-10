"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { ImageIcon } from "lucide-react";
import { locales } from "@/i18n/routing";
import Toggle from "@/components/admin/Toggle";
import { useAdminLocale } from "@/contexts/AdminLocaleContext";

// Lazy-load the heavy TipTap editor so it doesn't bloat the form's initial
// JS bundle; the form shell becomes interactive while the editor streams in.
const RichTextEditor = dynamic(
  () => import("@/components/admin/RichTextEditor"),
  { ssr: false }
);

const GROUPS = [
  { value: "POCKET", label: "Pocket WiFi" },
  { value: "DATA", label: "Data Only" },
  { value: "DATA_VOICE", label: "Data + Voice" },
  { value: "HOME_WIFI", label: "Home Wifi" },
];
const PROVIDERS = [
  { value: "SOFTBANK", label: "Softbank" },
  { value: "DOCOMO", label: "Docomo" },
  { value: "RAKUTEN", label: "Rakuten" },
  { value: "AU", label: "Au" },
  { value: "UQ", label: "UQ" },
];

type Translation = {
  locale: string;
  name: string;
  subtitle: string;
  description: string;
  metaTitle: string;
  metaDesc: string;
};

type MediaItem = {
  id?: string;
  type: string;
  url: string;
  sortOrder: number;
};

type InfoSection = {
  id?: string;
  sortOrder: number;
  translations: { locale: string; title: string; description: string }[];
};

type OutrightSku = {
  id?: string;
  sku: string;
  duration: number;
  durationUnit: "DAY" | "MONTH" | "YEAR";
  sortOrder: number;
};

type FormData = {
  slug: string;
  sku: string;
  group: string;
  provider: string;
  price: number;
  promoPrice: number | null;
  promoStart: string;
  promoEnd: string;
  dataCapacity: string;
  validityDays: number;
  status: string;
  sortOrder: number;
  showOnHome: boolean;
  translations: Translation[];
  media: MediaItem[];
  infoSections: InfoSection[];
  outrightSkus: OutrightSku[];
};

// Raw product shape as serialized by the server component (Prisma row -> JSON).
export type SimProductInitialData = {
  id: string;
  slug: string;
  sku: string;
  group: string;
  provider: string;
  price: number;
  promoPrice: number | null;
  promoStart: string | null;
  promoEnd: string | null;
  dataCapacity: string;
  validityDays: number;
  status: string;
  sortOrder: number;
  showOnHome: boolean;
  translations: Partial<Translation>[];
  media: MediaItem[];
  infoSections: { id: string; sortOrder: number; translations: { locale: string; title: string; description: string }[] }[];
  outrightSkus: OutrightSku[];
};

const emptyTranslation = (locale: string): Translation => ({
  locale,
  name: "",
  subtitle: "",
  description: "",
  metaTitle: "",
  metaDesc: "",
});

const emptyForm: FormData = {
  slug: "",
  sku: "",
  group: "DATA",
  provider: "SOFTBANK",
  price: 0,
  promoPrice: null,
  promoStart: "",
  promoEnd: "",
  dataCapacity: "",
  validityDays: 30,
  status: "DRAFT",
  sortOrder: 0,
  showOnHome: true,
  translations: locales.map((l) => emptyTranslation(l)),
  media: [],
  infoSections: [],
  outrightSkus: [],
};

// Map a server-fetched product into the editable form shape, filling in every
// locale so the language tabs always have a row to edit.
function mapToForm(data: SimProductInitialData): FormData {
  return {
    slug: data.slug ?? "",
    sku: data.sku ?? "",
    group: data.group ?? "DATA",
    provider: data.provider ?? "SOFTBANK",
    price: data.price ?? 0,
    promoPrice: data.promoPrice ?? null,
    promoStart: data.promoStart ? data.promoStart.slice(0, 10) : "",
    promoEnd: data.promoEnd ? data.promoEnd.slice(0, 10) : "",
    dataCapacity: data.dataCapacity ?? "",
    validityDays: data.validityDays ?? 30,
    status: data.status ?? "DRAFT",
    sortOrder: data.sortOrder ?? 0,
    showOnHome: data.showOnHome ?? true,
    translations: locales.map((locale) => {
      const existing = data.translations?.find((tr) => tr.locale === locale);
      return existing ? { ...emptyTranslation(locale), ...existing } : emptyTranslation(locale);
    }),
    media: data.media ?? [],
    infoSections: (data.infoSections ?? []).map((s) => ({
      id: s.id,
      sortOrder: s.sortOrder,
      translations: locales.map((locale) => {
        const existing = s.translations.find((tr) => tr.locale === locale);
        return existing ?? { locale, title: "", description: "" };
      }),
    })),
    outrightSkus: (data.outrightSkus ?? []).map((o) => ({
      id: o.id,
      sku: o.sku,
      duration: o.duration,
      durationUnit: o.durationUnit,
      sortOrder: o.sortOrder,
    })),
  };
}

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

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export default function SimProductForm({
  initialData,
}: {
  initialData: SimProductInitialData | null;
}) {
  const router = useRouter();
  const { t } = useAdminLocale();
  const isNew = initialData == null;
  const productId = initialData?.id;
  const [form, setForm] = useState<FormData>(() =>
    initialData ? mapToForm(initialData) : emptyForm
  );
  const [activeLocale, setActiveLocale] = useState("vi");
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [formErrors, setFormErrors] = useState<string[]>([]);

  const currentTranslation = form.translations.find((tr) => tr.locale === activeLocale)!;

  const updateTranslation = useCallback(
    (field: keyof Translation, value: string) => {
      setForm((prev) => ({
        ...prev,
        translations: prev.translations.map((tr) =>
          tr.locale === activeLocale ? { ...tr, [field]: value } : tr
        ),
      }));
    },
    [activeLocale]
  );

  // Auto-generate slug from the Vietnamese name (new products only).
  const viName = form.translations.find((tr) => tr.locale === "vi")?.name ?? "";
  useEffect(() => {
    if (!isNew) return;
    if (viName) {
      setForm((prev) => ({ ...prev, slug: slugify(viName) }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viName, isNew]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("saving");
    setFieldErrors({});
    setFormErrors([]);

    const filledTranslations = form.translations.filter((tr) => tr.name.trim() !== "");
    const filledInfoSections = form.infoSections.map((s) => ({
      ...s,
      translations: s.translations.filter((tr) => tr.title.trim() !== ""),
    })).filter((s) => s.translations.length > 0);
    const filledMedia = form.media.filter((m) => m.url.trim() !== "");
    const filledOutrightSkus = form.outrightSkus
      .filter((o) => o.sku.trim() !== "" && o.duration > 0)
      .map((o, idx) => ({
        sku: o.sku.trim(),
        duration: o.duration,
        durationUnit: o.durationUnit,
        sortOrder: idx,
      }));

    const payload = {
      ...form,
      translations: filledTranslations,
      infoSections: filledInfoSections,
      media: filledMedia,
      outrightSkus: filledOutrightSkus,
      promoStart: form.promoStart || null,
      promoEnd: form.promoEnd || null,
    };

    try {
      const url = isNew ? "/api/admin/sim-products" : `/api/admin/sim-products/${productId}`;
      const method = isNew ? "POST" : "PUT";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.status === 401) { router.push("/admin/login"); return; }

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        if (data.details?.fieldErrors) {
          setFieldErrors(data.details.fieldErrors);
        }
        // Surface any non-field errors (e.g. duplicate value not tied to a field).
        setFormErrors(data.details?.formErrors ?? []);
        setStatus("error");
        return;
      }

      setStatus("saved");
      router.push("/admin/sim-products");
    } catch {
      setStatus("error");
    }
  };

  // Media upload
  const handleMediaUpload = async (file: File) => {
    setUploadingMedia(true);
    const fd = new FormData();
    fd.append("file", file);
    try {
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      if (!res.ok) { setUploadingMedia(false); return; }
      const data = await res.json();
      if (data.url) {
        const isVideo = file.type.startsWith("video/");
        setForm((prev) => ({
          ...prev,
          media: [
            ...prev.media,
            { type: isVideo ? "VIDEO" : "IMAGE", url: data.url, sortOrder: prev.media.length },
          ],
        }));
      }
    } catch { /* ignore */ }
    setUploadingMedia(false);
  };

  const removeMedia = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      media: prev.media.filter((_, i) => i !== idx),
    }));
  };

  // Info sections
  const addInfoSection = () => {
    setForm((prev) => ({
      ...prev,
      infoSections: [
        ...prev.infoSections,
        {
          sortOrder: prev.infoSections.length,
          translations: locales.map((l) => ({ locale: l, title: "", description: "" })),
        },
      ],
    }));
  };

  const removeInfoSection = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      infoSections: prev.infoSections.filter((_, i) => i !== idx),
    }));
  };

  const updateInfoTranslation = (
    sectionIdx: number,
    locale: string,
    field: "title" | "description",
    value: string
  ) => {
    setForm((prev) => ({
      ...prev,
      infoSections: prev.infoSections.map((s, i) =>
        i === sectionIdx
          ? {
              ...s,
              translations: s.translations.map((tr) =>
                tr.locale === locale ? { ...tr, [field]: value } : tr
              ),
            }
          : s
      ),
    }));
  };

  // Outright SKUs
  const addOutrightSku = () => {
    setForm((prev) => ({
      ...prev,
      outrightSkus: [
        ...prev.outrightSkus,
        { sku: "", duration: 6, durationUnit: "MONTH", sortOrder: prev.outrightSkus.length },
      ],
    }));
  };

  const removeOutrightSku = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      outrightSkus: prev.outrightSkus.filter((_, i) => i !== idx),
    }));
  };

  const updateOutrightSku = <K extends keyof OutrightSku>(
    idx: number,
    field: K,
    value: OutrightSku[K]
  ) => {
    setForm((prev) => ({
      ...prev,
      outrightSkus: prev.outrightSkus.map((o, i) =>
        i === idx ? { ...o, [field]: value } : o
      ),
    }));
  };

  const inputCls =
    "h-[42px] w-full rounded-[11px] border border-[#E2E5EA] bg-white px-3.5 text-[13.5px] focus:border-accent focus:outline-none";
  const inputErrorCls =
    "h-[42px] w-full rounded-[11px] border border-danger bg-white px-3.5 text-[13.5px] focus:border-danger focus:outline-none";
  const labelCls = "mb-1.5 block text-[12.5px] font-semibold text-[#3F4754]";
  const cardCls = "rounded-[18px] border border-[#ECEEF2] bg-white p-6";

  const FieldError = ({ field }: { field: string }) => {
    const errors = fieldErrors[field];
    if (!errors?.length) return null;
    return (
      <div className="mt-1.5 text-xs text-danger">
        {errors.map((msg, i) => <p key={i}>{msg}</p>)}
      </div>
    );
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-[-.02em] text-[#0E1116]">
          {isNew ? t("simProductEdit.newProduct") : t("simProductEdit.editProduct")}
        </h1>
        <div className="flex items-center gap-2">
          {status === "saved" && (
            <span className="rounded-[9px] bg-[#EAFBF2] px-3 py-1.5 text-[12.5px] font-semibold text-ok">
              {t("common.saved")}
            </span>
          )}
          {status === "error" && (
            <span className="rounded-[9px] bg-[#FDECEC] px-3 py-1.5 text-[12.5px] font-semibold text-danger">
              {formErrors.length > 0
                ? formErrors.join(" ")
                : Object.keys(fieldErrors).length > 0
                  ? "Vui lòng kiểm tra các trường bị lỗi bên dưới"
                  : t("common.errorOccurred")}
            </span>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Media */}
        <div className={cardCls}>
          <h2 className="mb-4 text-[15px] font-semibold tracking-[-.01em] text-[#0E1116]">{t("simProductEdit.mediaSection")}</h2>
          <div className="space-y-4">
            <div className="flex flex-wrap gap-3">
              {form.media.map((m, idx) => (
                <div key={idx} className="group relative">
                  {m.type === "IMAGE" ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={m.url} alt="" className="h-24 w-24 rounded-[11px] border border-[#ECEEF2] object-cover" />
                  ) : (
                    <div className="flex h-24 w-24 items-center justify-center rounded-[11px] border border-[#ECEEF2] bg-[#F7F9FC] font-mono text-[10.5px] font-semibold text-ink-3">
                      VIDEO
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => removeMedia(idx)}
                    className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-danger text-[10px] text-white opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-3">
              <label className="cursor-pointer rounded-[10px] border-[1.5px] border-dashed border-[#C7D6F5] bg-[#F5F8FF] px-[15px] py-[9px] text-[12.5px] font-semibold text-accent transition-colors hover:bg-[#EDF3FF]">
                <span className="flex items-center gap-2">
                  <ImageIcon size={15} strokeWidth={1.8} />
                  {t("simProductEdit.uploadMedia")}
                </span>
                <input
                  type="file"
                  accept="image/*,video/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleMediaUpload(file);
                    e.target.value = "";
                  }}
                />
              </label>
              {uploadingMedia && <span className="text-xs text-ink-3">{t("common.uploading")}</span>}
            </div>
            <div>
              <label className={labelCls}>{t("simProductEdit.orAddVideoUrl")}</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  className={inputCls}
                  placeholder="https://youtube.com/watch?v=..."
                  id="video-url-input"
                />
                <button
                  type="button"
                  className="h-[42px] whitespace-nowrap rounded-[11px] border border-[#E2E5EA] bg-white px-4 text-[13.5px] font-semibold text-ink-2 transition-colors hover:border-ink hover:text-ink"
                  onClick={() => {
                    const input = document.getElementById("video-url-input") as HTMLInputElement;
                    const videoUrl = input?.value?.trim() ?? "";
                    if (videoUrl) {
                      input.value = "";
                      setForm((prev) => ({
                        ...prev,
                        media: [
                          ...prev.media,
                          { type: "VIDEO", url: videoUrl, sortOrder: prev.media.length },
                        ],
                      }));
                    }
                  }}
                >
                  {t("common.add")}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: Product Information */}
        <div className={cardCls}>
          <h2 className="mb-4 text-[15px] font-semibold tracking-[-.01em] text-[#0E1116]">{t("simProductEdit.productInfo")}</h2>
          <div className="grid gap-4">
            {/* Common fields */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className={labelCls}>{t("common.slug")}</label>
                <input
                  type="text"
                  className={`${fieldErrors.slug ? inputErrorCls : inputCls} font-mono text-[13px]`}
                  value={form.slug}
                  onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                  placeholder="auto-generated-from-name"
                />
                <FieldError field="slug" />
              </div>
              <div>
                <label className={labelCls}>SKU</label>
                <input
                  type="text"
                  className={`${fieldErrors.sku ? inputErrorCls : inputCls} font-mono text-[13px]`}
                  value={form.sku}
                  onChange={(e) => setForm((p) => ({ ...p, sku: e.target.value }))}
                  placeholder="SIM-DATA-001"
                />
                <FieldError field="sku" />
              </div>
              <div>
                <label className={labelCls}>{t("simProductEdit.dataCapacity")}</label>
                <input
                  type="text"
                  className={fieldErrors.dataCapacity ? inputErrorCls : inputCls}
                  value={form.dataCapacity}
                  onChange={(e) => setForm((p) => ({ ...p, dataCapacity: e.target.value }))}
                  placeholder="3GB, 50GB, Unlimited..."
                />
                <FieldError field="dataCapacity" />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className={labelCls}>{t("simProducts.group")}</label>
                <select
                  className={fieldErrors.group ? inputErrorCls : inputCls}
                  value={form.group}
                  onChange={(e) => setForm((p) => ({ ...p, group: e.target.value }))}
                >
                  {GROUPS.map((g) => (
                    <option key={g.value} value={g.value}>{g.label}</option>
                  ))}
                </select>
                <FieldError field="group" />
              </div>
              <div>
                <label className={labelCls}>{t("simProducts.provider")}</label>
                <select
                  className={fieldErrors.provider ? inputErrorCls : inputCls}
                  value={form.provider}
                  onChange={(e) => setForm((p) => ({ ...p, provider: e.target.value }))}
                >
                  {PROVIDERS.map((p) => (
                    <option key={p.value} value={p.value}>{p.label}</option>
                  ))}
                </select>
                <FieldError field="provider" />
              </div>
              <div>
                <label className={labelCls}>{t("simProductEdit.validityDays")}</label>
                <input
                  type="number"
                  className={fieldErrors.validityDays ? inputErrorCls : inputCls}
                  value={form.validityDays}
                  onChange={(e) => setForm((p) => ({ ...p, validityDays: parseInt(e.target.value) || 30 }))}
                  min={1}
                />
                <FieldError field="validityDays" />
              </div>
            </div>

            {/* Pricing */}
            <div className="border-t border-[#F0F2F5] pt-4">
              <h3 className="mb-3 text-[13px] font-semibold text-[#3F4754]">{t("simProductEdit.pricing")}</h3>
              <div className="grid gap-4 sm:grid-cols-4">
                <div>
                  <label className={labelCls}>{t("simProductEdit.priceJPY")}</label>
                  <input
                    type="number"
                    min={0}
                    className={fieldErrors.price ? inputErrorCls : inputCls}
                    value={form.price}
                    onChange={(e) => setForm((p) => ({ ...p, price: parseFloat(e.target.value) || 0 }))}
                    placeholder="0"
                  />
                  <FieldError field="price" />
                </div>
                <div>
                  <label className={labelCls}>{t("simProductEdit.promoPriceJPY")}</label>
                  <input
                    type="number"
                    min={0}
                    className={fieldErrors.promoPrice ? inputErrorCls : inputCls}
                    value={form.promoPrice ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        promoPrice: e.target.value === "" ? null : parseFloat(e.target.value) || 0,
                      }))
                    }
                    placeholder={t("simProductEdit.leaveEmptyNoPromo")}
                  />
                  <FieldError field="promoPrice" />
                </div>
                <div>
                  <label className={labelCls}>{t("simProductEdit.promoStart")}</label>
                  <input
                    type="date"
                    className={inputCls}
                    value={form.promoStart}
                    onChange={(e) => setForm((p) => ({ ...p, promoStart: e.target.value }))}
                  />
                </div>
                <div>
                  <label className={labelCls}>{t("simProductEdit.promoEnd")}</label>
                  <input
                    type="date"
                    className={inputCls}
                    value={form.promoEnd}
                    onChange={(e) => setForm((p) => ({ ...p, promoEnd: e.target.value }))}
                  />
                </div>
              </div>
            </div>

            {/* Language tabs for translations */}
            <div className="border-t border-[#F0F2F5] pt-4">
              <LocaleTabs active={activeLocale} onChange={setActiveLocale} />
              <div className="mt-4 grid gap-4">
                <div>
                  <label className={labelCls}>{t("simProductEdit.name")} ({activeLocale.toUpperCase()})</label>
                  <input
                    type="text"
                    className={fieldErrors.translations ? inputErrorCls : inputCls}
                    value={currentTranslation.name}
                    onChange={(e) => updateTranslation("name", e.target.value)}
                    placeholder="Product name"
                  />
                  <FieldError field="translations" />
                </div>
                <div>
                  <label className={labelCls}>{t("simProductEdit.subtitleLabel")} ({activeLocale.toUpperCase()})</label>
                  <input
                    type="text"
                    className={inputCls}
                    value={currentTranslation.subtitle}
                    onChange={(e) => updateTranslation("subtitle", e.target.value)}
                    placeholder="Short tagline"
                  />
                </div>
                <div>
                  <label className={labelCls}>{t("simProductEdit.specsLabel")} ({activeLocale.toUpperCase()})</label>
                  <RichTextEditor
                    value={currentTranslation.description}
                    onChange={(html) => updateTranslation("description", html)}
                    placeholder="Full product description"
                    minHeight="120px"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Section 3: Additional Info Sections */}
        <div className={cardCls}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-[15px] font-semibold tracking-[-.01em] text-[#0E1116]">{t("simProductEdit.additionalInfo")}</h2>
            <button
              type="button"
              onClick={addInfoSection}
              className="rounded-[9px] border border-[#E6E9EE] px-3 py-1.5 text-xs font-semibold text-[#3F4754] transition-colors hover:bg-[#F5F6F9]"
            >
              {t("simProductEdit.addSection")}
            </button>
          </div>
          {form.infoSections.length === 0 ? (
            <p className="text-[13px] text-ink-3">
              {t("simProductEdit.noInfoSections")}
            </p>
          ) : (
            <div className="space-y-4">
              {form.infoSections.map((section, sIdx) => {
                const sectionTrans = section.translations.find((tr) => tr.locale === activeLocale) ?? {
                  locale: activeLocale,
                  title: "",
                  description: "",
                };
                return (
                  <div key={sIdx} className="rounded-[12px] border border-[#F0F2F5] bg-[#FAFBFC] p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-[12.5px] font-semibold text-[#3F4754]">
                        {t("simProductEdit.section")} {sIdx + 1}{" "}
                        <span className="font-mono text-[10.5px] font-semibold text-accent">
                          ({activeLocale.toUpperCase()})
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => removeInfoSection(sIdx)}
                        className="rounded-[9px] border border-[#FADADA] px-3 py-1.5 text-xs font-semibold text-danger transition-colors hover:bg-[#FDECEC]"
                      >
                        {t("common.remove")}
                      </button>
                    </div>
                    <div className="grid gap-3">
                      <div>
                        <label className={labelCls}>{t("simProductEdit.sectionTitle")}</label>
                        <input
                          type="text"
                          className={inputCls}
                          value={sectionTrans.title}
                          onChange={(e) =>
                            updateInfoTranslation(sIdx, activeLocale, "title", e.target.value)
                          }
                          placeholder="Section title"
                        />
                      </div>
                      <div>
                        <label className={labelCls}>{t("simProductEdit.sectionDescription")}</label>
                        <RichTextEditor
                          value={sectionTrans.description}
                          onChange={(html) =>
                            updateInfoTranslation(sIdx, activeLocale, "description", html)
                          }
                          placeholder="Section content"
                          minHeight="80px"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Section 4: Outright Purchase SKUs */}
        <div className={cardCls}>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-[15px] font-semibold tracking-[-.01em] text-[#0E1116]">{t("simProductEdit.outrightSkus")}</h2>
            <button
              type="button"
              onClick={addOutrightSku}
              className="rounded-[9px] border border-[#E6E9EE] px-3 py-1.5 text-xs font-semibold text-[#3F4754] transition-colors hover:bg-[#F5F6F9]"
            >
              {t("simProductEdit.addOutrightSku")}
            </button>
          </div>
          <p className="mb-4 text-xs text-ink-3">{t("simProductEdit.outrightSkusHint")}</p>
          <FieldError field="outrightSkus" />
          {form.outrightSkus.length === 0 ? (
            <p className="text-[13px] text-ink-3">{t("simProductEdit.noOutrightSkus")}</p>
          ) : (
            <div className="space-y-3">
              {form.outrightSkus.map((o, idx) => (
                <div key={idx} className="grid items-end gap-3 rounded-[12px] border border-[#F0F2F5] bg-[#FAFBFC] p-4 sm:grid-cols-[1fr_120px_140px_auto]">
                  <div>
                    <label className={labelCls}>{t("simProductEdit.outrightSku")}</label>
                    <input
                      type="text"
                      className={`${inputCls} font-mono text-[13px]`}
                      value={o.sku}
                      onChange={(e) => updateOutrightSku(idx, "sku", e.target.value)}
                      placeholder="SIM-L13-6M"
                    />
                  </div>
                  <div>
                    <label className={labelCls}>{t("simProductEdit.outrightDuration")}</label>
                    <input
                      type="number"
                      className={inputCls}
                      value={o.duration}
                      min={1}
                      onChange={(e) => updateOutrightSku(idx, "duration", parseInt(e.target.value) || 1)}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>{t("simProductEdit.outrightDurationUnit")}</label>
                    <select
                      className={inputCls}
                      value={o.durationUnit}
                      onChange={(e) => updateOutrightSku(idx, "durationUnit", e.target.value as OutrightSku["durationUnit"])}
                    >
                      <option value="DAY">{t("simProductEdit.outrightUnitDay")}</option>
                      <option value="MONTH">{t("simProductEdit.outrightUnitMonth")}</option>
                      <option value="YEAR">{t("simProductEdit.outrightUnitYear")}</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeOutrightSku(idx)}
                    className="h-[42px] rounded-[11px] border border-[#FADADA] px-3.5 text-[13px] font-semibold text-danger transition-colors hover:bg-[#FDECEC]"
                  >
                    {t("common.remove")}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Section 6: Status & Actions — sticky footer (form is long) */}
        <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 border-t border-[#ECEEF2] bg-[#F6F7FA]/95 py-4 backdrop-blur-sm">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={status === "saving"}
              className="rounded-[11px] bg-accent px-[18px] py-[11px] text-[13.5px] font-semibold text-white transition-colors hover:bg-accent-dark disabled:opacity-50"
            >
              {status === "saving" ? t("common.saving") : t("simProductEdit.saveProduct")}
            </button>
            <select
              className="h-[42px] rounded-[11px] border border-[#E2E5EA] bg-white px-3.5 text-[13.5px] text-[#3F4754] focus:border-accent focus:outline-none"
              value={form.status}
              onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
            >
              <option value="DRAFT">{t("common.draft")}</option>
              <option value="PUBLISHED">{t("common.published")}</option>
            </select>
            <label className="flex items-center gap-2.5 text-[13.5px] text-ink-2">
              <Toggle
                checked={form.showOnHome}
                onChange={(v) => setForm((p) => ({ ...p, showOnHome: v }))}
                aria-label={t("simProductEdit.showOnHome")}
              />
              {t("simProductEdit.showOnHome")}
            </label>
          </div>
          <button
            type="button"
            onClick={() => router.push("/admin/sim-products")}
            className="rounded-[11px] border border-[#E2E5EA] bg-white px-[18px] py-[11px] text-[13.5px] font-semibold text-ink-2 transition-colors hover:border-ink hover:text-ink"
          >
            {t("common.backToList")}
          </button>
        </div>
      </form>
    </section>
  );
}
