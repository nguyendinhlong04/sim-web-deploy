"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { locales } from "@/i18n/routing";
import LanguageTabs from "@/components/admin/LanguageTabs";
import RichTextEditor from "@/components/admin/RichTextEditor";
import Toggle from "@/components/admin/Toggle";
import { useAdminLocale } from "@/contexts/AdminLocaleContext";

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

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

type PageProps = { params: { id: string } };

export default function AdminSimProductEditPage({ params }: PageProps) {
  const router = useRouter();
  const { t } = useAdminLocale();
  const isNew = params.id === "new";
  const [form, setForm] = useState<FormData>(emptyForm);
  const [activeLocale, setActiveLocale] = useState("vi");
  const [status, setStatus] = useState<"idle" | "loading" | "saving" | "saved" | "error">(
    isNew ? "idle" : "loading"
  );
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const [loadFailed, setLoadFailed] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  // Load existing product
  useEffect(() => {
    if (isNew) return;
    setLoadFailed(false);
    setStatus("loading");
    fetch(`/api/admin/sim-products/${params.id}`)
      .then((r) => {
        if (r.status === 401) { router.push("/admin/login"); return null; }
        if (r.status === 404) { router.push("/admin/sim-products"); return null; }
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((data) => {
        if (!data) return;
        // Merge loaded translations with all locales
        const loadedTranslations = locales.map((locale) => {
          const existing = data.translations?.find((tr: Translation) => tr.locale === locale);
          return existing
            ? { ...emptyTranslation(locale), ...existing }
            : emptyTranslation(locale);
        });
        setForm({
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
          translations: loadedTranslations,
          media: data.media ?? [],
          infoSections: (data.infoSections ?? []).map((s: InfoSection & { id: string }) => ({
            id: s.id,
            sortOrder: s.sortOrder,
            translations: locales.map((locale) => {
              const existing = s.translations.find((tr) => tr.locale === locale);
              return existing ?? { locale, title: "", description: "" };
            }),
          })),
          outrightSkus: (data.outrightSkus ?? []).map((o: OutrightSku) => ({
            id: o.id,
            sku: o.sku,
            duration: o.duration,
            durationUnit: o.durationUnit,
            sortOrder: o.sortOrder,
          })),
        });
        setStatus("idle");
      })
      .catch(() => {
        setLoadFailed(true);
        setStatus("error");
      });
  }, [isNew, params.id, router, retryCount]);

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

  // Auto-generate slug from Vietnamese name
  useEffect(() => {
    if (!isNew) return;
    const viName = form.translations.find((tr) => tr.locale === "vi")?.name ?? "";
    if (viName) {
      setForm((prev) => ({ ...prev, slug: slugify(viName) }));
    }
  }, [form.translations.find((tr) => tr.locale === "vi")?.name, isNew]);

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
      const url = isNew ? "/api/admin/sim-products" : `/api/admin/sim-products/${params.id}`;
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
    "w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500";
  const inputErrorCls =
    "w-full rounded-md border border-red-400 px-3 py-2 text-sm focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500";
  const labelCls = "mb-1 block text-sm font-medium text-gray-700";
  const cardCls = "rounded-lg border border-gray-200 bg-white p-6";

  const FieldError = ({ field }: { field: string }) => {
    const errors = fieldErrors[field];
    if (!errors?.length) return null;
    return (
      <div className="mt-1 text-xs text-red-600">
        {errors.map((msg, i) => <p key={i}>{msg}</p>)}
      </div>
    );
  };

  if (status === "loading") {
    return (
      <section className="space-y-4">
        <h1 className="text-2xl font-semibold text-gray-900">{t("common.loading")}</h1>
      </section>
    );
  }

  if (loadFailed) {
    return (
      <section className="space-y-4">
        <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-base font-medium text-red-700">Không thể tải dữ liệu sản phẩm</p>
          <p className="mt-1 text-sm text-red-600">Máy chủ đang bận hoặc quá tải. Vui lòng thử lại — dữ liệu hiện tại vẫn an toàn.</p>
          <div className="mt-4 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => setRetryCount((c) => c + 1)}
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Thử lại
            </button>
            <button
              type="button"
              onClick={() => router.push("/admin/sim-products")}
              className="rounded-md border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50"
            >
              {t("common.backToList")}
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-900">
          {isNew ? t("simProductEdit.newProduct") : t("simProductEdit.editProduct")}
        </h1>
        <div className="flex items-center gap-2">
          {status === "saved" && (
            <span className="rounded bg-green-50 px-3 py-1 text-sm font-medium text-green-700">
              {t("common.saved")}
            </span>
          )}
          {status === "error" && (
            <span className="rounded bg-red-50 px-3 py-1 text-sm font-medium text-red-700">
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
          <h2 className="mb-4 text-lg font-semibold text-gray-900">{t("simProductEdit.mediaSection")}</h2>
          <div className="space-y-4">
            <div className="flex flex-wrap gap-3">
              {form.media.map((m, idx) => (
                <div key={idx} className="group relative">
                  {m.type === "IMAGE" ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={m.url} alt="" className="h-24 w-24 rounded-md border object-cover" />
                  ) : (
                    <div className="flex h-24 w-24 items-center justify-center rounded-md border bg-gray-100 text-xs text-gray-500">
                      VIDEO
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => removeMedia(idx)}
                    className="absolute -right-2 -top-2 rounded-full bg-red-500 px-1.5 text-xs text-white opacity-0 group-hover:opacity-100"
                  >
                    x
                  </button>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-3">
              <input
                type="file"
                accept="image/*,video/*"
                className="text-sm text-gray-500 file:mr-3 file:rounded-md file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-medium file:text-blue-600 hover:file:bg-blue-100"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleMediaUpload(file);
                  e.target.value = "";
                }}
              />
              {uploadingMedia && <span className="text-xs text-gray-500">{t("common.uploading")}</span>}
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
                  className="rounded-md border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50"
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
          <h2 className="mb-4 text-lg font-semibold text-gray-900">{t("simProductEdit.productInfo")}</h2>
          <div className="grid gap-4">
            {/* Common fields */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className={labelCls}>{t("common.slug")}</label>
                <input
                  type="text"
                  className={fieldErrors.slug ? inputErrorCls : inputCls}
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
                  className={fieldErrors.sku ? inputErrorCls : inputCls}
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
            <div className="border-t border-gray-100 pt-4">
              <h3 className="mb-3 text-sm font-semibold text-gray-700">{t("simProductEdit.pricing")}</h3>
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
            <div className="border-t border-gray-100 pt-4">
              <LanguageTabs activeLocale={activeLocale} onChange={setActiveLocale} />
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
            <h2 className="text-lg font-semibold text-gray-900">{t("simProductEdit.additionalInfo")}</h2>
            <button
              type="button"
              onClick={addInfoSection}
              className="rounded-md border border-gray-300 px-3 py-1 text-sm hover:bg-gray-50"
            >
              {t("simProductEdit.addSection")}
            </button>
          </div>
          {form.infoSections.length === 0 ? (
            <p className="text-sm text-gray-400">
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
                  <div key={sIdx} className="rounded-md border border-gray-200 p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-700">
                        {t("simProductEdit.section")} {sIdx + 1} ({activeLocale.toUpperCase()})
                      </span>
                      <button
                        type="button"
                        onClick={() => removeInfoSection(sIdx)}
                        className="text-xs text-red-500 hover:text-red-700"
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
            <h2 className="text-lg font-semibold text-gray-900">{t("simProductEdit.outrightSkus")}</h2>
            <button
              type="button"
              onClick={addOutrightSku}
              className="rounded-md border border-gray-300 px-3 py-1 text-sm hover:bg-gray-50"
            >
              {t("simProductEdit.addOutrightSku")}
            </button>
          </div>
          <p className="mb-4 text-xs text-gray-500">{t("simProductEdit.outrightSkusHint")}</p>
          <FieldError field="outrightSkus" />
          {form.outrightSkus.length === 0 ? (
            <p className="text-sm text-gray-400">{t("simProductEdit.noOutrightSkus")}</p>
          ) : (
            <div className="space-y-3">
              {form.outrightSkus.map((o, idx) => (
                <div key={idx} className="grid items-end gap-3 rounded-md border border-gray-200 p-4 sm:grid-cols-[1fr_120px_140px_auto]">
                  <div>
                    <label className={labelCls}>{t("simProductEdit.outrightSku")}</label>
                    <input
                      type="text"
                      className={inputCls}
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
                    className="rounded-md border border-red-200 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                  >
                    {t("common.remove")}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Section 6: Status & Actions */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={status === "saving" || loadFailed}
              className="rounded-md bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {status === "saving" ? t("common.saving") : t("simProductEdit.saveProduct")}
            </button>
            <select
              className="rounded-md border border-gray-300 px-3 py-2 text-sm"
              value={form.status}
              onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
            >
              <option value="DRAFT">{t("common.draft")}</option>
              <option value="PUBLISHED">{t("common.published")}</option>
            </select>
            <label className="flex items-center gap-2 text-sm text-gray-700">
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
            className="rounded-md border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50"
          >
            {t("common.backToList")}
          </button>
        </div>
      </form>
    </section>
  );
}
