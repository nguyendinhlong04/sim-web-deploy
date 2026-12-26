import { join } from "node:path";
import sharp, { type OverlayOptions } from "sharp";

/**
 * Draws the 1200×630 picture Facebook, Zalo, LINE… show for a shared link.
 *
 * Text goes through sharp (Pango), not next/og: next/og does not shape Myanmar
 * or Thai, so their vowel signs would land in the wrong place.
 */
const WIDTH = 1200;
const HEIGHT = 630;
const LEFT = 60;
const PHOTO_WIDTH = 560;

const FONT_DIR = join(process.cwd(), "src/assets/share-fonts");
const FONTS = [
  "BeVietnamPro-ExtraBold.ttf",
  "BeVietnamPro-SemiBold.ttf",
  "NotoSansThai-Bold.ttf",
  "NotoSansMyanmar-Bold.ttf",
  "NotoSansJP-Bold.ttf",
];
const FALLBACK = "Noto Sans Thai,Noto Sans Myanmar,Noto Sans JP";
const HEAVY = `face="Be Vietnam Pro ExtraBold,${FALLBACK}" weight="800"`;
const MEDIUM = `face="Be Vietnam Pro SemiBold,${FALLBACK}" weight="600"`;

const INK = "#101B33";
const MUTED = "#3F4A63";
const NAVY = "#14337F";
const BLUE = "#1E63D0";
const WHITE = "#FFFFFF";

export type ShareCard = {
  shopName: string;
  logo: Buffer | null;
  title: string;
  /** One or two short facts under the title. */
  subtitle?: string;
  /** Small label at the bottom, such as the category. */
  tag?: string | null;
  /** Fills the right side. Without it the card is a full-width blue one. */
  photo?: Buffer | null;
  /** The photo is a banner or a wide device: show all of it, cut nothing. */
  wholePhoto?: boolean;
  /** Drawn as a calendar page on the blue card. */
  day?: { month: string; date: string; weekday: string };
};

// macOS only (Linux always works this way): use the files above, not the fonts
// installed on the developer's computer. Read when the first text is drawn.
process.env.PANGOCAIRO_BACKEND ??= "fontconfig";

type Drawn = { input: Buffer; width: number; height: number };

const escape = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Emoji have no glyph in these fonts and would be drawn as empty boxes. */
export const plain = (text: string) =>
  text
    .replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u200D\uFE0F]/gu, "")
    .replace(/\s+/g, " ")
    .trim();

/** Thai words the dictionary behind Intl.Segmenter cuts in two. */
const WHOLE = ["ญี่ปุ่น", "ซิม", "ไวไฟ"].map(
  (word) => [new RegExp([...word].join("\u200B?"), "gu"), word] as const,
);
const SPACELESS = /[\p{Script=Thai}\p{Script=Myanmar}]/u;

/** Thai and Myanmar have no spaces: marks where a line may end between words. */
function breakable(text: string): string {
  if (!SPACELESS.test(text)) return text;
  const locale = /\p{Script=Thai}/u.test(text) ? "th" : "my";
  const marked = [
    ...new Intl.Segmenter(locale, { granularity: "word" }).segment(text),
  ]
    .map(({ segment }) => segment)
    .join("\u200B");
  return WHOLE.reduce((out, [split, word]) => out.replace(split, word), marked);
}

async function draw(
  text: string,
  face: string,
  size: number,
  color: string,
  width?: number,
): Promise<Drawn> {
  const markup = `<span ${face} size="${size * 1024}" foreground="${color}">${escape(breakable(text))}</span>`;
  const { data, info } = await sharp({
    text: {
      text: markup,
      fontfile: join(FONT_DIR, FONTS[0]),
      width,
      // Points and pixels are the same at 72 dpi.
      dpi: 72,
      rgba: true,
      wrap: "word-char",
      spacing: Math.round(size * 0.12),
    },
  })
    .png()
    .toBuffer({ resolveWithObject: true });
  return { input: data, width: info.width, height: info.height };
}

let fontsReady: Promise<unknown> | null = null;

/** A font file is known to Pango once any text has been drawn with it. */
function loadFonts() {
  fontsReady ??= Promise.all(
    FONTS.map((file) =>
      sharp({ text: { text: "a", fontfile: join(FONT_DIR, file) } })
        .png()
        .toBuffer(),
    ),
  ).catch((error) => {
    fontsReady = null;
    throw error;
  });
  return fontsReady;
}

