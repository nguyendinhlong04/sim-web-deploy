"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Upload } from "lucide-react";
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
  imageUrl: string;
  extraData: string; // JSON string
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

const SECTION_TYPES = ["HERO", "FEATURE", "PLAN", "STEP", "FAQ"] as const;
type SectionType = (typeof SECTION_TYPES)[number];

const TAB_KEYS: Record<SectionType, string> = {
  HERO: "landing.hero",
  FEATURE: "landing.features",
  PLAN: "landing.plans",
  STEP: "landing.steps",
  FAQ: "landing.faq",
};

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
    // Hero
    {
      sectionType: "HERO",
      sectionKey: "hero",
      sortOrder: 0,
      imageUrl: "",
      extraData: "",
      status: "PUBLISHED",
      translations: Object.fromEntries(locales.map((l) => [l, emptyTranslation()])),
    },
    // 4 Features
    ...Array.from({ length: 4 }, (_, i) => ({
      sectionType: "FEATURE" as const,
      sectionKey: `feature_${i + 1}`,
      sortOrder: i,
      imageUrl: "",
      extraData: JSON.stringify({ icon: "" }),
      status: "PUBLISHED" as const,
      translations: Object.fromEntries(locales.map((l) => [l, emptyTranslation()])),
    })),
    // 2 Plans
    ...Array.from({ length: 2 }, (_, i) => ({
      sectionType: "PLAN" as const,
      sectionKey: `plan_${i + 1}`,
      sortOrder: i,
      imageUrl: "",
      extraData: JSON.stringify({ price: "", discount: "" }),
      status: "PUBLISHED" as const,
      translations: Object.fromEntries(locales.map((l) => [l, emptyTranslation()])),
    })),
    // 3 Steps - New
    ...Array.from({ length: 3 }, (_, i) => ({
      sectionType: "STEP" as const,
      sectionKey: `step_new_${i + 1}`,
      sortOrder: i,
      imageUrl: "",
      extraData: "",
      status: "PUBLISHED" as const,
      translations: Object.fromEntries(locales.map((l) => [l, emptyTranslation()])),
    })),
    // 3 Steps - Switch
    ...Array.from({ length: 3 }, (_, i) => ({
      sectionType: "STEP" as const,
      sectionKey: `step_switch_${i + 1}`,
      sortOrder: i,
      imageUrl: "",
      extraData: "",
      status: "PUBLISHED" as const,
      translations: Object.fromEntries(locales.map((l) => [l, emptyTranslation()])),
    })),
    // 3 FAQs
    ...Array.from({ length: 3 }, (_, i) => ({
      sectionType: "FAQ" as const,
      sectionKey: `faq_${i + 1}`,
      sortOrder: i,
      imageUrl: "",
      extraData: "",
      status: "PUBLISHED" as const,
      translations: Object.fromEntries(locales.map((l) => [l, emptyTranslation()])),
    })),
  ];
}

/** Convert API response sections to our local state format */
function apiToState(
  apiSections: {
    sectionType: string;
    sectionKey: string;
    sortOrder: number;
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
      imageUrl: s.imageUrl ?? "",
      extraData: s.extraData ?? "",
      status: s.status,
      translations: transMap,
    };
  });
}

