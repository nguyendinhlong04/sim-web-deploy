"use client";

import { useState } from "react";
import type { AboutSectionData } from "@/lib/about-cache";

type Props = {
  sections: AboutSectionData[];
};

const gridSizeClass: Record<string, string> = {
  SMALL: "col-span-1",
  MEDIUM: "col-span-1 sm:col-span-2",
  LARGE: "col-span-1 sm:col-span-2 lg:col-span-3",
};

export default function AboutBentoGrid({ sections }: Props) {
  if (!sections.length) {
    return (
      <div className="py-20 text-center text-gray-400">
        <p className="text-lg">About page content coming soon.</p>
      </div>
    );
  }

  return (
    <div className="grid auto-rows-auto grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {sections.map((section) => (
        <BentoCell key={section.sectionKey} section={section} />
      ))}
    </div>
  );
}

function BentoCell({ section }: { section: AboutSectionData }) {
  const colSpan = gridSizeClass[section.gridSize] ?? gridSizeClass.MEDIUM;

  switch (section.sectionType) {
    case "HERO":
      return <HeroCell section={section} className={colSpan} />;
    case "MISSION":
    case "VISION":
      return <MissionVisionCell section={section} className={colSpan} />;
    case "VALUE":
      return <ValueCell section={section} className={colSpan} />;
    case "STAT":
      return <StatCell section={section} className={colSpan} />;
    case "GALLERY":
      return <GalleryCell section={section} className={colSpan} />;
    case "CTA":
      return <CtaCell section={section} className={colSpan} />;
    default:
      return null;
  }
}

// ── Glassmorphism base wrapper ────────────────────────────

function GlassCard({
  children,
  className = "",
  hoverScale = true,
}: {
  children: React.ReactNode;
  className?: string;
  hoverScale?: boolean;
}) {
  return (
    <div
      className={`
        group relative overflow-hidden rounded-2xl
        border border-white/30 bg-white/60 backdrop-blur-xl
        shadow-xl shadow-black/[0.04]
        transition-all duration-300
        ${hoverScale ? "hover:shadow-2xl hover:shadow-black/[0.08] hover:scale-[1.01]" : ""}
        ${className}
      `}
    >
      {children}
    </div>
  );
}

// ── HERO ──────────────────────────────────────────────────

function HeroCell({
  section,
  className,
}: {
  section: AboutSectionData;
  className: string;
}) {
  const t = section.translation;

  return (
    <GlassCard className={`${className} min-h-[320px]`} hoverScale={false}>
      <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-purple-500/5" />

      {section.imageUrl && (
        <div className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={section.imageUrl}
            alt={t?.title ?? ""}
            className="h-full w-full object-cover opacity-20"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-white/90 via-white/60 to-transparent" />
        </div>
      )}

      <div className="relative flex h-full min-h-[320px] flex-col items-center justify-center p-8 text-center sm:p-12">
        {t?.title && (
          <h1 className="mb-4 bg-gradient-to-r from-gray-900 via-blue-900 to-gray-900 bg-clip-text text-3xl font-bold tracking-tight text-transparent sm:text-4xl lg:text-5xl">
            {t.title}
          </h1>
        )}
        {t?.subtitle && (
          <p className="mb-6 max-w-2xl text-lg font-medium text-blue-600/80 sm:text-xl">
            {t.subtitle}
          </p>
        )}
        {t?.description && (
          <p className="max-w-2xl text-base leading-relaxed text-gray-600 sm:text-lg">
            {t.description}
          </p>
        )}
        {t?.buttonText && t?.buttonUrl && (
          <a
            href={t.buttonUrl}
            className="mt-8 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 px-8 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-500/25 transition-all hover:shadow-xl hover:shadow-blue-500/30 hover:brightness-110"
          >
            {t.buttonText}
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </a>
        )}
      </div>
    </GlassCard>
  );
}

// ── MISSION / VISION ──────────────────────────────────────

