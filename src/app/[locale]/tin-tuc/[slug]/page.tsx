import { prisma } from "@/lib/prisma";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Prisma } from "@prisma/client";
import ShareButtons from "@/components/posts/ShareButtons";
import PostProductCard from "@/components/posts/PostProductCard";
import CommentSection from "@/components/posts/CommentSection";

export const revalidate = 300;

// Empty list + dynamicParams (default true) = on-demand ISR: each post is
// generated on first request, then served from cache for `revalidate` seconds.
export function generateStaticParams() {
  return [];
}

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
  setRequestLocale(locale);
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
    <article>
      <div className="mx-auto w-full max-w-[820px]">
        {/* Back link */}
        <Link
          href={`/${locale}/tin-tuc`}
          className="inline-flex items-center gap-1.5 font-mono text-[11.5px] uppercase tracking-[.08em] text-[#A6AEBB] transition-colors hover:text-accent"
        >
          &larr; {t("news")}
        </Link>

        {/* Article header */}
        <header className="mt-7">
          {post.category && (
            <span className="inline-block rounded-[7px] bg-accent/[.08] px-2.5 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-[.06em] text-accent">
              {post.category}
            </span>
          )}
          <h1 className="mt-4 text-[30px] font-semibold leading-[1.18] tracking-[-.03em] text-ink md:text-[38px]">
            {title}
          </h1>
          {excerpt && (
            <p className="mt-4 text-[17px] leading-[1.6] text-ink-2">{excerpt}</p>
          )}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-y border-line-soft py-4">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] uppercase tracking-[.06em] text-[#9AA3B2]">
              {post.author?.name && (
                <>
                  <span className="font-semibold text-ink-2">{post.author.name}</span>
                  <span>&middot;</span>
                </>
              )}
              {post.publishedAt && (
                <>
                  <span>{formatDate(post.publishedAt)}</span>
                  <span>&middot;</span>
                </>
              )}
              <span>
                {readTime} {t("minRead")}
              </span>
              {post._count.comments > 0 && (
                <>
                  <span>&middot;</span>
                  <span>
                    {post._count.comments} {t("commentsCount")}
                  </span>
                </>
              )}
            </div>
            <ShareButtons
              url={`/${locale}/tin-tuc/${translation?.slug || post.slug}`}
              title={title}
            />
          </div>
        </header>

        {/* Featured image */}
        {featuredImg && (
          <div className="relative mt-8 aspect-[16/9] w-full overflow-hidden rounded-[20px] bg-[repeating-linear-gradient(135deg,#F1F4F8_0_13px,#F7F9FC_13px_26px)] md:aspect-[21/9] md:rounded-[24px]">
            <Image
              src={featuredImg}
              alt={title}
              fill
              sizes="(max-width: 880px) 100vw, 820px"
              className="object-cover"
              priority
            />
          </div>
        )}

        {/* Article content */}
        <div className="py-8">
          {content ? (
            <div
              className="prose max-w-none text-[#3F4754]
                prose-headings:font-semibold prose-headings:tracking-[-.02em] prose-headings:text-ink
                prose-h1:text-[28px] prose-h2:text-2xl prose-h3:text-[19px]
                prose-p:text-base prose-p:leading-[1.7]
                prose-a:text-accent prose-a:underline prose-a:decoration-accent/40 hover:prose-a:decoration-accent
                prose-img:rounded-[18px]
                prose-blockquote:border-l-accent prose-blockquote:text-ink-2
                prose-strong:text-ink
                prose-li:leading-[1.7]
                prose-table:text-sm
                [&_iframe]:aspect-video [&_iframe]:w-full [&_iframe]:rounded-[18px]"
              dangerouslySetInnerHTML={{ __html: content }}
            />
          ) : (
            <p className="text-base leading-[1.7] text-ink-2">{t("newsDetailDesc")}</p>
          )}
        </div>

        {/* Embedded products */}
        {post.postProducts.length > 0 && (
          <div className="border-t border-line-soft pt-8">
            <h3 className="mb-5 font-mono text-[11px] font-semibold uppercase tracking-[.12em] text-ink-3">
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
        )}

        {/* Tags */}
        {post.tags && post.tags.length > 0 && (
          <div className="pt-6">
            <div className="flex flex-wrap gap-2">
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-badge bg-[#F2F4F7] px-3 py-1 font-mono text-[11px] text-ink-2"
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Comments */}
        <div className="mt-8 border-t border-line-soft pt-8">
          <CommentSection postSlug={post.slug} locale={locale} />
        </div>
      </div>

      {/* Related posts */}
      {relatedPosts.length > 0 && (
        <div className="mt-14 border-t border-line-soft pt-10">
          <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[.12em] text-ink-3">
            {t("relatedArticles")}
          </h3>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {relatedPosts.map((rp) => {
              const rTranslation = rp.translations[0];
              const rSlug = rTranslation?.slug || rp.slug;
              const rMeta = [rp.category, formatDate(rp.publishedAt)]
                .filter(Boolean)
                .join(" · ");
              return (
                <Link
                  key={rp.id}
                  href={`/${locale}/tin-tuc/${rSlug}`}
                  className="group flex flex-col"
                >
                  <div className="relative aspect-[16/10] overflow-hidden rounded-[18px] bg-[repeating-linear-gradient(135deg,#F1F4F8_0_12px,#F7F9FC_12px_24px)] transition-all duration-200 group-hover:-translate-y-[3px] group-hover:shadow-[0_18px_36px_-22px_rgba(16,24,40,.3)]">
                    {rTranslation?.featuredImg && (
                      <Image
                        src={rTranslation.featuredImg}
                        alt={rTranslation?.title || rp.slug}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 360px"
                        className="object-cover"
                      />
                    )}
                  </div>
                  {rMeta && (
                    <div className="mt-[15px] font-mono text-[10.5px] uppercase tracking-[.06em] text-accent">
                      {rMeta}
                    </div>
                  )}
                  <h4 className="mt-[9px] text-lg font-semibold leading-[1.32] tracking-[-.01em] text-ink line-clamp-2">
                    {rTranslation?.title || rp.slug}
                  </h4>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </article>
  );
}
