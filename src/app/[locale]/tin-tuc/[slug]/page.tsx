import { prisma } from "@/lib/prisma";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Prisma } from "@prisma/client";
import ShareButtons from "@/components/posts/ShareButtons";
import PostProductCard from "@/components/posts/PostProductCard";
import CommentSection from "@/components/posts/CommentSection";

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: { locale: string; slug: string };
}) {
  const { locale, slug } = params;
  const post = await findPost(slug, locale);

  if (!post) return {};

  const translation = post.translations[0];
  return {
    title: translation?.metaTitle || translation?.title || slug,
    description: translation?.metaDesc || translation?.excerpt || "",
    openGraph: {
      title: translation?.metaTitle || translation?.title || slug,
      description: translation?.metaDesc || translation?.excerpt || "",
      images: translation?.featuredImg ? [{ url: translation.featuredImg }] : [],
    },
  };
}

async function findPost(slug: string, locale: string) {
  // Try per-locale slug first
  let post = await prisma.post.findFirst({
    where: {
      status: "PUBLISHED",
      translations: { some: { slug, locale } },
    },
    include: {
      translations: { where: { locale } },
      author: { select: { name: true } },
      postProducts: {
        include: {
          product: {
            include: {
              media: { take: 1, orderBy: { sortOrder: "asc" } },
              translations: { where: { locale } },
              category: { select: { slug: true } },
            },
          },
        },
        orderBy: { sortOrder: "asc" },
      },
      _count: { select: { comments: { where: { status: "APPROVED" } } } },
    },
  });

  if (!post) {
    post = await prisma.post.findFirst({
      where: { slug, status: "PUBLISHED" },
      include: {
        translations: { where: { locale } },
        author: { select: { name: true } },
        postProducts: {
          include: {
            product: {
              include: {
                media: { take: 1, orderBy: { sortOrder: "asc" } },
                translations: { where: { locale } },
                category: { select: { slug: true } },
              },
            },
          },
          orderBy: { sortOrder: "asc" },
        },
        _count: { select: { comments: { where: { status: "APPROVED" } } } },
      },
    });
  }

  return post;
}

