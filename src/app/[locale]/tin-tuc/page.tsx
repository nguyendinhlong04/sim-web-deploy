import { prisma } from "@/lib/prisma";
import { getTranslations, setRequestLocale } from "next-intl/server";
import Link from "next/link";
import Image from "next/image";
import { Prisma } from "@prisma/client";

export const revalidate = 300;

const INITIAL_GRID_COUNT = 9;

export async function generateMetadata({
  params,
}: {
  params: { locale: string };
}) {
  const t = await getTranslations({ locale: params.locale, namespace: "Pages" });
  return {
    title: t("news"),
    description: t("newsDetailDesc"),
  };
}

export default async function NewsPage({
  params,
}: {
  params: { locale: string };
}) {
  const locale = params.locale;
  setRequestLocale(locale);
  const [t, tHome] = await Promise.all([
    getTranslations({ locale, namespace: "Pages" }),
    getTranslations({ locale, namespace: "Home" }),
  ]);

  const where: Prisma.PostWhereInput = {
    status: "PUBLISHED",
    OR: [
      { allowedLocales: { isEmpty: true } },
      { allowedLocales: { has: locale } },
    ],
  };

  const posts = await prisma.post.findMany({
    where,
    include: {
      translations: { where: { locale } },
      author: { select: { name: true } },
      _count: { select: { comments: { where: { status: "APPROVED" } } } },
    },
    orderBy: { publishedAt: "desc" },
  });

  const getTranslation = (p: (typeof posts)[number]) => p.translations[0];
  const getTitle = (p: (typeof posts)[number]) => getTranslation(p)?.title ?? p.slug;
  const getExcerpt = (p: (typeof posts)[number]) => getTranslation(p)?.excerpt ?? "";
  const getFeaturedImg = (p: (typeof posts)[number]) => getTranslation(p)?.featuredImg;
  const getSlug = (p: (typeof posts)[number]) => getTranslation(p)?.slug || p.slug;

  const formatDate = (date: Date | null) => {
    if (!date) return "";
    return date.toLocaleDateString(locale, {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  const getMeta = (p: (typeof posts)[number]) =>
    [p.category, formatDate(p.publishedAt)].filter(Boolean).join(" · ");

  const categories = [...new Set(posts.map((p) => p.category).filter(Boolean))] as string[];
  const heroPost = posts[0];
  const remainingPosts = posts.slice(1);
  const visiblePosts = remainingPosts.slice(0, INITIAL_GRID_COUNT);
  const hiddenPosts = remainingPosts.slice(INITIAL_GRID_COUNT);

  const renderCard = (post: (typeof posts)[number]) => {
    const meta = getMeta(post);
    return (
      <Link
        key={post.id}
        href={`/${locale}/tin-tuc/${getSlug(post)}`}
        className="group flex flex-col"
      >
        <div className="relative aspect-[16/10] overflow-hidden rounded-[18px] bg-[repeating-linear-gradient(135deg,#F1F4F8_0_12px,#F7F9FC_12px_24px)] transition-all duration-200 group-hover:-translate-y-[3px] group-hover:shadow-[0_18px_36px_-22px_rgba(16,24,40,.3)]">
          {getFeaturedImg(post) && (
            <Image
              src={getFeaturedImg(post)!}
              alt={getTitle(post)}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 360px"
              className="object-cover"
            />
          )}
        </div>
        {meta && (
          <div className="mt-[15px] font-mono text-[10.5px] uppercase tracking-[.06em] text-accent">
            {meta}
          </div>
        )}
        <h3 className="mt-[9px] text-lg font-semibold leading-[1.32] tracking-[-.01em] text-ink">
          {getTitle(post)}
        </h3>
        {getExcerpt(post) && (
          <p className="mt-2 text-[13.5px] leading-[1.55] text-[#697186] line-clamp-2">
            {getExcerpt(post)}
          </p>
        )}
      </Link>
    );
  };

  return (
    <section>
      {/* Page header */}
      <div className="font-mono text-xs uppercase tracking-[.16em] text-accent">
        {t("newsEyebrow")}
      </div>
      <h1 className="mt-3 text-[32px] font-semibold leading-[1.1] tracking-[-.03em] text-ink md:text-[40px]">
        {tHome("newsTitle")}
      </h1>
      <p className="mt-3 max-w-[560px] text-base leading-[1.6] text-ink-2">
        {t("newsSub")}
      </p>

      {/* Category chips */}
      {categories.length > 0 && (
        <div className="mt-[26px] flex gap-[9px] overflow-x-auto pb-1">
          <span className="shrink-0 cursor-pointer rounded-[11px] bg-accent px-4 py-[9px] text-[13px] font-semibold text-white">
            {t("simFilterAll")}
          </span>
          {categories.map((cat) => (
            <span
              key={cat}
              className="shrink-0 cursor-pointer rounded-[11px] bg-[#F2F4F7] px-4 py-[9px] text-[13px] font-medium text-ink-2 transition-colors hover:bg-[#E9ECF1]"
            >
              {cat.charAt(0).toUpperCase() + cat.slice(1)}
            </span>
          ))}
        </div>
      )}

      {/* Featured post */}
      {heroPost && (
        <Link
          href={`/${locale}/tin-tuc/${getSlug(heroPost)}`}
          className="group mt-8 grid items-center gap-6 rounded-[24px] border border-[#ECEEF2] bg-white p-5 transition-all duration-200 hover:border-accent/30 hover:shadow-[0_22px_44px_-26px_rgba(16,24,40,.3)] md:p-6 lg:grid-cols-[1.25fr_1fr] lg:gap-10"
        >
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[18px] bg-[repeating-linear-gradient(135deg,#F1F4F8_0_13px,#F7F9FC_13px_26px)]">
            {getFeaturedImg(heroPost) && (
              <Image
                src={getFeaturedImg(heroPost)!}
                alt={getTitle(heroPost)}
                fill
                sizes="(max-width: 1024px) 100vw, 600px"
                className="object-cover"
                priority
              />
            )}
          </div>
          <div>
            <span className="inline-block rounded-[7px] bg-accent/[.08] px-2.5 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-[.06em] text-accent">
              {t("newsFeatured")}
            </span>
            {getMeta(heroPost) && (
              <div className="mt-3.5 font-mono text-[11px] uppercase tracking-[.06em] text-[#9AA3B2]">
                {getMeta(heroPost)}
              </div>
            )}
            <h2 className="mt-2.5 text-[22px] font-semibold leading-[1.22] tracking-[-.02em] text-ink md:text-[28px]">
              {getTitle(heroPost)}
            </h2>
            {getExcerpt(heroPost) && (
              <p className="mt-3 text-[15px] leading-[1.6] text-[#697186] line-clamp-3">
                {getExcerpt(heroPost)}
              </p>
            )}
            <span className="mt-5 inline-flex items-center gap-[7px] text-sm font-semibold text-accent">
              {t("newsReadMore")}
              <span className="transition-transform duration-200 group-hover:translate-x-0.5">
                →
              </span>
            </span>
          </div>
        </Link>
      )}

      {/* Article grid */}
      {posts.length === 0 ? (
        <div className="py-20 text-center font-mono text-xs uppercase tracking-[.08em] text-ink-3">
          {t("noPostsAvailable")}
        </div>
      ) : remainingPosts.length === 0 ? (
        <div className="py-14 text-center font-mono text-xs uppercase tracking-[.08em] text-ink-3">
          {t("moreArticlesSoon")}
        </div>
      ) : (
        <>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {visiblePosts.map(renderCard)}
          </div>

          {hiddenPosts.length > 0 && (
            <details className="group/loadmore mt-6">
              <summary className="flex cursor-pointer list-none justify-center py-6 group-open/loadmore:hidden [&::-webkit-details-marker]:hidden">
                <span className="inline-flex items-center justify-center rounded-[13px] border border-[#E2E5EA] bg-white px-8 py-3.5 text-[14.5px] font-semibold text-ink transition-colors hover:border-ink">
                  {t("newsLoadMore")}
                </span>
              </summary>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {hiddenPosts.map(renderCard)}
              </div>
            </details>
          )}
        </>
      )}
    </section>
  );
}