/** The largest size that fits, shortened with "…" if even the smallest is too tall. */
async function fit(
  text: string,
  face: string,
  sizes: number[],
  color: string,
  width: number,
  maxHeight: number,
): Promise<Drawn> {
  for (const size of sizes) {
    const drawn = await draw(text, face, size, color, width);
    if (drawn.height <= maxHeight) return drawn;
  }
  const smallest = sizes[sizes.length - 1];
  const letters = [
    ...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text),
  ].map((s) => s.segment);
  let low = 1;
  let high = letters.length;
  let best = await draw("…", face, smallest, color, width);
  while (low <= high) {
    const middle = (low + high) >> 1;
    const short = `${letters.slice(0, middle).join("").trimEnd()}…`;
    const drawn = await draw(short, face, smallest, color, width);
    if (drawn.height <= maxHeight) {
      best = drawn;
      low = middle + 1;
    } else high = middle - 1;
  }
  return best;
}

type Rgb = { r: number; g: number; b: number };

/** The colour behind a studio photo, or null when the corners differ or are dark. */
async function lightBackdrop(photo: Buffer, w: number, h: number) {
  const corners = await Promise.all(
    [
      [0, 0],
      [w - 8, 0],
      [0, h - 8],
      [w - 8, h - 8],
    ].map(async ([left, top]) => {
      const [r, g, b] = await sharp(photo)
        .extract({ left, top, width: 8, height: 8 })
        .resize(1, 1)
        .raw()
        .toBuffer();
      return { r, g, b };
    }),
  );
  const values = corners.flatMap(({ r, g, b }) => [r, g, b]);
  const lowest = Math.min(...values);
  if (lowest < 232 || Math.max(...values) - lowest > 14) return null;
  const mean = (key: keyof Rgb) =>
    Math.round(corners.reduce((sum, c) => sum + c[key], 0) / corners.length);
  return {
    color: { r: mean("r"), g: mean("g"), b: mean("b") },
    white: lowest >= 250,
  };
}

/** The right side of a card: the photo fills it, unless that would cut the product. */
async function photoPanel(source: Buffer, whole: boolean): Promise<Buffer> {
  const { data: photo, info } = await sharp(source)
    .rotate()
    .flatten({ background: WHITE })
    .png()
    .toBuffer({ resolveWithObject: true });
  const ratio = info.width / info.height;
  const backdrop = await lightBackdrop(photo, info.width, info.height);
  const panel = { width: PHOTO_WIDTH, height: HEIGHT };

  if (backdrop?.white) {
    const trimmed = await sharp(photo)
      .trim({ background: WHITE, threshold: 12 })
      .toBuffer();
    const inside = await sharp(trimmed)
      .resize(PHOTO_WIDTH - 70, HEIGHT - 110, { fit: "inside" })
      .png()
      .toBuffer();
    return sharp({ create: { ...panel, channels: 3, background: WHITE } })
      .composite([{ input: inside }])
      .png()
      .toBuffer();
  }
  if (backdrop && ratio > 0.8 && ratio < 1.1) {
    return sharp(photo)
      .resize({ ...panel, fit: "contain", background: backdrop.color })
      .png()
      .toBuffer();
  }
  if (whole && ratio > 1.1) {
    const inside = await sharp(photo).resize({ width: PHOTO_WIDTH }).toBuffer();
    return sharp(photo)
      .resize({ ...panel, fit: "cover" })
      .blur(40)
      .composite([{ input: inside }])
      .png()
      .toBuffer();
  }
  return sharp(photo).resize({ ...panel, fit: "cover" }).png().toBuffer();
}