export default async function NewsDetailPage({
  params,
}: {
  params: { locale: string; slug: string };
}) {
  const { locale, slug } = params;
  const t = await getTranslations({ locale, namespace: "Pages" });

  const post = await findPost(slug, locale);

  if (!post) notFound();

  // Locale guard
  if (post.allowedLocales.length > 0 && !post.allowedLocales.includes(locale)) {
    notFound();
  }

  const translation = post.translations[0];
  const title = translation?.title ?? post.slug;
  const content = translation?.content ?? "";
  const featuredImg = translation?.featuredImg;
  const excerpt = translation?.excerpt;

  const formatDate = (date: Date | null) => {
    if (!date) return "";
    return date.toLocaleDateString(locale, {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  const wordCount = content.replace(/<[^>]*>/g, "").split(/\s+/).length;
  const readTime = Math.max(1, Math.ceil(wordCount / 200));

  // Related posts
  const relatedWhere: Prisma.PostWhereInput = {
    status: "PUBLISHED",
    id: { not: post.id },
    OR: [
      { allowedLocales: { isEmpty: true } },
      { allowedLocales: { has: locale } },
    ],
    ...(post.category ? { category: post.category } : {}),
  };

  const relatedPosts = await prisma.post.findMany({
    where: relatedWhere,
    include: {
      translations: { where: { locale } },
      author: { select: { name: true } },
    },
    orderBy: { publishedAt: "desc" },
    take: 3,
  });

  return (
    <article className="-mx-6 -mt-6 lg:-mx-0 lg:-mt-0">
      {/* Hero image */}
      {featuredImg && (
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-black md:aspect-[21/9]">
          <Image
            src={featuredImg}
            alt={title}
            fill
            sizes="100vw"
            className="object-cover"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
        </div>
      )}

      {/* Article header */}
      <div className="mx-auto max-w-2xl px-6 pt-8 lg:px-0 lg:pt-12">
        <Link
          href={`/${locale}/tin-tuc`}
          className="inline-flex items-center gap-1 text-xs font-medium uppercase tracking-[0.15em] text-gray-400 transition hover:text-gray-900"
        >
          &larr; {t("news")}
        </Link>

        <header className="mt-6 space-y-4">
          {post.category && (
            <span className="inline-block rounded-sm bg-gray-900 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.15em] text-white">
              {post.category}
            </span>
          )}
          <h1 className="text-3xl font-bold leading-tight text-gray-900 md:text-4xl lg:text-[2.75rem] lg:leading-[1.15]">
            {title}
          </h1>
          {excerpt && (
            <p className="text-lg text-gray-500 leading-relaxed">{excerpt}</p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-b border-gray-100 py-4">
            <div className="flex items-center gap-3 text-xs text-gray-400">
              {post.author?.name && (
                <span className="font-semibold uppercase tracking-wider text-gray-900">
                  {post.author.name}
                </span>
              )}
              {post.publishedAt && <span>{formatDate(post.publishedAt)}</span>}
              <span>&middot;</span>
              <span>{readTime} {t("minRead")}</span>
              {post._count.comments > 0 && (
                <>
                  <span>&middot;</span>
                  <span>{post._count.comments} {t("commentsCount")}</span>
                </>
              )}
            </div>
            <ShareButtons
              url={`/${locale}/tin-tuc/${translation?.slug || post.slug}`}
              title={title}
            />
          </div>
        </header>
      </div>

      {/* Article content */}
      <div className="mx-auto max-w-2xl px-6 py-8 lg:px-0">
        {content ? (
          <div
            className="prose prose-lg max-w-none text-gray-700
              prose-headings:font-bold prose-headings:text-gray-900
              prose-h1:text-3xl prose-h2:text-2xl prose-h3:text-xl
              prose-p:leading-[1.8] prose-p:text-[1.05rem]
              prose-a:text-blue-600 prose-a:underline
              prose-img:rounded-lg prose-img:shadow-sm
              prose-blockquote:border-l-gray-900 prose-blockquote:text-gray-600
              prose-strong:text-gray-900
              prose-table:text-sm
              [&_iframe]:aspect-video [&_iframe]:w-full [&_iframe]:rounded-lg"
            dangerouslySetInnerHTML={{ __html: content }}
          />
        ) : (
          <p className="text-base text-gray-600">{t("newsDetailDesc")}</p>
        )}
      </div>

      {/* Embedded products */}
      {post.postProducts.length > 0 && (
        <div className="mx-auto max-w-4xl px-6 py-8 lg:px-0">
          <div className="border-t border-gray-100 pt-8">
            <h3 className="text-xs font-bold uppercase tracking-[0.15em] text-gray-400 mb-5">
              {t("featuredProducts")}
            </h3>
            <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
              {post.postProducts.map((pp) => {
                const pTranslation = pp.product.translations[0];
                return (
                  <PostProductCard
                    key={pp.id}
                    name={pTranslation?.name || pp.product.name}
                    slug={pp.product.slug}
                    imageUrl={pp.product.media[0]?.url}
                    originalPrice={pp.product.originalPrice}
                    salePrice={pp.product.salePrice}
                    locale={locale}
                    categorySlug={(pp.product as unknown as { category: { slug: string } }).category?.slug}
                  />
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Tags */}
      {post.tags && post.tags.length > 0 && (
        <div className="mx-auto max-w-2xl px-6 pb-6 lg:px-0">
          <div className="flex flex-wrap gap-2">
            {post.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-gray-200 px-3 py-1 text-xs text-gray-500"
              >
                #{tag}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Comments */}
      <div className="mx-auto max-w-2xl px-6 py-8 lg:px-0">
        <div className="border-t border-gray-100 pt-8">
          <CommentSection postSlug={post.slug} locale={locale} />
        </div>
      </div>

      {/* Related posts */}
      {relatedPosts.length > 0 && (
        <div className="border-t border-gray-100 bg-gray-50/50">
          <div className="mx-auto max-w-6xl px-6 py-12 lg:px-0">
            <h3 className="mb-8 text-xs font-bold uppercase tracking-[0.15em] text-gray-400">
              {t("relatedArticles")}
            </h3>
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {relatedPosts.map((rp) => {
                const rTranslation = rp.translations[0];
                const rSlug = rTranslation?.slug || rp.slug;
                return (
                  <Link key={rp.id} href={`/${locale}/tin-tuc/${rSlug}`} className="group">
                    <div className="relative aspect-[4/3] overflow-hidden rounded-sm bg-gray-100">
                      {rTranslation?.featuredImg ? (
                        <Image
                          src={rTranslation.featuredImg}
                          alt={rTranslation?.title || rp.slug}
                          fill
                          sizes="(max-width: 640px) 100vw, 33vw"
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-gray-300">
                          <span className="text-3xl">N</span>
                        </div>
                      )}
                    </div>
                    <div className="mt-3">
                      {rp.category && (
                        <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-gray-400">
                          {rp.category}
                        </span>
                      )}
                      <h4 className="mt-1 font-bold text-gray-900 transition-colors group-hover:text-gray-600 line-clamp-2">
                        {rTranslation?.title || rp.slug}
                      </h4>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