function MissionVisionCell({
  section,
  className,
}: {
  section: AboutSectionData;
  className: string;
}) {
  const t = section.translation;
  const icon = (section.extraData as Record<string, string>)?.icon;
  const isMission = section.sectionType === "MISSION";

  return (
    <GlassCard className={className}>
      <div className={`absolute inset-0 bg-gradient-to-br ${
        isMission ? "from-emerald-500/5 to-teal-500/5" : "from-violet-500/5 to-indigo-500/5"
      }`} />

      <div className="relative flex flex-col gap-4 p-6 sm:p-8">
        <div className="flex items-start gap-4">
          {icon && (
            <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
              isMission ? "bg-emerald-100/80 text-emerald-600" : "bg-violet-100/80 text-violet-600"
            } text-2xl shadow-sm`}>
              {icon}
            </div>
          )}
          <div className="flex-1">
            {t?.title && (
              <h2 className="mb-2 text-xl font-bold text-gray-900 sm:text-2xl">
                {t.title}
              </h2>
            )}
            {t?.description && (
              <p className="leading-relaxed text-gray-600">{t.description}</p>
            )}
          </div>
        </div>

        {section.imageUrl && (
          <div className="mt-2 overflow-hidden rounded-xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={section.imageUrl}
              alt={t?.title ?? ""}
              className="h-48 w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          </div>
        )}
      </div>
    </GlassCard>
  );
}

// ── VALUE ─────────────────────────────────────────────────

function ValueCell({
  section,
  className,
}: {
  section: AboutSectionData;
  className: string;
}) {
  const t = section.translation;
  const icon = (section.extraData as Record<string, string>)?.icon;

  return (
    <GlassCard className={className}>
      <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 to-orange-500/5 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

      <div className="relative flex flex-col gap-3 p-6">
        {icon && (
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50/80 text-xl shadow-sm">
            {icon}
          </div>
        )}
        {section.imageUrl && !icon && (
          <div className="h-10 w-10 overflow-hidden rounded-lg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={section.imageUrl} alt="" className="h-full w-full object-cover" />
          </div>
        )}
        {t?.title && (
          <h3 className="text-lg font-bold text-gray-900">{t.title}</h3>
        )}
        {t?.description && (
          <p className="text-sm leading-relaxed text-gray-600">{t.description}</p>
        )}
      </div>
    </GlassCard>
  );
}

// ── STAT ──────────────────────────────────────────────────

function StatCell({
  section,
  className,
}: {
  section: AboutSectionData;
  className: string;
}) {
  const t = section.translation;
  const statValue = (section.extraData as Record<string, string>)?.statValue;

  return (
    <GlassCard className={className}>
      <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 to-blue-500/5" />

      <div className="relative flex flex-col items-center justify-center gap-2 p-6 text-center sm:p-8">
        {statValue && (
          <span className="bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-3xl font-extrabold text-transparent sm:text-4xl">
            {statValue}
          </span>
        )}
        {t?.title && (
          <span className="text-sm font-semibold uppercase tracking-wider text-gray-500">
            {t.title}
          </span>
        )}
        {t?.description && (
          <p className="mt-1 text-xs text-gray-400">{t.description}</p>
        )}
      </div>
    </GlassCard>
  );
}

// ── GALLERY ───────────────────────────────────────────────

function GalleryCell({
  section,
  className,
}: {
  section: AboutSectionData;
  className: string;
}) {
  const t = section.translation;
  const images = ((section.extraData as Record<string, unknown>)?.images as { url: string; caption: string }[]) ?? [];
  const [lightbox, setLightbox] = useState<number | null>(null);

  if (!images.length) return null;

  return (
    <GlassCard className={className} hoverScale={false}>
      <div className="relative p-6">
        {t?.title && (
          <h2 className="mb-4 text-xl font-bold text-gray-900">{t.title}</h2>
        )}

        <div className={`grid gap-3 ${
          images.length === 1
            ? "grid-cols-1"
            : images.length === 2
            ? "grid-cols-2"
            : "grid-cols-2 sm:grid-cols-3"
        }`}>
          {images.map((img, i) => (
            <button
              key={i}
              onClick={() => setLightbox(i)}
              className="group/img relative overflow-hidden rounded-xl border border-white/20 shadow-md transition-all duration-300 hover:shadow-lg hover:scale-[1.03]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img.url}
                alt={img.caption || ""}
                className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover/img:scale-110"
              />
              {img.caption && (
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent px-3 pb-2 pt-6">
                  <p className="text-xs font-medium text-white">{img.caption}</p>
                </div>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Lightbox */}
      {lightbox !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
          onClick={() => setLightbox(null)}
        >
          <div className="relative max-h-[90vh] max-w-[90vw]" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={images[lightbox].url}
              alt={images[lightbox].caption || ""}
              className="max-h-[85vh] rounded-2xl object-contain shadow-2xl"
            />
            {images[lightbox].caption && (
              <p className="mt-3 text-center text-sm text-white/80">
                {images[lightbox].caption}
              </p>
            )}

            <button
              onClick={() => setLightbox(null)}
              className="absolute -right-3 -top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-sm transition-colors hover:bg-white/20"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            {images.length > 1 && (
              <>
                <button
                  onClick={() => setLightbox(lightbox > 0 ? lightbox - 1 : images.length - 1)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-sm transition-colors hover:bg-white/20"
                >
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                <button
                  onClick={() => setLightbox(lightbox < images.length - 1 ? lightbox + 1 : 0)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-sm transition-colors hover:bg-white/20"
                >
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </GlassCard>
  );
}

// ── CTA ───────────────────────────────────────────────────

function CtaCell({
  section,
  className,
}: {
  section: AboutSectionData;
  className: string;
}) {
  const t = section.translation;

  return (
    <GlassCard className={className} hoverScale={false}>
      <div className="absolute inset-0 bg-gradient-to-r from-blue-600/5 via-purple-600/5 to-blue-600/5" />

      <div className="relative flex flex-col items-center justify-center gap-4 p-8 text-center sm:p-12">
        {t?.title && (
          <h2 className="text-2xl font-bold text-gray-900 sm:text-3xl">
            {t.title}
          </h2>
        )}
        {t?.subtitle && (
          <p className="max-w-xl text-base text-gray-600">{t.subtitle}</p>
        )}
        {t?.buttonText && t?.buttonUrl && (
          <a
            href={t.buttonUrl}
            className="mt-2 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-8 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-500/25 transition-all hover:shadow-xl hover:shadow-blue-500/35 hover:brightness-110"
          >
            {t.buttonText}
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </a>
        )}
      </div>
    </GlassCard>
  );
}
