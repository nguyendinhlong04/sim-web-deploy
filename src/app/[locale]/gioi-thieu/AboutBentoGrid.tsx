"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Check, ChevronLeft, ChevronRight, HeartHandshake, ShieldCheck, X } from "lucide-react";
import type { AboutSectionData } from "@/lib/about-cache";

type Props = {
  sections: AboutSectionData[];
};

const VALUE_ICONS = [ShieldCheck, HeartHandshake, Check];

function splitLines(text: string | null | undefined): string[] {
  if (!text) return [];
  return text
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export default function AboutBentoGrid({ sections }: Props) {
  const t = useTranslations("Pages");

  if (!sections.length) {
    return (
      <div className="py-20 text-center">
        <p className="font-mono text-xs uppercase tracking-[.16em] text-ink-3">
          {t("aboutDesc")}
        </p>
      </div>
    );
  }

  const hero = sections.find((s) => s.sectionType === "HERO") ?? null;
  const stats = sections.filter((s) => s.sectionType === "STAT");
  const missions = sections.filter((s) => s.sectionType === "MISSION");
  const visions = sections.filter((s) => s.sectionType === "VISION");
  const values = sections.filter((s) => s.sectionType === "VALUE");
  const galleries = sections.filter((s) => s.sectionType === "GALLERY");
  const ctas = sections.filter((s) => s.sectionType === "CTA");

  const mission = missions[0] ?? null;
  const vision = visions[0] ?? null;
  const extraStory = [...missions.slice(1), ...visions.slice(1)];

  return (
    <div className="flex flex-col">
      {/* ── Hero ─────────────────────────────────────────── */}
      {hero && (
        <section className="pt-4 text-center sm:pt-8">
          <div className="font-mono text-xs uppercase tracking-[.16em] text-accent">
            {hero.translation?.subtitle || t("about")}
          </div>
          <h1 className="mx-auto mt-4 max-w-[760px] text-balance text-[32px] font-semibold leading-[1.08] tracking-[-.03em] sm:text-[48px]">
            {hero.translation?.title}
          </h1>
          {hero.translation?.description && (
            <p className="mx-auto mt-5 max-w-[620px] text-[16px] leading-[1.62] text-ink-2 sm:text-[18px]">
              {hero.translation.description}
            </p>
          )}
          {hero.translation?.buttonText && hero.translation?.buttonUrl && (
            <a
              href={hero.translation.buttonUrl}
              className="mt-7 inline-flex items-center gap-2 rounded-[12px] bg-accent px-[22px] py-3 text-sm font-semibold text-white transition hover:-translate-y-px hover:bg-accent-dark"
            >
              {hero.translation.buttonText}
              <span aria-hidden>→</span>
            </a>
          )}
        </section>
      )}

      {/* ── Image band ───────────────────────────────────── */}
      {hero?.imageUrl && (
        <section className="mt-12">
          <div className="aspect-[21/8] overflow-hidden rounded-[26px] bg-[repeating-linear-gradient(135deg,#F1F4F8_0_16px,#F7F9FC_16px_32px)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={hero.imageUrl}
              alt={hero.translation?.title ?? ""}
              className="h-full w-full object-cover"
            />
          </div>
        </section>
      )}

      {/* ── Stats ────────────────────────────────────────── */}
      {stats.length > 0 && (
        <section className="mt-14">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-[22px]">
            {stats.map((stat) => (
              <div
                key={stat.sectionKey}
                className="rounded-card border border-[#ECEEF2] bg-white p-5 sm:p-7"
              >
                <div className="text-[30px] font-semibold tracking-[-.025em] sm:text-[40px]">
                  {String((stat.extraData as Record<string, unknown>)?.statValue ?? "")}
                </div>
                <div className="mt-1.5 font-mono text-[11px] tracking-[.04em] text-ink-3">
                  {stat.translation?.title}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── Story: mission + commitments card ────────────── */}
      {(mission || vision) && (
        <section className="mt-16 lg:mt-20">
          <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
            {mission && (
              <div>
                <div className="font-mono text-xs uppercase tracking-[.16em] text-accent">
                  {mission.translation?.subtitle || t("aboutStoryLabel")}
                </div>
                <h2 className="mt-3.5 text-balance text-[24px] font-semibold leading-[1.18] tracking-[-.025em] sm:text-[30px]">
                  {mission.translation?.title}
                </h2>
                {splitLines(mission.translation?.description).map((paragraph, i) => (
                  <p
                    key={i}
                    className={`text-[15.5px] leading-[1.7] text-ink-2 ${i === 0 ? "mt-[18px]" : "mt-3.5"}`}
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            )}
            {vision && (
              <div className="relative overflow-hidden rounded-[24px] bg-[#0B0F1A] p-7 sm:p-[34px]">
                <div className="absolute -right-10 -top-[50px] h-[220px] w-[220px] rounded-full bg-[radial-gradient(circle,#6286ED_0%,transparent_68%)] opacity-[.34]" />
                <div className="relative">
                  <div className="font-mono text-[10.5px] uppercase tracking-[.1em] text-[#87A3F1]">
                    {vision.translation?.title}
                  </div>
                  <div className="mt-[18px] flex flex-col gap-4">
                    {splitLines(vision.translation?.description).map((line, i, arr) => (
                      <div key={i} className="flex flex-col gap-4">
                        <div className="flex items-start gap-[13px]">
                          <Check
                            size={20}
                            strokeWidth={2}
                            className="mt-px shrink-0 text-[#87A3F1]"
                          />
                          <span className="text-[15px] leading-[1.55] text-[#E7EAF0]">
                            {line}
                          </span>
                        </div>
                        {i < arr.length - 1 && (
                          <div className="h-px bg-white/[.08]" />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
          {extraStory.length > 0 && (
            <div className="mt-6 grid gap-[22px] md:grid-cols-2">
              {extraStory.map((section) => (
                <div
                  key={section.sectionKey}
                  className="rounded-[22px] border border-[#ECEEF2] bg-white p-7"
                >
                  <h3 className="text-[19px] font-semibold">
                    {section.translation?.title}
                  </h3>
                  <p className="mt-2 text-[14.5px] leading-[1.6] text-[#697186]">
                    {section.translation?.description}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ── Values ───────────────────────────────────────── */}
      {values.length > 0 && (
        <section className="mt-16 lg:mt-20">
          <div className="font-mono text-xs uppercase tracking-[.16em] text-[#9AA3B2]">
            {t("aboutValuesLabel")}
          </div>
          <div className="mt-7 grid gap-[22px] sm:grid-cols-2 lg:grid-cols-3">
            {values.map((value, idx) => {
              const emoji = (value.extraData as Record<string, string>)?.icon;
              const FallbackIcon = VALUE_ICONS[idx % VALUE_ICONS.length];
              return (
                <div
                  key={value.sectionKey}
                  className="rounded-[22px] border border-[#ECEEF2] bg-white p-7 transition-all duration-200 hover:-translate-y-[3px] hover:border-accent/40 hover:shadow-[0_18px_36px_-22px_rgba(16,24,40,.3)] sm:p-[30px]"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-[13px] bg-accent/[.08] text-accent">
                    {emoji ? (
                      <span className="text-[22px] leading-none">{emoji}</span>
                    ) : (
                      <FallbackIcon size={23} strokeWidth={1.7} />
                    )}
                  </div>
                  <h3 className="mt-[18px] text-[19px] font-semibold">
                    {value.translation?.title}
                  </h3>
                  <p className="mt-2 text-[14.5px] leading-[1.6] text-[#697186]">
                    {value.translation?.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ── Gallery ──────────────────────────────────────── */}
      {galleries.map((gallery) => (
        <GallerySection key={gallery.sectionKey} section={gallery} />
      ))}

      {/* ── CTA band ─────────────────────────────────────── */}
      {ctas.map((cta) => (
        <section key={cta.sectionKey} className="mt-16 lg:mt-20">
          <div className="relative overflow-hidden rounded-[26px] bg-accent p-10 text-center sm:p-14">
            <div className="absolute -right-[30px] -top-[50px] h-[220px] w-[220px] rounded-full bg-white/[.14]" />
            <div className="absolute -bottom-[70px] -left-[30px] h-[200px] w-[200px] rounded-full bg-black/10" />
            <div className="relative">
              <h2 className="text-[26px] font-semibold tracking-[-.025em] text-white sm:text-[32px]">
                {cta.translation?.title}
              </h2>
              {cta.translation?.subtitle && (
                <p className="mx-auto mt-3 max-w-[440px] text-[16px] leading-[1.55] text-white/85">
                  {cta.translation.subtitle}
                </p>
              )}
              {cta.translation?.buttonText && cta.translation?.buttonUrl && (
                <a
                  href={cta.translation.buttonUrl}
                  className="mt-[26px] inline-flex items-center gap-2 rounded-[13px] bg-white px-[30px] py-[15px] text-[15.5px] font-semibold text-accent transition hover:-translate-y-px"
                >
                  {cta.translation.buttonText}
                  <span aria-hidden className="text-[16px]">→</span>
                </a>
              )}
            </div>
          </div>
        </section>
      ))}
    </div>
  );
}

// ── Gallery (keeps lightbox behaviour) ─────────────────────

function GallerySection({ section }: { section: AboutSectionData }) {
  const t = section.translation;
  const images =
    ((section.extraData as Record<string, unknown>)?.images as {
      url: string;
      caption: string;
    }[]) ?? [];
  const [lightbox, setLightbox] = useState<number | null>(null);

  if (!images.length) return null;

  return (
    <section className="mt-16 lg:mt-20">
      {t?.title && (
        <div className="font-mono text-xs uppercase tracking-[.16em] text-[#9AA3B2]">
          {t.title}
        </div>
      )}
      <div
        className={`mt-7 grid gap-4 ${
          images.length === 1
            ? "grid-cols-1"
            : images.length === 2
              ? "grid-cols-2"
              : "grid-cols-2 sm:grid-cols-3"
        }`}
      >
        {images.map((img, i) => (
          <button
            key={i}
            onClick={() => setLightbox(i)}
            className="group/img relative overflow-hidden rounded-[16px] border border-[#ECEEF2] bg-white transition-all duration-200 hover:-translate-y-[3px] hover:border-accent/40 hover:shadow-[0_18px_36px_-22px_rgba(16,24,40,.3)]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={img.url}
              alt={img.caption || ""}
              className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover/img:scale-105"
            />
            {img.caption && (
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent px-3 pb-2 pt-6">
                <p className="text-xs font-medium text-white">{img.caption}</p>
              </div>
            )}
          </button>
        ))}
      </div>

      {/* Lightbox */}
      {lightbox !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
          onClick={() => setLightbox(null)}
        >
          <div
            className="relative max-h-[90vh] max-w-[90vw]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={images[lightbox].url}
              alt={images[lightbox].caption || ""}
              className="max-h-[85vh] rounded-[20px] object-contain shadow-pop"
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
              <X size={20} strokeWidth={2} />
            </button>

            {images.length > 1 && (
              <>
                <button
                  onClick={() =>
                    setLightbox(lightbox > 0 ? lightbox - 1 : images.length - 1)
                  }
                  className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-sm transition-colors hover:bg-white/20"
                >
                  <ChevronLeft size={20} strokeWidth={2} />
                </button>
                <button
                  onClick={() =>
                    setLightbox(lightbox < images.length - 1 ? lightbox + 1 : 0)
                  }
                  className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-sm transition-colors hover:bg-white/20"
                >
                  <ChevronRight size={20} strokeWidth={2} />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
