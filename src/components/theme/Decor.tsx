"use client";

import type { ReactNode } from "react";
import { apiLang } from "@/lib/simcard";
import { useTheme } from "./ThemeProvider";

/**
 * Theme pictures come straight from SimCard: they are small WebP files already,
 * and the image resizer only takes product photos.
 */
function Picture({
  src,
  className,
  style,
}: {
  src: string;
  className: string;
  style?: React.CSSProperties;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      aria-hidden
      draggable={false}
      // A missing decoration leaves no broken-image mark.
      onError={(e) => (e.currentTarget.style.visibility = "hidden")}
      className={`pointer-events-none max-w-none select-none ${className}`}
      style={style}
    />
  );
}

/**
 * Pictures are drawn for a phone. Wider screens repeat them from the middle
 * outwards, every other one mirrored so that the edges meet.
 */
const TILES = [0, 1, 2, 3, 4, 5, 6];
const tileClass = (i: number) =>
  `${i === 3 ? "" : "hidden sm:block"} ${i % 2 === 0 ? "-scale-x-100" : ""}`;

/** Top of the home page: the season's picture behind the title and search box. */
export function ThemeHero({
  locale,
  children,
}: {
  locale: string;
  children: ReactNode;
}) {
  const theme = useTheme();
  const art = theme?.header;
  // Written to be followed by the customer's name, which the web does not know.
  const greeting = theme?.greeting?.[apiLang(locale)]?.replace(/[\s,،、]+$/, "");
  if (!art) return children;

  return (
    <div
      data-tone={art.tone}
      className="theme-hero relative -mt-10 pb-[84px] pt-6 lg:pb-[128px] lg:pt-9"
    >
      <div
        className="absolute inset-y-0 left-1/2 flex w-screen -translate-x-1/2 items-end justify-center overflow-hidden"
        style={{ backgroundColor: art.color }}
      >
        {art.anchor === "bottom" ? (
          TILES.map((i) => (
            <Picture
              key={i}
              src={art.imageUrl}
              className={`h-auto w-full shrink-0 sm:w-[560px] ${tileClass(i)}`}
            />
          ))
        ) : (
          <Picture src={art.imageUrl} className="h-full w-full object-cover" />
        )}
        {art.dim > 0 && (
          <div
            className={`absolute inset-0 ${art.tone === "light" ? "bg-black" : "bg-white"}`}
            style={{ opacity: art.dim }}
          />
        )}
      </div>
      <div className="relative">
        {greeting && (
          <p className="theme-greeting mb-1.5 text-[14px] font-semibold leading-[1.4] lg:text-base">
            {greeting}
          </p>
        )}
        {children}
      </div>
    </div>
  );
}

/** Sits on the top right corner of a card; the parent is `relative`. */
export function ThemeSticker({
  index,
  promo = false,
}: {
  index: number;
  promo?: boolean;
}) {
  const s = useTheme()?.stickers;
  if (!s?.imageUrls.length || (s.scope === "promo" && !promo)) return null;
  return (
    <Picture
      src={s.imageUrls[index % s.imageUrls.length]}
      className="absolute z-10 object-contain"
      style={{ width: s.size, height: s.size, top: s.top, right: s.right }}
    />
  );
}

/** The app's strip above its tab bar; here it stands on the footer. */
export function ThemeStrip() {
  const strip = useTheme()?.tabBar;
  if (!strip) return null;
  return (
    <div
      className="pointer-events-none relative z-10 flex justify-center overflow-hidden"
      style={{ marginTop: -strip.height, top: strip.overlap }}
    >
      {TILES.map((i) => (
        <Picture
          key={i}
          src={strip.imageUrl}
          className={`h-auto w-full shrink-0 sm:w-[430px] ${tileClass(i)}`}
        />
      ))}
    </div>
  );
}
