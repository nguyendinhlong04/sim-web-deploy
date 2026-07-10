"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { locales } from "@/i18n/routing";
import dynamic from "next/dynamic";
import ProductPicker from "@/components/admin/ProductPicker";
import { X, Eye, Check, Globe, ChevronDown } from "lucide-react";
import { useAdminLocale } from "@/contexts/AdminLocaleContext";

const RichTextEditor = dynamic(
  () => import("@/components/admin/RichTextEditor"),
  { ssr: false }
);

type Translation = {
  locale: string;
  title: string;
  slug: string;
  metaTitle: string;
  metaDesc: string;
  content: string;
  excerpt: string;
  featuredImg: string;
};

type PickedProduct = {
  id: string;
  name: string;
  slug: string;
  salePrice?: number | null;
  originalPrice: number;
  imageUrl?: string;
};

type FormData = {
  slug: string;
  status: string;
  publishedAt: string;
  category: string;
  tags: string[];
  allowedLocales: string[];
  translations: Translation[];
  products: PickedProduct[];
};

// Raw post as serialized by the server component.
export type PostInitialData = {
  id: string;
  slug: string;
  status: string;
  publishedAt: string | null;
  category: string | null;
  tags: string[];
  allowedLocales: string[];
  translations: Partial<Translation>[];
  postProducts: {
    product: {
      id: string;
      name: string;
      slug: string;
      salePrice?: number | null;
      originalPrice: number;
      media?: { url: string }[];
    };
  }[];
};

const emptyTranslation = (locale: string): Translation => ({
  locale,
  title: "",
  slug: "",
  metaTitle: "",
  metaDesc: "",
  content: "",
  excerpt: "",
  featuredImg: "",
});

const emptyForm: FormData = {
  slug: "",
  status: "DRAFT",
  publishedAt: "",
  category: "",
  tags: [],
  allowedLocales: [],
  translations: locales.map((l) => emptyTranslation(l)),
  products: [],
};

