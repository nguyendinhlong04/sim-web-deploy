"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronUp, Loader2, Plus, Upload } from "lucide-react";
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

// ── Shared field styles ───────────────────────────────────

const labelCls = "mb-1.5 block text-xs font-semibold text-[#3F4754]";
const localeHintCls = "font-normal text-[#9AA3B2]";
const inputCls =
  "h-10 w-full rounded-[10px] border border-[#E2E5EA] px-[13px] text-[13px] focus:border-accent focus:outline-none";
const textareaCls =
  "w-full resize-y rounded-[10px] border border-[#E2E5EA] px-[13px] py-[9px] text-[13px] focus:border-accent focus:outline-none";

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
      <section className="mx-auto w-full max-w-[860px]">
        <h1 className="text-2xl font-semibold tracking-[-.02em]">{t("about.title")}</h1>
        <p className="mt-4 text-[13.5px] text-ink-3">{t("common.loading")}</p>
      </section>
    );
  }

  return (
    <section className="mx-auto w-full max-w-[860px]">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-[-.02em]">{t("about.title")}</h1>
        <div className="flex items-center gap-3">
          {status === "saved" && (
            <span className="rounded-[9px] bg-[#EAFBF2] px-3 py-1.5 text-xs font-semibold text-ok">
              {t("common.savedSuccessfully")}
            </span>
          )}
          {status === "error" && (
            <span className="rounded-[9px] bg-[#FDECEC] px-3 py-1.5 text-xs font-semibold text-danger">
              {t("common.errorOccurred")}
            </span>
          )}
          <button
            onClick={handleSave}
            disabled={status === "saving"}
            className="rounded-[11px] bg-accent px-5 py-[11px] text-[13.5px] font-semibold text-white transition-colors hover:bg-accent-dark disabled:opacity-50"
          >
            {status === "saving" ? t("common.saving") : t("about.saveAll")}
          </button>
        </div>
      </div>

      {/* Section Type Tabs */}
      <div className="mt-[22px] flex flex-wrap gap-[3px] rounded-[12px] border border-[#E9EBF0] bg-white p-[5px]">
        {SECTION_TYPES.map((type) => (
          <button
            key={type}
            onClick={() => setActiveTab(type)}
            className={`rounded-[9px] px-[11px] py-[9px] text-[12.5px] transition-colors ${
              activeTab === type
                ? "bg-accent font-semibold text-white"
                : "font-medium text-ink-2 hover:bg-[#F5F6F9]"
            }`}
          >
            {t(TAB_KEYS[type])}{" "}
            <span className={activeTab === type ? "opacity-75" : "opacity-60"}>
              ({sections.filter((s) => s.sectionType === type).length})
            </span>
          </button>
        ))}
      </div>

      {/* Language Tabs */}
      <div className="mt-4 rounded-[14px] border border-[#ECEEF2] bg-white p-4">
        <div className="mb-2.5 font-mono text-[10.5px] uppercase tracking-[.06em] text-[#9AA3B2]">
          {t("common.language")}
        </div>
        <div className="flex flex-wrap gap-[5px]">
          {locales.map((loc) => (
            <button
              key={loc}
              type="button"
              onClick={() => setActiveLocale(loc)}
              className={`rounded-[9px] px-[13px] py-[7px] font-mono text-xs transition-colors ${
                activeLocale === loc
                  ? "bg-accent font-semibold text-white"
                  : "bg-[#F2F4F7] font-medium text-[#8A93A3] hover:bg-[#E9EBF0]"
              }`}
            >
              {loc.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Section Editor */}
      <div className="mt-[18px] flex flex-col gap-3.5">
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
            className="flex w-full items-center justify-center gap-2 rounded-[14px] border-[1.6px] border-dashed border-[#D6DAE2] p-4 text-[13px] font-semibold text-[#8A93A3] transition-colors hover:border-accent hover:text-accent"
          >
            <Plus size={15} strokeWidth={2.2} />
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

  const gridBadgeCls =
    section.gridSize === "LARGE"
      ? "bg-[#F4EFFE] text-[#7C4FD1]"
      : section.gridSize === "MEDIUM"
      ? "bg-[#EFF6FF] text-accent"
      : "bg-[#F3F4F6] text-ink-2";

  return (
    <div className="rounded-[16px] border border-[#ECEEF2] bg-white p-[22px]">
      {/* Section header */}
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-[9px]">
          <span className="rounded-[7px] bg-[#F2F4F7] px-[9px] py-1 font-mono text-[11px] text-[#8A93A3]">
            {section.sectionKey}
          </span>
          <span className={`rounded-badge px-[9px] py-[3px] text-[10.5px] font-semibold ${gridBadgeCls}`}>
            {section.gridSize}
          </span>
        </div>
        {canRemove && (
          <button
            onClick={() => onRemove(section.sectionKey)}
            className="rounded-lg border border-[#FADADA] px-[11px] py-[5px] text-[11.5px] font-semibold text-danger transition-colors hover:bg-[#FDECEC]"
          >
            {adminT("common.remove")}
          </button>
        )}
      </div>

      <div className="flex flex-col gap-[13px]">
        {/* Grid Size + Sort Order */}
        <div className="flex gap-[13px]">
          <div className="w-[170px]">
            <label className={labelCls}>{adminT("about.gridSize")}</label>
            <select
              className="h-10 w-full rounded-[10px] border border-[#E2E5EA] bg-white px-[11px] text-[13px] focus:border-accent focus:outline-none"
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
          <div className="w-[90px]">
            <label className={labelCls}>{adminT("common.sortOrder")}</label>
            <input
              type="number"
              className="h-10 w-full rounded-[10px] border border-[#E2E5EA] px-[11px] text-[13px] focus:border-accent focus:outline-none"
              value={section.sortOrder}
              onChange={(e) =>
                onUpdateSection(section.sectionKey, "sortOrder", parseInt(e.target.value) || 0)
              }
            />
          </div>
        </div>

        {/* Title */}
        <div>
          <label className={labelCls}>
            {adminT("common.title")} <span className={localeHintCls}>({locale.toUpperCase()})</span>
          </label>
          <input
            type="text"
            className={inputCls}
            value={tr.title}
            onChange={(e) => onUpdateTranslation(section.sectionKey, locale, "title", e.target.value)}
            placeholder={`Title in ${locale.toUpperCase()}`}
          />
        </div>

        {/* Subtitle */}
        {hasSubtitle && (
          <div>
            <label className={labelCls}>
              {adminT("common.subtitle")} <span className={localeHintCls}>({locale.toUpperCase()})</span>
            </label>
            <input
              type="text"
              className={inputCls}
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
            <label className={labelCls}>
              {adminT("common.description")} <span className={localeHintCls}>({locale.toUpperCase()})</span>
            </label>
            <textarea
              rows={2}
              className={textareaCls}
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
            <label className={labelCls}>{adminT("landing.icon")}</label>
            <input
              type="text"
              className={inputCls}
              value={(extraParsed.icon as string) ?? ""}
              onChange={(e) => updateExtra("icon", e.target.value)}
              placeholder="e.g. 🚀 or bolt"
            />
          </div>
        )}

        {/* Stat Value */}
        {hasStat && (
          <div>
            <label className={labelCls}>{adminT("about.statValue")}</label>
            <input
              type="text"
              className="h-10 w-full rounded-[10px] border border-[#E2E5EA] px-[13px] text-[15px] font-semibold focus:border-accent focus:outline-none"
              value={(extraParsed.statValue as string) ?? ""}
              onChange={(e) => updateExtra("statValue", e.target.value)}
              placeholder="e.g. 10,000+ or 99.9%"
            />
          </div>
        )}

        {/* Button */}
        {hasButton && (
          <div className="grid gap-[13px] sm:grid-cols-2">
            <div>
              <label className={labelCls}>
                {adminT("landing.buttonText")} <span className={localeHintCls}>({locale.toUpperCase()})</span>
              </label>
              <input
                type="text"
                className={inputCls}
                value={tr.buttonText}
                onChange={(e) =>
                  onUpdateTranslation(section.sectionKey, locale, "buttonText", e.target.value)
                }
                placeholder="Button label"
              />
            </div>
            <div>
              <label className={labelCls}>{adminT("landing.buttonUrl")}</label>
              <input
                type="text"
                className={`${inputCls} font-mono`}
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
      <label className="mb-[9px] block text-xs font-semibold text-[#3F4754]">
        {adminT("about.galleryImages")} ({images.length})
      </label>

      {images.length > 0 && (
        <div className="flex flex-col gap-[9px]">
          {images.map((img, i) => (
            <div
              key={i}
              className="flex items-center gap-[11px] rounded-[12px] border border-[#ECEEF2] bg-[#FAFBFC] p-2.5"
            >
              <div className="flex flex-col gap-0.5">
                <button
                  type="button"
                  onClick={() => moveImage(i, i - 1)}
                  disabled={i === 0}
                  className="text-[#B0B7C2] transition-colors hover:text-accent disabled:opacity-30 disabled:hover:text-[#B0B7C2]"
                >
                  <ChevronUp size={13} strokeWidth={2.2} />
                </button>
                <button
                  type="button"
                  onClick={() => moveImage(i, i + 1)}
                  disabled={i === images.length - 1}
                  className="text-[#B0B7C2] transition-colors hover:text-accent disabled:opacity-30 disabled:hover:text-[#B0B7C2]"
                >
                  <ChevronDown size={13} strokeWidth={2.2} />
                </button>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img.url}
                alt=""
                title={img.url}
                className="h-[52px] w-[52px] shrink-0 rounded-[10px] border border-[#ECEEF2] object-cover"
              />
              <input
                type="text"
                className="h-[38px] min-w-0 flex-1 rounded-[9px] border border-[#E2E5EA] bg-white px-3 text-[12.5px] focus:border-accent focus:outline-none"
                value={img.caption}
                onChange={(e) => updateCaption(i, e.target.value)}
                placeholder={adminT("about.captionOptional")}
              />
              <button
                type="button"
                onClick={() => removeImage(i)}
                className="px-2.5 py-1.5 text-[11px] font-semibold text-danger transition-colors hover:text-[#B23227]"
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
    <div className="mt-[11px] flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        disabled={uploading}
        className="inline-flex items-center gap-[7px] rounded-[10px] border border-[#E2E5EA] bg-white px-[15px] py-[9px] text-xs font-semibold text-accent transition-colors hover:border-[#C7D6F5] hover:bg-[#F5F8FF] disabled:opacity-50"
      >
        {uploading ? (
          <Loader2 size={13} strokeWidth={2} className="animate-spin" />
        ) : (
          <Plus size={13} strokeWidth={2} />
        )}
        {uploading ? adminT("common.uploading") : adminT("about.addImage")}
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
      <div className="flex min-w-[220px] flex-1 gap-2">
        <input
          type="text"
          className="h-[38px] min-w-0 flex-1 rounded-[9px] border border-[#E2E5EA] px-3 text-[12.5px] focus:border-accent focus:outline-none"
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
          className="rounded-[9px] bg-[#F2F4F7] px-3.5 text-xs font-semibold text-ink-2 transition-colors hover:bg-[#E9EBF0]"
        >
          {adminT("common.add")}
        </button>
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
      <label className={labelCls}>{label}</label>

      <div className="flex flex-wrap items-center gap-3">
        {/* Thumb 56px (striped placeholder when empty) */}
        <div className="h-14 w-14 shrink-0 overflow-hidden rounded-[11px] border border-[#ECEEF2] bg-[repeating-linear-gradient(135deg,#F1F4F8_0_7px,#F7F9FC_7px_14px)]">
          {value && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="Preview" className="h-full w-full object-cover" />
          )}
        </div>

        {/* Drop zone chip + browse */}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          className={`inline-flex items-center gap-[7px] rounded-[10px] border-[1.5px] border-dashed px-3.5 py-2 text-xs font-semibold text-accent transition-colors ${
            dragActive ? "border-accent bg-accent/10" : "border-[#C7D6F5] bg-[#F5F8FF]"
          }`}
        >
          {uploading ? (
            <Loader2 size={13} strokeWidth={2} className="animate-spin" />
          ) : (
            <Upload size={13} strokeWidth={2} />
          )}
          {uploading ? adminT("common.uploading") : adminT("common.dragDropOrSelect")}
        </button>

        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="rounded-lg border border-[#FADADA] px-2.5 py-[5px] text-[11px] font-semibold text-danger transition-colors hover:bg-[#FDECEC]"
          >
            {adminT("common.remove")}
          </button>
        )}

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

      {/* Status message */}
      {uploadMsg && (
        <p
          className={`mt-1.5 text-xs font-medium ${
            uploadMsg === adminT("common.uploadedSuccessfully") ? "text-ok" : "text-danger"
          }`}
        >
          {uploadMsg}
        </p>
      )}

      {/* Manual URL input */}
      <input
        type="text"
        className="mt-2 h-9 w-full rounded-[9px] border border-[#E2E5EA] px-3 font-mono text-xs text-ink-2 focus:border-accent focus:outline-none"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={adminT("common.orEnterUrlDirectly")}
      />
    </div>
  );
}
