"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { locales } from "@/i18n/routing";
import LanguageTabs from "@/components/admin/LanguageTabs";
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

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

const CATEGORIES = ["news", "guides", "tips", "announcement", "review"];

type PageProps = { params: { id: string } };

export default function AdminPostEditPage({ params }: PageProps) {
  const router = useRouter();
  const { t } = useAdminLocale();
  const isNew = params.id === "new";
  const [form, setForm] = useState<FormData>(emptyForm);
  const [activeLocale, setActiveLocale] = useState("vi");
  const [status, setStatus] = useState<"idle" | "loading" | "saving" | "saved" | "error">(
    isNew ? "idle" : "loading"
  );
  const [uploadingImg, setUploadingImg] = useState(false);
  const [tagInput, setTagInput] = useState("");
  const [seoOpen, setSeoOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (isNew) return;
    fetch(`/api/admin/posts/${params.id}`)
      .then((r) => {
        if (r.status === 401) { router.push("/admin/login"); return null; }
        if (r.status === 404) { router.push("/admin/posts"); return null; }
        return r.json();
      })
      .then((data) => {
        if (!data) return;
        const loadedTranslations = locales.map((locale) => {
          const existing = data.translations?.find((tr: Translation) => tr.locale === locale);
          return existing ? { ...emptyTranslation(locale), ...existing } : emptyTranslation(locale);
        });
        type PostProductResponse = {
          product: {
            id: string;
            name: string;
            slug: string;
            salePrice?: number | null;
            originalPrice: number;
            media?: { url: string }[];
          };
        };
        const loadedProducts: PickedProduct[] = (data.postProducts || []).map((pp: PostProductResponse) => ({
          id: pp.product.id,
          name: pp.product.name,
          slug: pp.product.slug,
          salePrice: pp.product.salePrice,
          originalPrice: pp.product.originalPrice,
          imageUrl: pp.product.media?.[0]?.url,
        }));
        setForm({
          slug: data.slug ?? "",
          status: data.status ?? "DRAFT",
          publishedAt: data.publishedAt ? data.publishedAt.slice(0, 10) : "",
          category: data.category ?? "",
          tags: data.tags ?? [],
          allowedLocales: data.allowedLocales ?? [],
          translations: loadedTranslations,
          products: loadedProducts,
        });
        setStatus("idle");
      })
      .catch(() => setStatus("error"));
  }, [isNew, params.id, router]);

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
  // slugify() returns "" for scripts with no Latin characters (Thai, Hindi,
  // Myanmar, Japanese…); in that case we leave the field untouched and fall
  // back to a generated slug at submit time instead of clobbering it.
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
      const url = isNew ? "/api/admin/posts" : `/api/admin/posts/${params.id}`;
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

  const inputCls = "w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500";
  const labelCls = "mb-1 block text-sm font-medium text-gray-700";
  const cardCls = "rounded-lg border border-gray-200 bg-white p-5";

  if (status === "loading") {
    return (
      <section className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
      </section>
    );
  }

  return (
    <section className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-900">
          {isNew ? t("posts.newPost") : t("posts.editPost")}
        </h1>
        <div className="flex items-center gap-2">
          {status === "saved" && (
            <span className="flex items-center gap-1 rounded bg-green-50 px-3 py-1 text-sm font-medium text-green-700">
              <Check size={14} /> {t("common.saved")}
            </span>
          )}
          {status === "error" && (
            <span className="max-w-md truncate rounded bg-red-50 px-3 py-1 text-sm font-medium text-red-700" title={errorMsg || undefined}>
              {errorMsg || t("common.errorSaving")}
            </span>
          )}
          <button type="button" onClick={() => router.push("/admin/posts")}
            className="rounded-md border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50">
            {t("common.backToList")}
          </button>
        </div>
      </div>

      {/* Language tabs with filled indicators */}
      <div className="flex items-center gap-2">
        <LanguageTabs activeLocale={activeLocale} onChange={setActiveLocale} />
        <div className="ml-auto flex items-center gap-1">
          {locales.map((l) => (
            <span key={l} className={`inline-block h-2 w-2 rounded-full ${filledLocales.includes(l) ? "bg-green-500" : "bg-gray-300"}`}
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
                className="w-full border-0 bg-transparent text-2xl font-bold text-gray-900 placeholder:text-gray-300 focus:outline-none focus:ring-0"
              />
              <div className="mt-2 flex items-center gap-2 text-xs text-gray-400">
                <span>/{activeLocale}/tin-tuc/</span>
                <input
                  type="text"
                  value={currentTranslation.slug}
                  onChange={(e) => updateTranslation("slug", e.target.value)}
                  placeholder="per-locale-slug"
                  className="flex-1 rounded border border-gray-200 px-2 py-1 text-xs focus:border-blue-400 focus:outline-none"
                />
              </div>
            </div>

            {/* Excerpt */}
            <div className={cardCls}>
              <label className={labelCls}>{t("posts.excerpt")} ({activeLocale.toUpperCase()})</label>
              <textarea
                className={inputCls}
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
              <h3 className="mb-3 text-sm font-semibold text-gray-900">{t("posts.embeddedProducts")}</h3>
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
              <h3 className="mb-3 text-sm font-semibold text-gray-900">{t("posts.publish")}</h3>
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
                  className="w-full rounded-md bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
                  {status === "saving" ? t("common.saving") : isNew ? t("posts.createPost") : t("posts.savePost")}
                </button>
              </div>
            </div>

            {/* Post slug */}
            <div className={cardCls}>
              <h3 className="mb-3 text-sm font-semibold text-gray-900">{t("posts.postSlug")}</h3>
              <input type="text" className={inputCls} value={form.slug}
                onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                placeholder="auto-generated-from-title" />
              <p className="mt-1 text-xs text-gray-400">{t("posts.slugHint")}</p>
            </div>

            {/* Category */}
            <div className={cardCls}>
              <h3 className="mb-3 text-sm font-semibold text-gray-900">{t("posts.category")}</h3>
              <div className="relative">
                <select className={inputCls} value={form.category}
                  onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}>
                  <option value="">{t("posts.selectCategory")}</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                  ))}
                </select>
                <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
              </div>
            </div>

            {/* Tags */}
            <div className={cardCls}>
              <h3 className="mb-3 text-sm font-semibold text-gray-900">{t("posts.tags")}</h3>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {form.tags.map((tag) => (
                  <span key={tag}
                    className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                    {tag}
                    <button type="button" onClick={() => removeTag(tag)} className="hover:text-red-500">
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
                  className="shrink-0 rounded-md bg-gray-100 px-3 py-2 text-sm hover:bg-gray-200">
                  {t("common.add")}
                </button>
              </div>
            </div>

            {/* Allowed locales */}
            <div className={cardCls}>
              <h3 className="mb-1 text-sm font-semibold text-gray-900 flex items-center gap-1.5">
                <Globe size={14} /> {t("posts.languageVisibility")}
              </h3>
              <p className="mb-3 text-xs text-gray-400">{t("posts.languageVisibilityHint")}</p>
              <div className="grid grid-cols-4 gap-2">
                {locales.map((l) => (
                  <label key={l} className="flex items-center gap-1.5 text-xs">
                    <input type="checkbox"
                      checked={form.allowedLocales.includes(l)}
                      onChange={() => toggleLocale(l)}
                      className="h-3.5 w-3.5 rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                    {l.toUpperCase()}
                  </label>
                ))}
              </div>
            </div>

            {/* Featured Image */}
            <div className={cardCls}>
              <h3 className="mb-3 text-sm font-semibold text-gray-900">
                {t("posts.featuredImage")} ({activeLocale.toUpperCase()})
              </h3>
              {currentTranslation.featuredImg ? (
                <div className="group relative mb-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={currentTranslation.featuredImg} alt="Featured"
                    className="w-full rounded-lg border object-cover" style={{ maxHeight: 200 }} />
                  <button type="button" onClick={() => updateTranslation("featuredImg", "")}
                    className="absolute right-1.5 top-1.5 rounded-full bg-black/60 p-1 text-white opacity-0 transition group-hover:opacity-100">
                    <X size={14} />
                  </button>
                </div>
              ) : (
                <div className="mb-3 flex h-28 w-full items-center justify-center rounded-lg border-2 border-dashed border-gray-300 text-sm text-gray-400">
                  {t("common.noImage")}
                </div>
              )}
              <input type="file" accept="image/*"
                className="text-sm text-gray-500 file:mr-3 file:rounded-md file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-blue-600 hover:file:bg-blue-100"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleFeaturedImgUpload(file);
                  e.target.value = "";
                }} />
              {uploadingImg && <span className="ml-2 text-xs text-gray-500">{t("common.uploading")}</span>}
              <input type="text" className={`${inputCls} mt-2`} value={currentTranslation.featuredImg}
                onChange={(e) => updateTranslation("featuredImg", e.target.value)}
                placeholder={t("posts.orPasteImageUrl")} />
            </div>

            {/* SEO */}
            <div className={cardCls}>
              <button type="button" onClick={() => setSeoOpen(!seoOpen)}
                className="flex w-full items-center justify-between text-sm font-semibold text-gray-900">
                <span className="flex items-center gap-1.5">
                  <Eye size={14} /> {t("posts.seo")} ({activeLocale.toUpperCase()})
                </span>
                <ChevronDown size={14} className={`transition ${seoOpen ? "rotate-180" : ""}`} />
              </button>
              {seoOpen && (
                <div className="mt-3 space-y-3">
                  <div>
                    <label className={labelCls}>{t("posts.metaTitle")}</label>
                    <input type="text" className={inputCls} value={currentTranslation.metaTitle}
                      onChange={(e) => updateTranslation("metaTitle", e.target.value)}
                      placeholder={t("posts.metaTitlePlaceholder")} />
                    <p className="mt-0.5 text-[11px] text-gray-400">
                      {(currentTranslation.metaTitle || currentTranslation.title).length}/60 characters
                    </p>
                  </div>
                  <div>
                    <label className={labelCls}>{t("posts.metaDescription")}</label>
                    <textarea className={inputCls} rows={2} value={currentTranslation.metaDesc}
                      onChange={(e) => updateTranslation("metaDesc", e.target.value)}
                      placeholder={t("posts.metaDescPlaceholder")} />
                    <p className="mt-0.5 text-[11px] text-gray-400">
                      {(currentTranslation.metaDesc || "").length}/160 characters
                    </p>
                  </div>
                  {/* SEO Preview */}
                  <div className="rounded-lg bg-gray-50 p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 mb-2">{t("posts.preview")}</p>
                    <p className="text-sm font-medium text-blue-800 line-clamp-1">
                      {currentTranslation.metaTitle || currentTranslation.title || "Post Title"}
                    </p>
                    <p className="text-xs text-green-700 mt-0.5">
                      example.com/{activeLocale}/tin-tuc/{currentTranslation.slug || form.slug || "slug"}
                    </p>
                    <p className="text-xs text-gray-600 mt-0.5 line-clamp-2">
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
