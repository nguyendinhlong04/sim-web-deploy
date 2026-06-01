"use client";

import { useEffect, useState, useCallback } from "react";
import { Plus, Pencil, Trash2, X, FolderTree, ImageIcon } from "lucide-react";
import { locales } from "@/i18n/routing";
import LanguageTabs from "@/components/admin/LanguageTabs";
import { useAdminLocale } from "@/contexts/AdminLocaleContext";

type Category = {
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
  "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none";

export default function AdminCategoriesPage() {
  const { t } = useAdminLocale();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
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
    setLoading(true);
    const res = await fetch("/api/admin/categories");
    const data = await res.json();
    setCategories(data.items || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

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
      .replace(/[\u0300-\u036f]/g, "")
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
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t("categories.title")}</h1>
          <p className="text-sm text-gray-500">{t("categories.subtitle")}</p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          {t("categories.addCategory")}
        </button>
      </div>

      {loading ? (
        <p className="text-gray-500">{t("common.loading")}</p>
      ) : categories.length === 0 ? (
        <div className="rounded-lg border-2 border-dashed border-gray-300 py-16 text-center">
          <FolderTree className="mx-auto h-10 w-10 text-gray-400" />
          <p className="mt-2 text-gray-500">{t("categories.noCategories")}</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">{t("categories.name")}</th>
                <th className="px-4 py-3">{t("categories.tableSlug")}</th>
                <th className="px-4 py-3">{t("categories.tableProducts")}</th>
                <th className="px-4 py-3">{t("categories.tableOrder")}</th>
                <th className="px-4 py-3">{t("categories.tableStatus")}</th>
                <th className="px-4 py-3 text-right">{t("categories.tableActions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {categories.map((cat) => {
                const vi = cat.translations.find((t) => t.locale === "vi");
                return (
                  <tr key={cat.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-900">
                      <div className="flex items-center gap-3">
                        {cat.imageUrl && (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={cat.imageUrl}
                            alt=""
                            className="h-8 w-8 rounded object-cover"
                          />
                        )}
                        {vi?.name || cat.name}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-500">{cat.slug}</td>
                    <td className="px-4 py-3 text-gray-500">
                      {cat._count.products}
                    </td>
                    <td className="px-4 py-3 text-gray-500">{cat.sortOrder}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          cat.status === "PUBLISHED"
                            ? "bg-green-100 text-green-700"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {cat.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => openEdit(cat)}
                        className="mr-2 rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-blue-600"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(cat.id)}
                        className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">
                {editing ? t("categories.editCategory") : t("categories.addCategory")}
              </h2>
              <button
                onClick={() => setModal(false)}
                className="rounded p-1 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Language Tabs */}
            <div className="mb-4">
              <LanguageTabs
                activeLocale={activeLocale}
                onChange={setActiveLocale}
              />
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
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
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  {t("common.description")} ({activeLocale.toUpperCase()})
                </label>
                <textarea
                  className={inputCls}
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
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Slug
                    </label>
                    <input
                      className={inputCls}
                      value={form.slug}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, slug: e.target.value }))
                      }
                      placeholder="dien-thoai-cu"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      {t("categories.categoryImage")}
                    </label>
                    {form.imageUrl ? (
                      <div className="group relative mb-2 inline-block">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={form.imageUrl}
                          alt=""
                          className="h-24 w-24 rounded-lg border object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setForm((f) => ({ ...f, imageUrl: "" }))
                          }
                          className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] text-white opacity-0 transition-opacity group-hover:opacity-100"
                        >
                          ×
                        </button>
                      </div>
                    ) : null}
                    <div className="flex items-center gap-3">
                      <label className="cursor-pointer rounded-lg border-2 border-dashed border-gray-300 px-4 py-2 text-sm text-gray-600 transition-colors hover:border-blue-400 hover:bg-blue-50 hover:text-blue-600">
                        <span className="flex items-center gap-2">
                          <ImageIcon className="h-4 w-4" />
                          {form.imageUrl ? t("categories.changeImage") : t("categories.uploadImage")}
                        </span>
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
                        <span className="text-xs text-gray-500">
                          {t("common.uploading")}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">
                        {t("categories.parentCategory")}
                      </label>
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
                      <label className="mb-1 block text-sm font-medium text-gray-700">
                        {t("common.sortOrder")}
                      </label>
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
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      {t("common.status")}
                    </label>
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

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setModal(false)}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
              >
                {t("common.cancel")}
              </button>
              <button
                onClick={handleSave}
                disabled={saving || !form.slug || !viName}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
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
