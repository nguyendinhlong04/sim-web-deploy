"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import LanguageTabs from "@/components/admin/LanguageTabs";
import { locales } from "@/i18n/routing";
import { useAdminLocale } from "@/contexts/AdminLocaleContext";

// ── Types ─────────────────────────────────────────────────

type Translation = {
  title: string;
  subtitle: string;
  description: string;
  buttonText: string;
  buttonUrl: string;
};

type Section = {
  sectionType: string;
  sectionKey: string;
  sortOrder: number;
  gridSize: string;
  imageUrl: string;
  extraData: string;
  status: string;
  translations: Record<string, Translation>;
};

const emptyTranslation = (): Translation => ({
  title: "",
  subtitle: "",
  description: "",
  buttonText: "",
  buttonUrl: "",
});

const SECTION_TYPES = ["HERO", "MISSION", "VISION", "VALUE", "STAT", "GALLERY", "CTA"] as const;
type SectionType = (typeof SECTION_TYPES)[number];

const TAB_KEYS: Record<SectionType, string> = {
  HERO: "about.hero",
  MISSION: "about.mission",
  VISION: "about.vision",
  VALUE: "about.values",
  STAT: "about.stats",
  GALLERY: "about.gallery",
  CTA: "about.cta",
};

const GRID_SIZES = ["SMALL", "MEDIUM", "LARGE"] as const;

// ── Helpers ───────────────────────────────────────────────

function buildDefaultSections(): Section[] {
  return [
    {
      sectionType: "HERO",
      sectionKey: "hero",
      sortOrder: 0,
      gridSize: "LARGE",
      imageUrl: "",
      extraData: "",
      status: "PUBLISHED",
      translations: Object.fromEntries(locales.map((l) => [l, emptyTranslation()])),
    },
    {
      sectionType: "MISSION",
      sectionKey: "mission",
      sortOrder: 1,
      gridSize: "MEDIUM",
      imageUrl: "",
      extraData: JSON.stringify({ icon: "" }),
      status: "PUBLISHED",
      translations: Object.fromEntries(locales.map((l) => [l, emptyTranslation()])),
    },
    {
      sectionType: "VISION",
      sectionKey: "vision",
      sortOrder: 2,
      gridSize: "SMALL",
      imageUrl: "",
      extraData: JSON.stringify({ icon: "" }),
      status: "PUBLISHED",
      translations: Object.fromEntries(locales.map((l) => [l, emptyTranslation()])),
    },
    ...Array.from({ length: 3 }, (_, i) => ({
      sectionType: "VALUE" as const,
      sectionKey: `value_${i + 1}`,
      sortOrder: 3 + i,
      gridSize: "SMALL" as const,
      imageUrl: "",
      extraData: JSON.stringify({ icon: "" }),
      status: "PUBLISHED" as const,
      translations: Object.fromEntries(locales.map((l) => [l, emptyTranslation()])),
    })),
    ...Array.from({ length: 4 }, (_, i) => ({
      sectionType: "STAT" as const,
      sectionKey: `stat_${i + 1}`,
      sortOrder: 6 + i,
      gridSize: "SMALL" as const,
      imageUrl: "",
      extraData: JSON.stringify({ statValue: "" }),
      status: "PUBLISHED" as const,
      translations: Object.fromEntries(locales.map((l) => [l, emptyTranslation()])),
    })),
    {
      sectionType: "GALLERY",
      sectionKey: "gallery_1",
      sortOrder: 10,
      gridSize: "LARGE",
      imageUrl: "",
      extraData: JSON.stringify({ images: [] }),
      status: "PUBLISHED",
      translations: Object.fromEntries(locales.map((l) => [l, emptyTranslation()])),
    },
    {
      sectionType: "CTA",
      sectionKey: "cta",
      sortOrder: 11,
      gridSize: "LARGE",
      imageUrl: "",
      extraData: "",
      status: "PUBLISHED",
      translations: Object.fromEntries(locales.map((l) => [l, emptyTranslation()])),
    },
  ];
}

