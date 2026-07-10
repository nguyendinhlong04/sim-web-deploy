"use client";

import { useState, useCallback } from "react";
import { Plus, Pencil, Trash2, X, FolderTree, Upload } from "lucide-react";
import { locales } from "@/i18n/routing";
import { useAdminLocale } from "@/contexts/AdminLocaleContext";

export type Category = {
  id: string;
  slug: string;
  name: string;
  imageUrl: string | null;
  parentId: string | null;
  sortOrder: number;
  status: string;
  translations: { locale: string; name: string; description: string | null }[];
  _count: { products: number };
};

type CatTranslation = { locale: string; name: string; description: string };

const emptyTranslation = (locale: string): CatTranslation => ({
  locale,
  name: "",
  description: "",
});

const emptyForm = {
  slug: "",
  imageUrl: "",
  parentId: "",
  sortOrder: 0,
  status: "PUBLISHED",
};

const inputCls =
  "h-[42px] w-full rounded-[11px] border border-[#E2E5EA] bg-white px-3.5 text-[13.5px] focus:border-accent focus:outline-none";
const labelCls = "mb-1.5 block text-[12.5px] font-semibold text-[#3F4754]";
const thCls =
  "px-[18px] py-[13px] font-mono text-[10.5px] font-semibold uppercase tracking-[.05em] text-[#9AA3B2]";

