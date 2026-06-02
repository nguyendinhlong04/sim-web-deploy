import { prisma } from "@/lib/prisma";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import Image from "next/image";
import { Prisma } from "@prisma/client";

export const revalidate = 300;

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
  const t = await getTranslations({ locale, namespace: "Pages" });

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

  const estimateReadTime = (p: (typeof posts)[number]) => {
    const content = getTranslation(p)?.content ?? "";
    const words = content.replace(/<[^>]*>/g, "").split(/\s+/).length;
    return Math.max(1, Math.ceil(words / 200));
  };

  const categories = [...new Set(posts.map((p) => p.category).filter(Boolean))] as string[];
  const heroPost = posts[0];
  const remainingPosts = posts.slice(1);

  return (
    <section className="-mx-6 -mt-6 lg:-mx-0 lg:-mt-0">
      {/* Hero */}
      {heroPost && (
        <Link
          href={`/${locale}/tin-tuc/${getSlug(heroPost)}`}
          className="group relative block w-full overflow-hidden bg-black"
        >
          <div className="relative aspect-[16/9] md:aspect-[21/9]">
            {getFeaturedImg(heroPost) ? (
              <Image
                src={getFeaturedImg(heroPost)!}
                alt={getTitle(heroPost)}
                fill
                sizes="100vw"
                className="object-cover opacity-80 transition-transform duration-700 group-hover:scale-105"
                priority
              />
            ) : (
              <div className="flex h-full items-center justify-center bg-gradient-to-br from-gray-900 to-gray-700">
                <span className="text-6xl text-white/10">N</span>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-6 md:p-12 lg:p-16">
              {heroPost.category && (
                <span className="mb-3 inline-block rounded-sm bg-white/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.15em] text-gray-900">
                  {heroPost.category}
                </span>
              )}
              <h2 className="max-w-3xl text-2xl font-bold leading-tight text-white md:text-4xl lg:text-5xl">
                {getTitle(heroPost)}
              </h2>
              {getExcerpt(heroPost) && (
                <p className="mt-3 max-w-2xl text-sm text-white/70 md:text-base line-clamp-2">
                  {getExcerpt(heroPost)}
                </p>
              )}
              <div className="mt-4 flex items-center gap-3 text-xs text-white/50">
                {heroPost.publishedAt && <span>{formatDate(heroPost.publishedAt)}</span>}
                <span>&middot;</span>
                <span>{estimateReadTime(heroPost)} {t("minRead")}</span>
                {heroPost.author?.name && (
                  <>
                    <span>&middot;</span>
                    <span>{heroPost.author.name}</span>
                  </>
                )}
              </div>
            </div>
          </div>
        </Link>
      )}

      {/* Category filter */}
      {categories.length > 0 && (
        <div className="border-b border-gray-100 px-6 lg:px-0">
          <div className="mx-auto flex max-w-6xl items-center gap-1 overflow-x-auto py-4 scrollbar-hide">
            <span className="shrink-0 rounded-full bg-gray-900 px-4 py-1.5 text-xs font-medium text-white">
              {t("simFilterAll")}
            </span>
            {categories.map((cat) => (
              <span
                key={cat}
                className="shrink-0 cursor-pointer rounded-full border border-gray-200 px-4 py-1.5 text-xs font-medium text-gray-600 transition hover:border-gray-900 hover:text-gray-900"
              >
                {cat.charAt(0).toUpperCase() + cat.slice(1)}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Editorial grid */}
      <div className="mx-auto max-w-6xl px-6 py-10 lg:px-0">
        {posts.length === 0 ? (
          <div className="py-20 text-center text-sm text-gray-400">
            {t("noPostsAvailable")}
          </div>
        ) : remainingPosts.length === 0 && heroPost ? (
          <div className="py-10 text-center text-sm text-gray-400">
            {t("moreArticlesSoon")}
          </div>
        ) : (
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {remainingPosts.map((post, idx) => {
              const isLarge = idx % 5 === 0;
              return (
                <Link
                  key={post.id}
                  href={`/${locale}/tin-tuc/${getSlug(post)}`}
                  className={`group ${isLarge ? "sm:col-span-2 lg:col-span-2" : ""}`}
                >
                  <article>
                    <div className={`relative overflow-hidden bg-gray-100 ${isLarge ? "aspect-[2/1]" : "aspect-[4/3]"} rounded-sm`}>
                      {getFeaturedImg(post) ? (
                        <Image
                          src={getFeaturedImg(post)!}
                          alt={getTitle(post)}
                          fill
                          sizes={isLarge ? "(max-width: 640px) 100vw, 66vw" : "(max-width: 640px) 100vw, 33vw"}
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-gray-300">
                          <span className="text-4xl">N</span>
                        </div>
                      )}
                    </div>

                    <div className="mt-4">
                      <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.1em] text-gray-400">
                        {post.category && (
                          <span className="font-semibold text-gray-900">{post.category}</span>
                        )}
                        {post.publishedAt && (
                          <>
                            {post.category && <span>&middot;</span>}
                            <span>{formatDate(post.publishedAt)}</span>
                          </>
                        )}
                        <span>&middot;</span>
                        <span>{estimateReadTime(post)} {t("minRead")}</span>
                      </div>

                      <h3 className={`mt-2 font-bold leading-snug text-gray-900 transition-colors group-hover:text-gray-600 ${isLarge ? "text-xl lg:text-2xl" : "text-base lg:text-lg"}`}>
                        {getTitle(post)}
                      </h3>

                      {getExcerpt(post) && (
                        <p className={`mt-2 text-gray-500 line-clamp-2 ${isLarge ? "text-sm" : "text-xs"}`}>
                          {getExcerpt(post)}
                        </p>
                      )}

                      {post.author?.name && (
                        <p className="mt-3 text-[11px] font-medium uppercase tracking-wider text-gray-400">
                          {post.author.name}
                        </p>
                      )}
                    </div>
                  </article>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
