import { apiLang } from "./simcard";

/**
 * Seasonal decorations staff switch on in SimCard ("Chủ đề theo mùa"), the same
 * ones the customer app shows. Any part may be missing: skip only that part.
 */
export type Theme = {
  id: number;
  version: number;
  startsAt: string;
  endsAt: string;
  languages: string[];
  greeting: Record<string, string> | null;
  header: {
    imageUrl: string;
    /** "bottom": drawn for a 390 px screen, its lower edge fades into the page. */
    anchor: "bottom" | "cover";
    dim: number;
    /** Colour of the text on top of the picture. */
    tone: "light" | "dark";
    color: string;
  } | null;
  stickers: {
    imageUrls: string[];
    scope: "all" | "promo";
    size: number;
    top: number;
    right: number;
  } | null;
  tabBar: { imageUrl: string; height: number; overlap: number } | null;
  effect: ThemeEffect | null;
};

export type ThemeEffect = {
  imageUrls: string[];
  count: number;
  size: [number, number];
  seconds: [number, number];
  sway: number;
  spin: number;
  flip: boolean;
  up: boolean;
};

/** The app's rule: fewest languages first, then the later start, then the newer id. */
export function pickTheme(
  themes: Theme[],
  locale: string,
  now: number,
): Theme | null {
  const lang = apiLang(locale);
  return (
    themes
      .filter(
        (t) =>
          Date.parse(t.startsAt) <= now &&
          now < Date.parse(t.endsAt) &&
          t.languages.includes(lang),
      )
      .sort(
        (a, b) =>
          a.languages.length - b.languages.length ||
          Date.parse(b.startsAt) - Date.parse(a.startsAt) ||
          b.id - a.id,
      )[0] ?? null
  );
}

export type Grain = {
  url: string;
  size: number;
  delay: number;
  seconds: number;
  x: number;
  sway: number;
  wave: number;
  phase: number;
  turn: number;
  spin: number;
  alpha: number;
};

/** Copied from `src/features/themes/grains.ts` of the customer app. */
function random(seed: number) {
  let s = Math.abs(Math.trunc(seed)) % 2147483647 || 1;
  return () => {
    s = (s * 48271) % 2147483647;
    return s / 2147483647;
  };
}

export function makeGrains(
  e: ThemeEffect,
  width: number,
  seed: number,
): Grain[] {
  const r = random(seed);
  // The count is meant for a phone; wide screens need more to look as full.
  const count = Math.round(e.count * Math.min(2.5, Math.max(1, width / 430)));
  return Array.from({ length: count }, (_, i) => {
    const big = r();
    const seconds =
      (e.seconds[1] - big * (e.seconds[1] - e.seconds[0])) *
      (0.92 + r() * 0.16);
    return {
      url: e.imageUrls[i % e.imageUrls.length],
      size: e.size[0] + big * (e.size[1] - e.size[0]),
      seconds,
      delay: i < 7 ? r() * 0.5 : r() * Math.max(0.6, 8 - seconds * 0.72),
      x: -10 + r() * (width + 10),
      sway: e.sway * (0.5 + r() * 0.8),
      wave: (0.5 + r() * 0.7) * 2,
      phase: r() * 6.28,
      turn: e.spin ? r() * 360 : 0,
      spin: (r() > 0.5 ? 1 : -1) * e.spin * (0.5 + r()),
      alpha: 0.72 + big * 0.28,
    };
  });
}

export function grainAt(
  g: Grain,
  height: number,
  { flip, up }: ThemeEffect,
  seconds: number,
) {
  const t = Math.min(g.seconds, Math.max(0, seconds - g.delay));
  const u = t / g.seconds;
  return {
    opacity: g.alpha * Math.max(0, Math.min(1, u * 9, (1 - u) * 7)),
    x: g.x + Math.sin(t * g.wave + g.phase) * g.sway,
    y: up ? height + 20 - u * (height + 100) : -40 + u * (height + 70),
    rotate: g.turn + g.spin * u,
    scaleX: flip ? 0.35 + 0.65 * Math.abs(Math.cos(t * 1.7 + g.phase)) : 1,
  };
}