export default function CategoriesClient({
  initialCategories,
}: {
  initialCategories: Category[];
}) {
  const { t } = useAdminLocale();
  // Seeded from server-fetched data so the table paints immediately; refreshed
  // from the API only after a create/update/delete.
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [translations, setTranslations] = useState<CatTranslation[]>(
    locales.map((l) => emptyTranslation(l)),
  );
  const [activeLocale, setActiveLocale] = useState("vi");
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const currentT = translations.find((t) => t.locale === activeLocale)!;
  const viName = translations.find((t) => t.locale === "vi")?.name || "";

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/categories");
    const data = await res.json();
    setCategories(data.items || []);
  }, []);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setTranslations(locales.map((l) => emptyTranslation(l)));
    setActiveLocale("vi");
    setModal(true);
  }

  function openEdit(cat: Category) {
    setEditing(cat);
    setForm({
      slug: cat.slug,
      imageUrl: cat.imageUrl || "",
      parentId: cat.parentId || "",
      sortOrder: cat.sortOrder,
      status: cat.status,
    });
    const merged = locales.map((locale) => {
      const existing = cat.translations.find((t) => t.locale === locale);
      if (existing) {
        return {
          locale,
          name: existing.name || "",
          description: existing.description || "",
        };
      }
      if (locale === "vi") {
        return { locale: "vi", name: cat.name, description: "" };
      }
      return emptyTranslation(locale);
    });
    setTranslations(merged);
    setActiveLocale("vi");
    setModal(true);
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

  function updateTranslation(field: keyof CatTranslation, value: string) {
    setTranslations((prev) =>
      prev.map((t) =>
        t.locale === activeLocale ? { ...t, [field]: value } : t,
      ),
    );
  }

  async function handleSave() {
    setSaving(true);
    const filledTranslations = translations
      .filter((t) => t.name.trim() !== "")
      .map((t) => ({
        locale: t.locale,
        name: t.name,
        description: t.description || null,
      }));

    const viT = filledTranslations.find((t) => t.locale === "vi");
    const primaryName = viT?.name || filledTranslations[0]?.name || "";

    const payload = {
      slug: form.slug,
      name: primaryName,
      imageUrl: form.imageUrl || null,
      parentId: form.parentId || null,
      sortOrder: form.sortOrder,
      status: form.status,
      translations: filledTranslations,
    };

    const url = editing
      ? `/api/admin/categories/${editing.id}`
      : "/api/admin/categories";
    const method = editing ? "PUT" : "POST";

    await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    setSaving(false);
    setModal(false);
    load();
  }

  async function handleDelete(id: string) {
    if (!confirm(t("categories.confirmDelete"))) return;
    const res = await fetch(`/api/admin/categories/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      alert(
        data.error === "CATEGORY_HAS_PRODUCTS"
          ? t("categories.cannotDeleteHasProducts")
          : t("categories.confirmDelete")
      );
      return;
    }
    load();
  }

  async function handleImageUpload(file: File) {
    setUploadingImage(true);
    const fd = new FormData();
    fd.append("file", file);
    try {
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      if (res.ok) {
        const data = await res.json();
        if (data.url) {
          setForm((f) => ({ ...f, imageUrl: data.url }));
        }
      }
    } catch {
      /* ignore */
    }
    setUploadingImage(false);
  }

  return (
    <div className="mx-auto w-full max-w-[1100px]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-.02em] text-ink">{t("categories.title")}</h1>
          <p className="mt-1.5 text-[13.5px] text-ink-3">{t("categories.subtitle")}</p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 rounded-[11px] bg-accent px-[18px] py-[11px] text-[13.5px] font-semibold text-white transition-colors hover:bg-accent-dark"
        >
          <Plus className="h-[15px] w-[15px]" strokeWidth={2.2} />
          {t("categories.addCategory")}
        </button>
      </div>

      {categories.length === 0 ? (
        <div className="mt-[22px] rounded-[18px] border border-dashed border-[#E2E5EA] bg-white py-16 text-center">
          <FolderTree className="mx-auto h-10 w-10 text-[#C3CAD5]" strokeWidth={1.6} />
          <p className="mt-2 text-[13px] text-ink-3">{t("categories.noCategories")}</p>
        </div>
      ) : (
        <div className="mt-[22px] overflow-hidden rounded-[18px] border border-[#ECEEF2] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#ECEEF2] bg-[#FAFBFC]">
                  <th className={thCls}>{t("categories.name")}</th>
                  <th className={thCls}>{t("categories.tableSlug")}</th>
                  <th className={thCls}>{t("categories.tableProducts")}</th>
                  <th className={thCls}>{t("categories.tableOrder")}</th>
                  <th className={thCls}>{t("categories.tableStatus")}</th>
                  <th className={`${thCls} text-right`}>{t("categories.tableActions")}</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((cat) => {
                  const vi = cat.translations.find((t) => t.locale === "vi");
                  return (
                    <tr key={cat.id} className="border-t border-[#F2F3F6] transition-colors hover:bg-[#FAFBFC]">
                      <td className="px-[18px] py-[13px]">
                        <div className="flex items-center gap-[11px]">
                          <div className="h-8 w-8 flex-shrink-0 overflow-hidden rounded-[9px] bg-[repeating-linear-gradient(135deg,#F1F4F8_0_6px,#F7F9FC_6px_12px)]">
                            {cat.imageUrl && (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={cat.imageUrl}
                                alt=""
                                className="h-full w-full object-cover"
                              />
                            )}
                          </div>
                          <span className="text-[13.5px] font-semibold text-ink">{vi?.name || cat.name}</span>
                        </div>
                      </td>
                      <td className="px-[18px] py-[13px] font-mono text-xs text-[#8A93A3]">{cat.slug}</td>
                      <td className="px-[18px] py-[13px] text-[13px] text-ink-2">
                        {cat._count.products}
                      </td>
                      <td className="px-[18px] py-[13px] text-[13px] text-ink-2">{cat.sortOrder}</td>
                      <td className="px-[18px] py-[13px]">
                        <span
                          className={`inline-block rounded-badge px-[9px] py-[3px] font-mono text-[10px] font-semibold ${
                            cat.status === "PUBLISHED"
                              ? "bg-[#EAFBF2] text-ok"
                              : "bg-[#F2F4F7] text-[#8A93A3]"
                          }`}
                        >
                          {cat.status}
                        </span>
                      </td>
                      <td className="px-[18px] py-[13px]">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => openEdit(cat)}
                            className="flex h-[30px] w-[30px] items-center justify-center rounded-[9px] text-[#8A93A3] transition-colors hover:bg-[#F2F4F7] hover:text-accent"
                          >
                            <Pencil className="h-[15px] w-[15px]" strokeWidth={1.8} />
                          </button>
                          <button
                            onClick={() => handleDelete(cat.id)}
                            className="flex h-[30px] w-[30px] items-center justify-center rounded-[9px] text-[#8A93A3] transition-colors hover:bg-[#FDECEC] hover:text-danger"
                          >
                            <Trash2 className="h-[15px] w-[15px]" strokeWidth={1.8} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[rgba(14,17,22,.4)] px-5 py-16">
          <div className="w-full max-w-[560px] rounded-[20px] bg-white shadow-[0_30px_60px_-20px_rgba(0,0,0,.35)]">
            {/* Modal header */}
            <div className="flex items-center justify-between border-b border-line-soft px-[26px] py-[22px]">
              <h2 className="text-[17px] font-semibold text-ink">
                {editing ? t("categories.editCategory") : t("categories.addCategory")}
              </h2>
              <button
                onClick={() => setModal(false)}
                className="flex h-[30px] w-[30px] items-center justify-center rounded-[9px] text-[#8A93A3] transition-colors hover:bg-[#F2F4F7]"
              >
                <X className="h-[17px] w-[17px]" strokeWidth={1.8} />
              </button>
            </div>

            {/* Modal body */}
            <div className="flex max-h-[60vh] flex-col gap-[15px] overflow-y-auto px-[26px] py-[22px]">
              {/* Language tabs (segmented) */}
              <div className="flex flex-wrap gap-1 self-start rounded-[10px] bg-[#F2F4F7] p-1">
                {locales.map((locale) => (
                  <button
                    key={locale}
                    type="button"
                    onClick={() => setActiveLocale(locale)}
                    className={`rounded-[7px] px-3 py-1.5 text-xs transition-colors ${
                      activeLocale === locale
                        ? "bg-white font-semibold text-accent shadow-[0_1px_2px_rgba(0,0,0,.06)]"
                        : "font-medium text-[#8A93A3] hover:text-ink-2"
                    }`}
                  >
                    {locale.toUpperCase()}
                  </button>
                ))}
              </div>

              <div>
                <label className={labelCls}>
                  {t("categories.categoryName")} ({activeLocale.toUpperCase()})
                </label>
                <input
                  className={inputCls}
                  value={currentT.name}
                  onChange={(e) => {
                    updateTranslation("name", e.target.value);
                    if (!editing && activeLocale === "vi") {
                      setForm((f) => ({
                        ...f,
                        slug: slugify(e.target.value),
                      }));
                    }
                  }}
                  placeholder="Điện thoại cũ"
                />
              </div>
              <div>
                <label className={labelCls}>
                  {t("common.description")} ({activeLocale.toUpperCase()})
                </label>
                <textarea
                  className="w-full resize-y rounded-[11px] border border-[#E2E5EA] bg-white px-3.5 py-2.5 text-[13.5px] focus:border-accent focus:outline-none"
                  rows={2}
                  value={currentT.description}
                  onChange={(e) =>
                    updateTranslation("description", e.target.value)
                  }
                />
              </div>

              {/* Non-locale fields only shown on VI tab */}
              {activeLocale === "vi" && (
                <>
                  <div>
                    <label className={labelCls}>Slug</label>
                    <input
                      className={`${inputCls} font-mono`}
                      value={form.slug}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, slug: e.target.value }))
                      }
                      placeholder="dien-thoai-cu"
                    />
                  </div>
                  <div>
                    <label className={labelCls}>{t("categories.categoryImage")}</label>
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="group relative h-[60px] w-[60px] flex-shrink-0 overflow-hidden rounded-xl bg-[repeating-linear-gradient(135deg,#F1F4F8_0_7px,#F7F9FC_7px_14px)]">
                        {form.imageUrl && (
                          <>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={form.imageUrl}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setForm((f) => ({ ...f, imageUrl: "" }))
                              }
                              className="absolute right-1 top-1 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-[rgba(14,17,22,.55)] text-[11px] leading-none text-white opacity-0 transition-opacity group-hover:opacity-100"
                            >
                              ×
                            </button>
                          </>
                        )}
                      </div>
                      <label className="inline-flex cursor-pointer items-center gap-[7px] rounded-[10px] border-[1.5px] border-dashed border-[#C7D6F5] bg-[#F5F8FF] px-[15px] py-[9px] text-[12.5px] font-semibold text-accent transition-colors hover:bg-[#EDF3FF]">
                        <Upload className="h-3.5 w-3.5" strokeWidth={2} />
                        {form.imageUrl ? t("categories.changeImage") : t("categories.uploadImage")}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) void handleImageUpload(file);
                            e.target.value = "";
                          }}
                        />
                      </label>
                      {uploadingImage && (
                        <span className="text-xs text-ink-3">
                          {t("common.uploading")}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3.5">
                    <div>
                      <label className={labelCls}>{t("categories.parentCategory")}</label>
                      <select
                        className={inputCls}
                        value={form.parentId}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, parentId: e.target.value }))
                        }
                      >
                        <option value="">{t("categories.none")}</option>
                        {categories
                          .filter((c) => c.id !== editing?.id)
                          .map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.translations.find((t) => t.locale === "vi")
                                ?.name || c.name}
                            </option>
                          ))}
                      </select>
                    </div>
                    <div>
                      <label className={labelCls}>{t("common.sortOrder")}</label>
                      <input
                        type="number"
                        className={inputCls}
                        value={form.sortOrder}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            sortOrder: parseInt(e.target.value) || 0,
                          }))
                        }
                      />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>{t("common.status")}</label>
                    <select
                      className={inputCls}
                      value={form.status}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, status: e.target.value }))
                      }
                    >
                      <option value="PUBLISHED">PUBLISHED</option>
                      <option value="DRAFT">DRAFT</option>
                    </select>
                  </div>
                </>
              )}
            </div>

            {/* Modal footer */}
            <div className="flex justify-end gap-2.5 border-t border-line-soft px-[26px] py-[18px]">
              <button
                onClick={() => setModal(false)}
                className="rounded-[11px] border border-[#E2E5EA] bg-white px-[18px] py-2.5 text-[13.5px] font-semibold text-[#3F4754] transition-colors hover:bg-[#F7F8FA]"
              >
                {t("common.cancel")}
              </button>
              <button
                onClick={handleSave}
                disabled={saving || !form.slug || !viName}
                className="rounded-[11px] bg-accent px-[18px] py-2.5 text-[13.5px] font-semibold text-white transition-colors hover:bg-accent-dark disabled:opacity-50"
              >
                {saving ? t("common.saving") : editing ? t("common.update") : t("common.create")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