function apiToState(
  apiSections: {
    sectionType: string;
    sectionKey: string;
    sortOrder: number;
    gridSize: string;
    imageUrl: string | null;
    extraData: string | null;
    status: string;
    translations: {
      locale: string;
      title: string;
      subtitle: string | null;
      description: string | null;
      buttonText: string | null;
      buttonUrl: string | null;
    }[];
  }[]
): Section[] {
  if (!apiSections.length) return buildDefaultSections();

  return apiSections.map((s) => {
    const transMap: Record<string, Translation> = {};
    for (const loc of locales) {
      const found = s.translations.find((t) => t.locale === loc);
      transMap[loc] = found
        ? {
            title: found.title ?? "",
            subtitle: found.subtitle ?? "",
            description: found.description ?? "",
            buttonText: found.buttonText ?? "",
            buttonUrl: found.buttonUrl ?? "",
          }
        : emptyTranslation();
    }
    return {
      sectionType: s.sectionType,
      sectionKey: s.sectionKey,
      sortOrder: s.sortOrder,
      gridSize: s.gridSize,
      imageUrl: s.imageUrl ?? "",
      extraData: s.extraData ?? "",
      status: s.status,
      translations: transMap,
    };
  });
}

function stateToApi(sections: Section[]) {
  return sections.map((s) => ({
    sectionType: s.sectionType,
    sectionKey: s.sectionKey,
    sortOrder: s.sortOrder,
    gridSize: s.gridSize,
    imageUrl: s.imageUrl || undefined,
    extraData: s.extraData || undefined,
    status: s.status,
    translations: locales.map((locale) => ({
      locale,
      title: s.translations[locale]?.title ?? "",
      subtitle: s.translations[locale]?.subtitle || undefined,
      description: s.translations[locale]?.description || undefined,
      buttonText: s.translations[locale]?.buttonText || undefined,
      buttonUrl: s.translations[locale]?.buttonUrl || undefined,
    })),
  }));
}

// ── Component ─────────────────────────────────────────────