function mapToForm(data: PostInitialData): FormData {
  return {
    slug: data.slug ?? "",
    status: data.status ?? "DRAFT",
    publishedAt: data.publishedAt ? data.publishedAt.slice(0, 10) : "",
    category: data.category ?? "",
    tags: data.tags ?? [],
    allowedLocales: data.allowedLocales ?? [],
    translations: locales.map((locale) => {
      const existing = data.translations?.find((tr) => tr.locale === locale);
      return existing ? { ...emptyTranslation(locale), ...existing } : emptyTranslation(locale);
    }),
    products: (data.postProducts || []).map((pp) => ({
      id: pp.product.id,
      name: pp.product.name,
      slug: pp.product.slug,
      salePrice: pp.product.salePrice,
      originalPrice: pp.product.originalPrice,
      imageUrl: pp.product.media?.[0]?.url,
    })),
  };
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

const CATEGORIES = ["news", "guides", "tips", "announcement", "review"];

export default function PostForm({
  initialData,
}: {
  initialData: PostInitialData | null;
}) {
  const router = useRouter();
  const { t } = useAdminLocale();
  const isNew = initialData == null;
  const postId = initialData?.id;
  const [form, setForm] = useState<FormData>(() =>
    initialData ? mapToForm(initialData) : emptyForm
  );
  const [activeLocale, setActiveLocale] = useState("vi");
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [uploadingImg, setUploadingImg] = useState(false);
  const [tagInput, setTagInput] = useState("");
  const [seoOpen, setSeoOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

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

  // The title used to auto-generate the primary slug: the Vietnamese one when
  // present, otherwise the first translation that has a title — so a post
  // written only in another language (Japanese, Thai, …) still gets a slug.
  const primaryTitle =
    form.translations.find((tr) => tr.locale === "vi")?.title?.trim() ||
    form.translations.find((tr) => tr.title.trim())?.title?.trim() ||
    "";

  // Auto-generate the primary slug from the primary title (new posts only).
  useEffect(() => {
    if (!isNew) return;
    const generated = slugify(primaryTitle);
    if (generated) {
      setForm((prev) => ({ ...prev, slug: generated }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [primaryTitle, isNew]);

  // Auto-generate per-locale slug from title
  useEffect(() => {
    if (!isNew) return;
    const title = currentTranslation.title;
    if (title) {
      updateTranslation("slug", slugify(title));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentTranslation.title, isNew]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("saving");
    setErrorMsg("");

    const filledTranslations = form.translations.filter((tr) => tr.title.trim() !== "");

    if (filledTranslations.length === 0) {
      alert(t("posts.validationFillTitle"));
      setStatus("idle");
      return;
    }

    // Guarantee a non-empty primary slug. slugify() yields "" for titles with
    // no Latin characters (Thai, Hindi, Myanmar, Japanese…), which the API
    // rejects (slug.min(1)); fall back to a timestamped slug in that case.
    let slug = form.slug.trim();
    if (!slug) {
      slug = slugify(filledTranslations[0].title) || `post-${Date.now()}`;
      setForm((prev) => ({ ...prev, slug }));
    }

    const payload = {
      slug,
      status: form.status,
      publishedAt: form.publishedAt || null,
      category: form.category || null,
      tags: form.tags,
      allowedLocales: form.allowedLocales,
      translations: filledTranslations.map((tr) => ({
        ...tr,
        slug: tr.slug || null,
        metaTitle: tr.metaTitle || null,
        metaDesc: tr.metaDesc || null,
        excerpt: tr.excerpt || null,
        featuredImg: tr.featuredImg || null,
      })),
      productIds: form.products.map((p) => p.id),
    };

    try {
      const url = isNew ? "/api/admin/posts" : `/api/admin/posts/${postId}`;
      const method = isNew ? "POST" : "PUT";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.status === 401) { router.push("/admin/login"); return; }
      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        const fieldErrors = errData?.details?.fieldErrors as
          | Record<string, string[]>
          | undefined;
        const detail = fieldErrors
          ? Object.entries(fieldErrors)
              .map(([field, msgs]) => `${field}: ${msgs.join(", ")}`)
              .join(" • ")
          : errData?.error;
        throw new Error(detail || "Save failed");
      }

      const data = await res.json();
      setStatus("saved");
      setTimeout(() => setStatus("idle"), 2000);

      if (isNew && data.id) {
        router.push(`/admin/posts/${data.id}`);
      }
    } catch (err) {
      setStatus("error");
      setErrorMsg(err instanceof Error ? err.message : "");
      setTimeout(() => setStatus("idle"), 4000);
    }
  };

  const handleFeaturedImgUpload = async (file: File) => {
    setUploadingImg(true);
    const fd = new FormData();
    fd.append("file", file);
    try {
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      if (res.ok) {
        const data = await res.json();
        if (data.url) updateTranslation("featuredImg", data.url);
      }
    } catch { /* ignore */ }
    setUploadingImg(false);
  };

  const addTag = () => {
    const tag = tagInput.trim().toLowerCase();
    if (tag && !form.tags.includes(tag)) {
      setForm((p) => ({ ...p, tags: [...p.tags, tag] }));
    }
    setTagInput("");
  };

  const removeTag = (tag: string) => {
    setForm((p) => ({ ...p, tags: p.tags.filter((tg) => tg !== tag) }));
  };

  const toggleLocale = (locale: string) => {
    setForm((p) => {
      const current = p.allowedLocales;
      if (current.includes(locale)) {
        return { ...p, allowedLocales: current.filter((l) => l !== locale) };
      }
      return { ...p, allowedLocales: [...current, locale] };
    });
  };

  const filledLocales = form.translations.filter((tr) => tr.title.trim()).map((tr) => tr.locale);

  const fieldCls = "w-full rounded-[10px] border border-[#E2E5EA] bg-white px-3.5 text-[13.5px] text-[#0E1116] focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent/25";
  const inputCls = `${fieldCls} h-10`;
  const textareaCls = `${fieldCls} py-2.5`;
  const labelCls = "mb-1.5 block text-[12.5px] font-semibold text-[#3F4754]";
  const cardCls = "rounded-[18px] border border-[#ECEEF2] bg-white p-[22px]";

  return (
    <section className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-[-.02em]">
          {isNew ? t("posts.newPost") : t("posts.editPost")}
        </h1>
        <div className="flex items-center gap-2.5">
          {status === "saved" && (
            <span className="flex items-center gap-1.5 rounded-badge bg-[#EAFBF2] px-3 py-1.5 text-[12px] font-semibold text-ok">
              <Check size={14} strokeWidth={2.2} /> {t("common.saved")}
            </span>
          )}
          {status === "error" && (
            <span className="max-w-md truncate rounded-badge bg-[#FDECEC] px-3 py-1.5 text-[12px] font-semibold text-danger" title={errorMsg || undefined}>
              {errorMsg || t("common.errorSaving")}
            </span>
          )}
          <button type="button" onClick={() => router.push("/admin/posts")}
            className="rounded-[11px] border border-[#E2E5EA] bg-white px-[18px] py-[10px] text-[13.5px] font-semibold text-[#3F4754] transition hover:border-ink">
            {t("common.backToList")}
          </button>
        </div>
      </div>

      {/* Language tabs with filled indicators */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1 rounded-[10px] bg-[#F2F4F7] p-1">
          {locales.map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setActiveLocale(l)}
              className={`rounded-lg px-3 py-1.5 font-mono text-[11px] font-semibold uppercase transition ${
                activeLocale === l
                  ? "bg-white text-accent shadow-sm"
                  : "text-ink-2 hover:text-[#0E1116]"
              }`}
            >
              {l.toUpperCase()}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-1">
          {locales.map((l) => (
            <span key={l} className={`inline-block h-2 w-2 rounded-full ${filledLocales.includes(l) ? "bg-ok" : "bg-[#D8DCE3]"}`}
              title={`${l.toUpperCase()}: ${filledLocales.includes(l) ? t("posts.hasContent") : t("posts.empty")}`} />
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
          {/* Left column - Main content */}
          <div className="space-y-5">
            {/* Title */}
            <div className={cardCls}>
              <input
                type="text"
                value={currentTranslation.title}
                onChange={(e) => updateTranslation("title", e.target.value)}
                placeholder={t("posts.postTitle")}
                className="w-full border-0 bg-transparent text-[22px] font-semibold tracking-[-.015em] text-[#0E1116] placeholder:text-[#C3C9D4] focus:outline-none focus:ring-0"
              />
              <div className="mt-2.5 flex items-center gap-2 font-mono text-[11px] text-[#9AA3B2]">
                <span>/{activeLocale}/tin-tuc/</span>
                <input
                  type="text"
                  value={currentTranslation.slug}
                  onChange={(e) => updateTranslation("slug", e.target.value)}
                  placeholder="per-locale-slug"
                  className="flex-1 rounded-[8px] border border-[#E2E5EA] px-2 py-1 font-mono text-[11px] text-ink-2 focus:border-accent focus:outline-none"
                />
              </div>
            </div>

            {/* Excerpt */}
            <div className={cardCls}>
              <label className={labelCls}>{t("posts.excerpt")} ({activeLocale.toUpperCase()})</label>
              <textarea
                className={textareaCls}
                rows={2}
                value={currentTranslation.excerpt}
                onChange={(e) => updateTranslation("excerpt", e.target.value)}
                placeholder={t("posts.excerptPlaceholder")}
              />
            </div>

            {/* Content */}
            <div className={cardCls}>
              <label className={labelCls}>{t("posts.content")} ({activeLocale.toUpperCase()})</label>
              <RichTextEditor
                value={currentTranslation.content}
                onChange={(html) => updateTranslation("content", html)}
                placeholder="Write your post content here..."
                minHeight="400px"
              />
            </div>

            {/* Products */}
            <div className={cardCls}>
              <h3 className="mb-3 text-[13px] font-semibold text-[#0E1116]">{t("posts.embeddedProducts")}</h3>
              <ProductPicker
                selectedProducts={form.products}
                onChange={(products) => setForm((p) => ({ ...p, products }))}
              />
            </div>
          </div>

          {/* Right sidebar */}
          <div className="space-y-4">
            {/* Publish */}
            <div className={cardCls}>
              <h3 className="mb-3 text-[13px] font-semibold text-[#0E1116]">{t("posts.publish")}</h3>
              <div className="space-y-3">
                <div>
                  <label className={labelCls}>{t("common.status")}</label>
                  <select className={inputCls} value={form.status}
                    onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}>
                    <option value="DRAFT">{t("common.draft")}</option>
                    <option value="PUBLISHED">{t("common.published")}</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>{t("posts.publishDate")}</label>
                  <input type="date" className={inputCls} value={form.publishedAt}
                    onChange={(e) => setForm((p) => ({ ...p, publishedAt: e.target.value }))} />
                </div>
                <button type="submit" disabled={status === "saving"}
                  className="w-full rounded-[11px] bg-accent px-4 py-[11px] text-[13.5px] font-semibold text-white transition hover:bg-accent-dark disabled:opacity-50">
                  {status === "saving" ? t("common.saving") : isNew ? t("posts.createPost") : t("posts.savePost")}
                </button>
              </div>
            </div>

            {/* Post slug */}
            <div className={cardCls}>
              <h3 className="mb-3 text-[13px] font-semibold text-[#0E1116]">{t("posts.postSlug")}</h3>
              <input type="text" className={`${inputCls} font-mono`} value={form.slug}
                onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                placeholder="auto-generated-from-title" />
              <p className="mt-1.5 text-[11.5px] text-[#A6AEBB]">{t("posts.slugHint")}</p>
            </div>

            {/* Category */}
            <div className={cardCls}>
              <h3 className="mb-3 text-[13px] font-semibold text-[#0E1116]">{t("posts.category")}</h3>
              <div className="relative">
                <select className={`${inputCls} appearance-none pr-8`} value={form.category}
                  onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}>
                  <option value="">{t("posts.selectCategory")}</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                  ))}
                </select>
                <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-3" />
              </div>
            </div>

            {/* Tags */}
            <div className={cardCls}>
              <h3 className="mb-3 text-[13px] font-semibold text-[#0E1116]">{t("posts.tags")}</h3>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {form.tags.map((tag) => (
                  <span key={tag}
                    className="inline-flex items-center gap-1 rounded-badge bg-[#EFF6FF] px-2.5 py-1 text-xs font-medium text-accent">
                    {tag}
                    <button type="button" onClick={() => removeTag(tag)} className="hover:text-danger">
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-1.5">
                <input type="text" className={inputCls} value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addTag(); } }}
                  placeholder={t("posts.addTag")} />
                <button type="button" onClick={addTag}
                  className="h-10 shrink-0 rounded-[10px] border border-[#E2E5EA] bg-white px-3 text-[13px] font-semibold text-[#3F4754] transition hover:bg-[#F5F6F9]">
                  {t("common.add")}
                </button>
              </div>
            </div>

            {/* Allowed locales */}
            <div className={cardCls}>
              <h3 className="mb-1 text-[13px] font-semibold text-[#0E1116] flex items-center gap-1.5">
                <Globe size={14} strokeWidth={1.8} className="text-accent" /> {t("posts.languageVisibility")}
              </h3>
              <p className="mb-3 text-[11.5px] text-[#A6AEBB]">{t("posts.languageVisibilityHint")}</p>
              <div className="grid grid-cols-4 gap-2">
                {locales.map((l) => (
                  <label key={l} className="flex items-center gap-1.5 font-mono text-[11px] font-medium text-ink-2">
                    <input type="checkbox"
                      checked={form.allowedLocales.includes(l)}
                      onChange={() => toggleLocale(l)}
                      className="h-3.5 w-3.5 rounded border-[#D8DCE3] text-accent focus:ring-accent" />
                    {l.toUpperCase()}
                  </label>
                ))}
              </div>
            </div>

            {/* Featured Image */}
            <div className={cardCls}>
              <h3 className="mb-3 text-[13px] font-semibold text-[#0E1116]">
                {t("posts.featuredImage")} ({activeLocale.toUpperCase()})
              </h3>
              {currentTranslation.featuredImg ? (
                <div className="group relative mb-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={currentTranslation.featuredImg} alt="Featured"
                    className="w-full rounded-[13px] border border-[#ECEEF2] object-cover" style={{ maxHeight: 200 }} />
                  <button type="button" onClick={() => updateTranslation("featuredImg", "")}
                    className="absolute right-1.5 top-1.5 rounded-full bg-[rgba(14,17,22,.6)] p-1 text-white opacity-0 transition group-hover:opacity-100">
                    <X size={14} />
                  </button>
                </div>
              ) : (
                <div className="mb-3 flex h-28 w-full items-center justify-center rounded-[13px] bg-[repeating-linear-gradient(135deg,#F1F4F8_0_10px,#F7F9FC_10px_20px)] text-[13px] text-[#A6AEBB]">
                  {t("common.noImage")}
                </div>
              )}
              <input type="file" accept="image/*"
                className="w-full text-[12px] text-ink-3 file:mr-3 file:cursor-pointer file:rounded-[10px] file:border file:border-dashed file:border-[#C7D6F5] file:bg-[#F5F8FF] file:px-[15px] file:py-[9px] file:text-[12.5px] file:font-semibold file:text-accent hover:file:bg-[#EFF6FF]"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleFeaturedImgUpload(file);
                  e.target.value = "";
                }} />
              {uploadingImg && <span className="ml-2 text-xs text-ink-3">{t("common.uploading")}</span>}
              <input type="text" className={`${inputCls} mt-2`} value={currentTranslation.featuredImg}
                onChange={(e) => updateTranslation("featuredImg", e.target.value)}
                placeholder={t("posts.orPasteImageUrl")} />
            </div>

            {/* SEO */}
            <div className={cardCls}>
              <button type="button" onClick={() => setSeoOpen(!seoOpen)}
                className="flex w-full items-center justify-between text-[13px] font-semibold text-[#0E1116]">
                <span className="flex items-center gap-1.5">
                  <Eye size={14} strokeWidth={1.8} className="text-accent" /> {t("posts.seo")} ({activeLocale.toUpperCase()})
                </span>
                <ChevronDown size={14} className={`text-ink-3 transition ${seoOpen ? "rotate-180" : ""}`} />
              </button>
              {seoOpen && (
                <div className="mt-3 space-y-3">
                  <div>
                    <label className={labelCls}>{t("posts.metaTitle")}</label>
                    <input type="text" className={inputCls} value={currentTranslation.metaTitle}
                      onChange={(e) => updateTranslation("metaTitle", e.target.value)}
                      placeholder={t("posts.metaTitlePlaceholder")} />
                    <p className="mt-1 text-[11px] text-[#A6AEBB]">
                      {(currentTranslation.metaTitle || currentTranslation.title).length}/60 characters
                    </p>
                  </div>
                  <div>
                    <label className={labelCls}>{t("posts.metaDescription")}</label>
                    <textarea className={textareaCls} rows={2} value={currentTranslation.metaDesc}
                      onChange={(e) => updateTranslation("metaDesc", e.target.value)}
                      placeholder={t("posts.metaDescPlaceholder")} />
                    <p className="mt-1 text-[11px] text-[#A6AEBB]">
                      {(currentTranslation.metaDesc || "").length}/160 characters
                    </p>
                  </div>
                  {/* SEO Preview */}
                  <div className="rounded-[13px] border border-[#F0F2F5] bg-[#FAFBFC] p-3.5">
                    <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[.08em] text-[#9AA3B2]">{t("posts.preview")}</p>
                    <p className="text-sm font-medium text-accent line-clamp-1">
                      {currentTranslation.metaTitle || currentTranslation.title || "Post Title"}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-ok">
                      example.com/{activeLocale}/tin-tuc/{currentTranslation.slug || form.slug || "slug"}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-2 line-clamp-2">
                      {currentTranslation.metaDesc || currentTranslation.excerpt || "Post description will appear here..."}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </form>
    </section>
  );
}