/** Convert local state to API format */
function stateToApi(sections: Section[]) {
  return sections.map((s) => ({
    sectionType: s.sectionType,
    sectionKey: s.sectionKey,
    sortOrder: s.sortOrder,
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

export default function AdminLandingPage() {
  const router = useRouter();
  const { t } = useAdminLocale();
  const [sections, setSections] = useState<Section[]>(buildDefaultSections());
  const [activeTab, setActiveTab] = useState<SectionType>("HERO");
  const [activeLocale, setActiveLocale] = useState("vi");
  const [status, setStatus] = useState<"loading" | "idle" | "saving" | "saved" | "error">("loading");

  // Load data on mount
  useEffect(() => {
    fetch("/api/admin/landing")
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
        // No data yet - keep defaults
        setStatus("idle");
      });
  }, [router]);

  // Update a specific section field
  const updateSection = useCallback(
    (key: string, field: keyof Section, value: string | number) => {
      setSections((prev) =>
        prev.map((s) => (s.sectionKey === key ? { ...s, [field]: value } : s))
      );
    },
    []
  );

  // Update translation field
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

  // Add a new section of type
  const addSection = useCallback(
    (type: SectionType) => {
      const existing = sections.filter((s) => s.sectionType === type);
      const prefix = type === "STEP" ? "step_new" : type.toLowerCase();
      const newKey = `${prefix}_${existing.length + 1}`;
      setSections((prev) => [
        ...prev,
        {
          sectionType: type,
          sectionKey: newKey,
          sortOrder: existing.length,
          imageUrl: "",
          extraData: type === "PLAN" ? JSON.stringify({ price: "", discount: "" }) : "",
          status: "PUBLISHED",
          translations: Object.fromEntries(locales.map((l) => [l, emptyTranslation()])),
        },
      ]);
    },
    [sections]
  );

  // Remove a section
  const removeSection = useCallback((key: string) => {
    setSections((prev) => prev.filter((s) => s.sectionKey !== key));
  }, []);

  // Save all
  const handleSave = async () => {
    setStatus("saving");
    try {
      const res = await fetch("/api/admin/landing", {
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

  // Filtered sections for active tab
  const filtered = sections.filter((s) => s.sectionType === activeTab);

  if (status === "loading") {
    return (
      <section className="mx-auto w-full max-w-[860px]">
        <h1 className="text-2xl font-semibold tracking-[-.02em]">{t("landing.title")}</h1>
        <p className="mt-4 text-[13.5px] text-ink-3">{t("common.loading")}</p>
      </section>
    );
  }

  return (
    <section className="mx-auto w-full max-w-[860px]">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-[-.02em]">{t("landing.title")}</h1>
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
            {status === "saving" ? t("common.saving") : t("landing.saveAll")}
          </button>
        </div>
      </div>

      {/* Section Type Tabs */}
      <div className="mt-[22px] flex gap-[3px] rounded-[12px] border border-[#E9EBF0] bg-white p-[5px]">
        {SECTION_TYPES.map((type) => (
          <button
            key={type}
            onClick={() => setActiveTab(type)}
            className={`flex-1 rounded-[9px] px-2 py-[9px] text-[13px] transition-colors ${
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
          <SectionEditor
            key={section.sectionKey}
            section={section}
            locale={activeLocale}
            onUpdateSection={updateSection}
            onUpdateTranslation={updateTranslation}
            onRemove={removeSection}
          />
        ))}

        {/* Add button for repeatable sections */}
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

// ── Section Editor Component ──────────────────────────────

function SectionEditor({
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
  const isFeature = section.sectionType === "FEATURE";
  const isPlan = section.sectionType === "PLAN";
  const isStep = section.sectionType === "STEP";
  const isFaq = section.sectionType === "FAQ";

  // Parse extraData for plan-specific fields
  let extraParsed: Record<string, string> = {};
  if (section.extraData) {
    try {
      extraParsed = JSON.parse(section.extraData);
    } catch {
      // ignore
    }
  }

  const updateExtra = (field: string, value: string) => {
    const updated = { ...extraParsed, [field]: value };
    onUpdateSection(section.sectionKey, "extraData", JSON.stringify(updated));
  };

  return (
    <div className="rounded-[16px] border border-[#ECEEF2] bg-white p-[22px]">
      {/* Section header */}
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-[9px]">
          <span className="rounded-[7px] bg-[#F2F4F7] px-[9px] py-1 font-mono text-[11px] text-[#8A93A3]">
            {section.sectionKey}
          </span>
          {isStep && (
            <span
              className={`rounded-badge px-[9px] py-[3px] text-[11px] font-semibold ${
                section.sectionKey.includes("new")
                  ? "bg-[#EAFBF2] text-ok"
                  : "bg-[#FFF6E8] text-warn"
              }`}
            >
              {section.sectionKey.includes("new") ? adminT("landing.newRegistration") : adminT("landing.switchProvider")}
            </span>
          )}
        </div>
        {!isHero && (
          <button
            onClick={() => onRemove(section.sectionKey)}
            className="rounded-lg border border-[#FADADA] px-[11px] py-[5px] text-[11.5px] font-semibold text-danger transition-colors hover:bg-[#FDECEC]"
          >
            {adminT("common.remove")}
          </button>
        )}
      </div>

      <div className="flex flex-col gap-[13px]">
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

        {/* Subtitle - for Hero, Feature, Plan */}
        {(isHero || isFeature || isPlan) && (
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
        <div>
          <label className={labelCls}>
            {isFaq ? adminT("landing.answer") : adminT("common.description")}{" "}
            <span className={localeHintCls}>({locale.toUpperCase()})</span>
          </label>
          <textarea
            rows={2}
            className={textareaCls}
            value={tr.description}
            onChange={(e) =>
              onUpdateTranslation(section.sectionKey, locale, "description", e.target.value)
            }
            placeholder={isFaq ? `Answer in ${locale.toUpperCase()}` : `Description in ${locale.toUpperCase()}`}
          />
        </div>

        {/* Plan-specific: price & discount */}
        {isPlan && (
          <div className="grid gap-[13px] sm:grid-cols-2">
            <div>
              <label className={labelCls}>{adminT("common.price")}</label>
              <input
                type="text"
                className={inputCls}
                value={extraParsed.price ?? ""}
                onChange={(e) => updateExtra("price", e.target.value)}
                placeholder="e.g. ¥2,980"
              />
            </div>
            <div>
              <label className={labelCls}>{adminT("common.discount")}</label>
              <input
                type="text"
                className={inputCls}
                value={extraParsed.discount ?? ""}
                onChange={(e) => updateExtra("discount", e.target.value)}
                placeholder="e.g. 30% OFF"
              />
            </div>
          </div>
        )}

        {/* Feature-specific: icon */}
        {isFeature && (
          <div className="grid gap-[13px] sm:grid-cols-2">
            <div>
              <label className={labelCls}>{adminT("landing.icon")}</label>
              <input
                type="text"
                className={inputCls}
                value={extraParsed.icon ?? ""}
                onChange={(e) => updateExtra("icon", e.target.value)}
                placeholder="e.g. bolt, shield, star"
              />
            </div>
          </div>
        )}

        {/* Button Text & URL - for Hero, Feature, Plan */}
        {(isHero || isFeature || isPlan) && (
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

        {/* Image - for Hero, Feature, Plan */}
        {(isHero || isFeature || isPlan) && (
          <ImageUploadField
            value={section.imageUrl}
            onChange={(url) => onUpdateSection(section.sectionKey, "imageUrl", url)}
          />
        )}

        {/* Sort Order */}
        {!isHero && (
          <div className="w-[110px]">
            <label className={labelCls}>{adminT("common.sortOrder")}</label>
            <input
              type="number"
              className={inputCls}
              value={section.sortOrder}
              onChange={(e) =>
                onUpdateSection(section.sectionKey, "sortOrder", parseInt(e.target.value) || 0)
              }
            />
          </div>
        )}
      </div>
    </div>
  );
}

// ── Image Upload Field Component ──────────────────────────

function ImageUploadField({
  value,
  onChange,
}: {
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
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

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
        setUploadMsg(adminT("landing.uploadFailedNoUrl"));
      }
    } catch {
      setUploadMsg(adminT("landing.uploadFailedNetwork"));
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
      <label className={labelCls}>{adminT("common.image")}</label>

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