export default function AdminAboutPage() {
  const router = useRouter();
  const { t } = useAdminLocale();
  const [sections, setSections] = useState<Section[]>(buildDefaultSections());
  const [activeTab, setActiveTab] = useState<SectionType>("HERO");
  const [activeLocale, setActiveLocale] = useState("vi");
  const [status, setStatus] = useState<"loading" | "idle" | "saving" | "saved" | "error">("loading");

  useEffect(() => {
    fetch("/api/admin/about")
      .then((res) => {
        if (res.status === 401) {
          router.push("/admin/login");
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (!data) return;
        setSections(apiToState(data.sections ?? []));
        setStatus("idle");
      })
      .catch(() => {
        setStatus("idle");
      });
  }, [router]);

  const updateSection = useCallback(
    (key: string, field: keyof Section, value: string | number) => {
      setSections((prev) =>
        prev.map((s) => (s.sectionKey === key ? { ...s, [field]: value } : s))
      );
    },
    []
  );

  const updateTranslation = useCallback(
    (key: string, locale: string, field: keyof Translation, value: string) => {
      setSections((prev) =>
        prev.map((s) =>
          s.sectionKey === key
            ? {
                ...s,
                translations: {
                  ...s.translations,
                  [locale]: { ...s.translations[locale], [field]: value },
                },
              }
            : s
        )
      );
    },
    []
  );

  const addSection = useCallback(
    (type: SectionType) => {
      const existing = sections.filter((s) => s.sectionType === type);
      const prefix = type.toLowerCase();
      const newKey = `${prefix}_${existing.length + 1}`;
      const maxOrder = Math.max(...sections.map((s) => s.sortOrder), -1);

      let defaultExtra = "";
      if (type === "VALUE" || type === "MISSION" || type === "VISION") {
        defaultExtra = JSON.stringify({ icon: "" });
      } else if (type === "STAT") {
        defaultExtra = JSON.stringify({ statValue: "" });
      } else if (type === "GALLERY") {
        defaultExtra = JSON.stringify({ images: [] });
      }

      setSections((prev) => [
        ...prev,
        {
          sectionType: type,
          sectionKey: newKey,
          sortOrder: maxOrder + 1,
          gridSize: type === "GALLERY" || type === "CTA" ? "LARGE" : "SMALL",
          imageUrl: "",
          extraData: defaultExtra,
          status: "PUBLISHED",
          translations: Object.fromEntries(locales.map((l) => [l, emptyTranslation()])),
        },
      ]);
    },
    [sections]
  );

  const removeSection = useCallback((key: string) => {
    setSections((prev) => prev.filter((s) => s.sectionKey !== key));
  }, []);

  const handleSave = async () => {
    setStatus("saving");
    try {
      const res = await fetch("/api/admin/about", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sections: stateToApi(sections) }),
      });
      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }
      if (!res.ok) throw new Error("Save failed");

      const data = await res.json();
      setSections(apiToState(data.sections ?? []));
      setStatus("saved");
      setTimeout(() => setStatus("idle"), 2000);
    } catch {
      setStatus("error");
      setTimeout(() => setStatus("idle"), 3000);
    }
  };

  const filtered = sections.filter((s) => s.sectionType === activeTab);

  if (status === "loading") {
    return (
      <section className="space-y-4">
        <h1 className="text-2xl font-semibold text-gray-900">{t("about.title")}</h1>
        <p className="text-sm text-gray-500">{t("common.loading")}</p>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-900">{t("about.title")}</h1>
        <div className="flex items-center gap-3">
          {status === "saved" && (
            <span className="rounded-md bg-green-50 px-3 py-1 text-sm font-medium text-green-700">
              {t("common.savedSuccessfully")}
            </span>
          )}
          {status === "error" && (
            <span className="rounded-md bg-red-50 px-3 py-1 text-sm font-medium text-red-700">
              {t("common.errorOccurred")}
            </span>
          )}
          <button
            onClick={handleSave}
            disabled={status === "saving"}
            className="rounded-md bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {status === "saving" ? t("common.saving") : t("about.saveAll")}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1 rounded-lg border border-gray-200 bg-white p-1">
        {SECTION_TYPES.map((type) => (
          <button
            key={type}
            onClick={() => setActiveTab(type)}
            className={`flex-1 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
              activeTab === type
                ? "bg-blue-600 text-white shadow-sm"
                : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            {t(TAB_KEYS[type])}
            <span className="ml-1 text-xs opacity-70">
              ({sections.filter((s) => s.sectionType === type).length})
            </span>
          </button>
        ))}
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-4">
        <label className="mb-2 block text-xs font-medium uppercase tracking-wide text-gray-500">
          {t("common.language")}
        </label>
        <LanguageTabs activeLocale={activeLocale} onChange={setActiveLocale} />
      </div>

      <div className="space-y-4">
        {filtered.map((section) => (
          <AboutSectionEditor
            key={section.sectionKey}
            section={section}
            locale={activeLocale}
            onUpdateSection={updateSection}
            onUpdateTranslation={updateTranslation}
            onRemove={removeSection}
          />
        ))}

        {activeTab !== "HERO" && (
          <button
            onClick={() => addSection(activeTab)}
            className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-gray-300 py-4 text-sm font-medium text-gray-500 transition-colors hover:border-blue-400 hover:text-blue-600"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            {t("common.add")} {t(TAB_KEYS[activeTab])}
          </button>
        )}
      </div>
    </section>
  );
}

// ── Section Editor ────────────────────────────────────────

function AboutSectionEditor({
  section,
  locale,
  onUpdateSection,
  onUpdateTranslation,
  onRemove,
}: {
  section: Section;
  locale: string;
  onUpdateSection: (key: string, field: keyof Section, value: string | number) => void;
  onUpdateTranslation: (key: string, locale: string, field: keyof Translation, value: string) => void;
  onRemove: (key: string) => void;
}) {
  const { t: adminT } = useAdminLocale();
  const tr = section.translations[locale] ?? emptyTranslation();
  const isHero = section.sectionType === "HERO";
  const isMission = section.sectionType === "MISSION";
  const isVision = section.sectionType === "VISION";
  const isValue = section.sectionType === "VALUE";
  const isStat = section.sectionType === "STAT";
  const isGallery = section.sectionType === "GALLERY";
  const isCta = section.sectionType === "CTA";

  const hasImage = isHero || isMission || isVision || isValue;
  const hasIcon = isMission || isVision || isValue;
  const hasButton = isHero || isCta;
  const hasSubtitle = isHero || isCta;
  const hasStat = isStat;

  let extraParsed: Record<string, unknown> = {};
  if (section.extraData) {
    try {
      extraParsed = JSON.parse(section.extraData);
    } catch { /* ignore */ }
  }

  const updateExtra = (field: string, value: unknown) => {
    const updated = { ...extraParsed, [field]: value };
    onUpdateSection(section.sectionKey, "extraData", JSON.stringify(updated));
  };

  const canRemove = !isHero && !(isMission && section.sectionKey === "mission") && !(isVision && section.sectionKey === "vision") && !(isCta && section.sectionKey === "cta");

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-6">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="rounded-md bg-gray-100 px-2.5 py-1 font-mono text-xs text-gray-600">
            {section.sectionKey}
          </span>
          <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
            section.gridSize === "LARGE"
              ? "bg-purple-50 text-purple-700"
              : section.gridSize === "MEDIUM"
              ? "bg-blue-50 text-blue-700"
              : "bg-gray-50 text-gray-700"
          }`}>
            {section.gridSize}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {canRemove && (
            <button
              onClick={() => onRemove(section.sectionKey)}
              className="rounded-md border border-red-200 px-3 py-1 text-xs text-red-600 hover:bg-red-50"
            >
              {adminT("common.remove")}
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-4">
        {/* Grid Size */}
        <div className="flex gap-4">
          <div className="w-40">
            <label className="mb-1 block text-sm font-medium text-gray-700">{adminT("about.gridSize")}</label>
            <select
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              value={section.gridSize}
              onChange={(e) => onUpdateSection(section.sectionKey, "gridSize", e.target.value)}
            >
              {GRID_SIZES.map((size) => (
                <option key={size} value={size}>
                  {size} ({size === "SMALL" ? "1 col" : size === "MEDIUM" ? "2 cols" : "3 cols"})
                </option>
              ))}
            </select>
          </div>
          <div className="w-32">
            <label className="mb-1 block text-sm font-medium text-gray-700">{adminT("common.sortOrder")}</label>
            <input
              type="number"
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              value={section.sortOrder}
              onChange={(e) =>
                onUpdateSection(section.sectionKey, "sortOrder", parseInt(e.target.value) || 0)
              }
            />
          </div>
        </div>

        {/* Title */}
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            {adminT("common.title")} <span className="text-xs text-gray-400">({locale.toUpperCase()})</span>
          </label>
          <input
            type="text"
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            value={tr.title}
            onChange={(e) => onUpdateTranslation(section.sectionKey, locale, "title", e.target.value)}
            placeholder={`Title in ${locale.toUpperCase()}`}
          />
        </div>

        {/* Subtitle */}
        {hasSubtitle && (
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              {adminT("common.subtitle")} <span className="text-xs text-gray-400">({locale.toUpperCase()})</span>
            </label>
            <input
              type="text"
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              value={tr.subtitle}
              onChange={(e) =>
                onUpdateTranslation(section.sectionKey, locale, "subtitle", e.target.value)
              }
              placeholder={`Subtitle in ${locale.toUpperCase()}`}
            />
          </div>
        )}

        {/* Description */}
        {!isGallery && (
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              {adminT("common.description")} <span className="text-xs text-gray-400">({locale.toUpperCase()})</span>
            </label>
            <textarea
              className="min-h-[100px] w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              value={tr.description}
              onChange={(e) =>
                onUpdateTranslation(section.sectionKey, locale, "description", e.target.value)
              }
              placeholder={`Description in ${locale.toUpperCase()}`}
            />
          </div>
        )}

        {/* Icon */}
        {hasIcon && (
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              {adminT("landing.icon")}
            </label>
            <input
              type="text"
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              value={(extraParsed.icon as string) ?? ""}
              onChange={(e) => updateExtra("icon", e.target.value)}
              placeholder="e.g. 🚀 or bolt"
            />
          </div>
        )}

        {/* Stat Value */}
        {hasStat && (
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">{adminT("about.statValue")}</label>
            <input
              type="text"
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              value={(extraParsed.statValue as string) ?? ""}
              onChange={(e) => updateExtra("statValue", e.target.value)}
              placeholder="e.g. 10,000+ or 99.9%"
            />
          </div>
        )}

        {/* Button */}
        {hasButton && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                {adminT("landing.buttonText")} <span className="text-xs text-gray-400">({locale.toUpperCase()})</span>
              </label>
              <input
                type="text"
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                value={tr.buttonText}
                onChange={(e) =>
                  onUpdateTranslation(section.sectionKey, locale, "buttonText", e.target.value)
                }
                placeholder="Button label"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">{adminT("landing.buttonUrl")}</label>
              <input
                type="text"
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                value={tr.buttonUrl}
                onChange={(e) =>
                  onUpdateTranslation(section.sectionKey, locale, "buttonUrl", e.target.value)
                }
                placeholder="/contact or https://..."
              />
            </div>
          </div>
        )}

        {/* Main Image */}
        {hasImage && (
          <ImageUploadField
            label={adminT("about.mainImage")}
            value={section.imageUrl}
            onChange={(url) => onUpdateSection(section.sectionKey, "imageUrl", url)}
          />
        )}

        {/* Gallery Images */}
        {isGallery && (
          <GalleryEditor
            images={(extraParsed.images as { url: string; caption: string }[]) ?? []}
            onChange={(images) => updateExtra("images", images)}
          />
        )}
      </div>
    </div>
  );
}

// ── Gallery Editor ────────────────────────────────────────

function GalleryEditor({
  images,
  onChange,
}: {
  images: { url: string; caption: string }[];
  onChange: (images: { url: string; caption: string }[]) => void;
}) {
  const { t: adminT } = useAdminLocale();

  const addImage = (url: string) => {
    onChange([...images, { url, caption: "" }]);
  };

  const removeImage = (index: number) => {
    onChange(images.filter((_, i) => i !== index));
  };

  const updateCaption = (index: number, caption: string) => {
    onChange(images.map((img, i) => (i === index ? { ...img, caption } : img)));
  };

  const moveImage = (from: number, to: number) => {
    if (to < 0 || to >= images.length) return;
    const next = [...images];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
  };

  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-gray-700">
        {adminT("about.galleryImages")} ({images.length})
      </label>

      {images.length > 0 && (
        <div className="mb-4 space-y-3">
          {images.map((img, i) => (
            <div key={i} className="flex items-start gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3">
              <div className="flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => moveImage(i, i - 1)}
                  disabled={i === 0}
                  className="rounded p-1 text-gray-400 hover:bg-gray-200 hover:text-gray-600 disabled:opacity-30"
                >
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => moveImage(i, i + 1)}
                  disabled={i === images.length - 1}
                  className="rounded p-1 text-gray-400 hover:bg-gray-200 hover:text-gray-600 disabled:opacity-30"
                >
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.url} alt="" className="h-20 w-20 rounded-md border object-cover" />
              <div className="flex-1 space-y-2">
                <input
                  type="text"
                  className="w-full rounded-md border border-gray-300 px-2 py-1 text-xs"
                  value={img.url}
                  readOnly
                />
                <input
                  type="text"
                  className="w-full rounded-md border border-gray-300 px-2 py-1 text-sm"
                  value={img.caption}
                  onChange={(e) => updateCaption(i, e.target.value)}
                  placeholder={adminT("about.captionOptional")}
                />
              </div>
              <button
                type="button"
                onClick={() => removeImage(i)}
                className="rounded-md border border-red-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50"
              >
                {adminT("common.remove")}
              </button>
            </div>
          ))}
        </div>
      )}

      <GalleryImageUploader onUpload={addImage} />
    </div>
  );
}

// ── Gallery Image Uploader ────────────────────────────────

function GalleryImageUploader({ onUpload }: { onUpload: (url: string) => void }) {
  const { t: adminT } = useAdminLocale();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [manualUrl, setManualUrl] = useState("");

  const handleUpload = async (file: File) => {
    if (!file.type.startsWith("image/")) return;
    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      if (!res.ok) return;
      const data = await res.json();
      if (data.url) onUpload(data.url);
    } catch { /* ignore */ } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          {uploading ? adminT("common.uploading") : adminT("about.uploadImage")}
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleUpload(file);
            e.target.value = "";
          }}
        />
        <div className="flex flex-1 gap-2">
          <input
            type="text"
            className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm"
            value={manualUrl}
            onChange={(e) => setManualUrl(e.target.value)}
            placeholder={adminT("about.orPasteImageUrl")}
          />
          <button
            type="button"
            onClick={() => {
              if (manualUrl.trim()) {
                onUpload(manualUrl.trim());
                setManualUrl("");
              }
            }}
            className="rounded-md bg-gray-100 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200"
            >
            {adminT("common.add")}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Image Upload Field ────────────────────────────────────

