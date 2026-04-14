import { prisma } from "@/lib/prisma";

type AboutTranslation = {
  title: string;
  subtitle: string | null;
  description: string | null;
  buttonText: string | null;
  buttonUrl: string | null;
};

export type AboutSectionData = {
  sectionKey: string;
  sectionType: string;
  sortOrder: number;
  gridSize: string;
  imageUrl: string | null;
  extraData: Record<string, unknown> | null;
  translation: AboutTranslation | null;
};

export type AboutData = {
  sections: AboutSectionData[];
};

const cache = new Map<string, { data: AboutData; time: number }>();
const CACHE_TTL_MS = 60_000;

function parseExtraData(raw: string | null): Record<string, unknown> | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function mapSection(
  section: {
    sectionKey: string;
    sectionType: string;
    sortOrder: number;
    gridSize: string;
    imageUrl: string | null;
    extraData: string | null;
    translations: {
      locale: string;
      title: string;
      subtitle: string | null;
      description: string | null;
      buttonText: string | null;
      buttonUrl: string | null;
    }[];
  },
  locale: string
): AboutSectionData {
  const t = section.translations.find((tr) => tr.locale === locale) ?? null;
  return {
    sectionKey: section.sectionKey,
    sectionType: section.sectionType,
    sortOrder: section.sortOrder,
    gridSize: section.gridSize,
    imageUrl: section.imageUrl,
    extraData: parseExtraData(section.extraData),
    translation: t
      ? {
          title: t.title,
          subtitle: t.subtitle,
          description: t.description,
          buttonText: t.buttonText,
          buttonUrl: t.buttonUrl,
        }
      : null,
  };
}

export async function getAboutData(locale: string): Promise<AboutData> {
  const now = Date.now();
  const cached = cache.get(locale);
  if (cached && now - cached.time < CACHE_TTL_MS) {
    return cached.data;
  }

  const sections = await prisma.aboutSection.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { sortOrder: "asc" },
    include: {
      translations: {
        where: { locale },
      },
    },
  });

  const data: AboutData = {
    sections: sections.map((s) => mapSection(s, locale)),
  };

  cache.set(locale, { data, time: now });
  return data;
}

export function invalidateAboutCache() {
  cache.clear();
}
