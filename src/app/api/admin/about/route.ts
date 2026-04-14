import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { prisma } from "@/lib/prisma";
import { invalidateAboutCache } from "@/lib/about-cache";

async function isAdmin(request: NextRequest): Promise<boolean> {
  const token = await getToken({
    req: request,
    secret: process.env.NEXTAUTH_SECRET,
  });
  return !!token;
}

/**
 * GET /api/admin/about
 * Returns all about sections with ALL translations (for admin editing).
 */
export async function GET(request: NextRequest) {
  if (!(await isAdmin(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const sections = await prisma.aboutSection.findMany({
      orderBy: [{ sortOrder: "asc" }],
      include: { translations: true },
    });

    return NextResponse.json({ sections });
  } catch {
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

type TranslationInput = {
  locale: string;
  title: string;
  subtitle?: string;
  description?: string;
  buttonText?: string;
  buttonUrl?: string;
};

type SectionInput = {
  id?: string;
  sectionType: string;
  sectionKey: string;
  sortOrder?: number;
  gridSize?: string;
  imageUrl?: string;
  extraData?: string;
  status?: string;
  translations: TranslationInput[];
};

/**
 * PUT /api/admin/about
 * Upserts all about sections and their translations.
 * Body: { sections: SectionInput[] }
 */
export async function PUT(request: NextRequest) {
  if (!(await isAdmin(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const { sections } = body as { sections?: SectionInput[] };

    if (!sections || !Array.isArray(sections)) {
      return NextResponse.json(
        { error: "Invalid body: sections array required" },
        { status: 400 }
      );
    }

    const existingKeys = await prisma.aboutSection.findMany({
      select: { id: true, sectionKey: true },
    });
    const incomingKeys = new Set(sections.map((s) => s.sectionKey));
    const toDeleteIds = existingKeys
      .filter((e) => !incomingKeys.has(e.sectionKey))
      .map((e) => e.id);

    if (toDeleteIds.length > 0) {
      await prisma.aboutSectionTranslation.deleteMany({
        where: { sectionId: { in: toDeleteIds } },
      });
      await prisma.aboutSection.deleteMany({
        where: { id: { in: toDeleteIds } },
      });
    }

    for (const section of sections) {
      const upserted = await prisma.aboutSection.upsert({
        where: { sectionKey: section.sectionKey },
        update: {
          sectionType: section.sectionType,
          sortOrder: section.sortOrder ?? 0,
          gridSize: section.gridSize ?? "MEDIUM",
          imageUrl: section.imageUrl ?? null,
          extraData: section.extraData ?? null,
          status: section.status ?? "PUBLISHED",
        },
        create: {
          sectionType: section.sectionType,
          sectionKey: section.sectionKey,
          sortOrder: section.sortOrder ?? 0,
          gridSize: section.gridSize ?? "MEDIUM",
          imageUrl: section.imageUrl ?? null,
          extraData: section.extraData ?? null,
          status: section.status ?? "PUBLISHED",
        },
      });

      await Promise.all(
        section.translations.map((t) =>
          prisma.aboutSectionTranslation.upsert({
            where: {
              sectionId_locale: {
                sectionId: upserted.id,
                locale: t.locale,
              },
            },
            update: {
              title: t.title ?? "",
              subtitle: t.subtitle ?? null,
              description: t.description ?? null,
              buttonText: t.buttonText ?? null,
              buttonUrl: t.buttonUrl ?? null,
            },
            create: {
              sectionId: upserted.id,
              locale: t.locale,
              title: t.title ?? "",
              subtitle: t.subtitle ?? null,
              description: t.description ?? null,
              buttonText: t.buttonText ?? null,
              buttonUrl: t.buttonUrl ?? null,
            },
          })
        )
      );
    }

    invalidateAboutCache();

    const updated = await prisma.aboutSection.findMany({
      orderBy: [{ sortOrder: "asc" }],
      include: { translations: true },
    });

    return NextResponse.json({ sections: updated });
  } catch (err) {
    console.error("About save error:", err);
    return NextResponse.json({ error: "Save failed" }, { status: 500 });
  }
}