const svg = (body: string, width = WIDTH, height = HEIGHT) =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${body}</svg>`,
  );

const at = (drawn: Drawn, left: number, top: number): OverlayOptions => ({
  input: drawn.input,
  left: Math.round(left),
  top: Math.round(top),
});

export async function drawShareCard(card: ShareCard): Promise<Buffer> {
  await loadFonts();
  const onBlue = !card.photo;
  const layers: OverlayOptions[] = [];
  const room = onBlue ? 720 : WIDTH - PHOTO_WIDTH - LEFT * 2 + 20;

  if (onBlue) {
    layers.push({
      input: svg(
        `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${NAVY}"/><stop offset=".62" stop-color="${BLUE}"/><stop offset="1" stop-color="#27A9D8"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/><rect x="${LEFT}" y="52" width="80" height="80" rx="16" fill="#fff"/>`,
      ),
    });
  } else {
    const photo = await photoPanel(card.photo!, card.wholePhoto ?? false);
    layers.push({ input: photo, left: WIDTH - PHOTO_WIDTH, top: 0 });
  }

  // Shop: logo and name.
  let nameLeft = LEFT;
  if (card.logo) {
    const side = onBlue ? 66 : 80;
    const logo = await sharp(card.logo)
      .resize(side, side, { fit: "contain", background: "#FFFFFF00" })
      .png()
      .toBuffer();
    const inset = (80 - side) / 2;
    layers.push({ input: logo, left: LEFT + inset, top: 52 + inset });
    nameLeft += 80 + 18;
  }
  const name = await draw(card.shopName, HEAVY, 38, onBlue ? WHITE : NAVY);
  layers.push(at(name, nameLeft, 92 - name.height / 2));

  // Label at the bottom.
  const tag = card.tag ? plain(card.tag) : "";
  if (tag) {
    const label = await fit(tag, HEAVY, [25, 22], BLUE, room - 44, 40);
    const height = 52;
    layers.push({
      input: svg(
        `<rect width="${label.width + 44}" height="${height}" rx="${height / 2}" fill="${onBlue ? WHITE : "#E8F0FE"}"/>`,
        label.width + 44,
        height,
      ),
      left: LEFT,
      top: 526,
    });
    layers.push(at(label, LEFT + 22, 526 + (height - label.height) / 2));
  }

  // Title and facts, centred between the shop and the label.
  const top = 158;
  const bottom = tag ? 504 : 578;
  const facts = card.subtitle ? plain(card.subtitle) : "";
  const title = await fit(
    plain(card.title),
    HEAVY,
    [60, 54, 48, 42, 38],
    onBlue ? WHITE : INK,
    room,
    facts ? 230 : bottom - top,
  );
  const sub = facts
    ? await fit(facts, MEDIUM, [30, 27], onBlue ? "#DCE8FF" : MUTED, room, 84)
    : null;
  const block = title.height + (sub ? sub.height + 34 : 0);
  const start = top + (bottom - top - block) / 2;
  layers.push(at(title, LEFT, start));
  if (sub) layers.push(at(sub, LEFT, start + title.height + 34));

  if (card.day) {
    const [left, y, w, h] = [865, 165, 270, 300];
    layers.push({
      input: svg(
        `<rect x="${left}" y="${y}" width="${w}" height="${h}" rx="32" fill="#fff"/><path d="M${left} ${y + 76}v-44a32 32 0 0 1 32-32h${w - 64}a32 32 0 0 1 32 32v44z" fill="#C93A3A"/>`,
      ),
    });
    const centre = left + w / 2;
    const month = await fit(card.day.month, HEAVY, [32, 26, 22], WHITE, 230, 52);
    const date = await draw(card.day.date, HEAVY, 136, INK);
    const weekday = await fit(card.day.weekday, HEAVY, [28, 24, 20], MUTED, 240, 48);
    layers.push(at(month, centre - month.width / 2, y + 38 - month.height / 2));
    layers.push(at(date, centre - date.width / 2, y + 158 - date.height / 2));
    layers.push(at(weekday, centre - weekday.width / 2, y + 258 - weekday.height / 2));
  }

  // Nothing to picture: the shop's logo takes the calendar's place.
  if (onBlue && !card.day && card.logo) {
    layers.push({
      input: svg(
        `<rect x="865" y="180" width="270" height="270" rx="44" fill="#fff"/>`,
      ),
    });
    layers.push({
      input: await sharp(card.logo)
        .resize(206, 206, { fit: "contain", background: "#FFFFFF00" })
        .png()
        .toBuffer(),
      left: 897,
      top: 212,
    });
  }

  return sharp({
    create: { width: WIDTH, height: HEIGHT, channels: 3, background: WHITE },
  })
    .composite(layers)
    .jpeg({ quality: 86, mozjpeg: true })
    .toBuffer();
}