function ImageUploadField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
}) {
  const { t: adminT } = useAdminLocale();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState("");
  const [dragActive, setDragActive] = useState(false);

  const handleUpload = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setUploadMsg(adminT("landing.onlyImageFiles"));
      setTimeout(() => setUploadMsg(""), 3000);
      return;
    }
    setUploading(true);
    setUploadMsg("");
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setUploadMsg(err.error || adminT("common.uploadFailed"));
        return;
      }
      const data = await res.json();
      if (data.url) {
        onChange(data.url);
        setUploadMsg(adminT("common.uploadedSuccessfully"));
      } else {
        setUploadMsg(adminT("common.uploadFailed"));
      }
    } catch {
      setUploadMsg(adminT("common.uploadFailed"));
    } finally {
      setUploading(false);
      setTimeout(() => setUploadMsg(""), 3000);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files[0];
    if (file) void handleUpload(file);
  };

  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-gray-700">{label}</label>

      {value && (
        <div className="mb-3 flex items-start gap-3">
          <div className="overflow-hidden rounded-lg border border-gray-200 bg-gray-50 p-1.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={value} alt="Preview" className="h-24 w-auto max-w-[200px] object-contain" />
          </div>
          <button
            type="button"
            onClick={() => onChange("")}
            className="rounded-md border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50"
          >
            {adminT("common.remove")}
          </button>
        </div>
      )}

      <div
        onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        className={`relative rounded-lg border-2 border-dashed p-4 text-center transition-colors ${
          dragActive ? "border-blue-400 bg-blue-50" : "border-gray-300 bg-gray-50 hover:border-gray-400"
        }`}
      >
        <div className="flex flex-col items-center gap-2">
          <svg className="h-8 w-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <p className="text-sm text-gray-500">
            {uploading ? (
              <span className="inline-flex items-center gap-2 text-blue-600">
                <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                {adminT("common.uploading")}
              </span>
            ) : (
              <>
                {adminT("common.dragDropOrBrowse")}{" "}
                <button type="button" onClick={() => fileInputRef.current?.click()} className="font-semibold text-blue-600 hover:text-blue-700">
                  {adminT("common.browse")}
                </button>
              </>
            )}
          </p>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleUpload(file);
            e.target.value = "";
          }}
        />
      </div>

      {uploadMsg && (
        <p className={`mt-1.5 text-xs font-medium ${uploadMsg.includes("success") ? "text-green-600" : "text-red-600"}`}>
          {uploadMsg}
        </p>
      )}

      <div className="mt-3">
        <label className="mb-1 block text-xs text-gray-500">{adminT("common.orEnterUrlDirectly")}</label>
        <input
          type="text"
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="https://storage.googleapis.com/..."
        />
      </div>
    </div>
  );
}
