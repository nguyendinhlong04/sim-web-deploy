import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import NewsCardLink from "@/components/posts/NewsCardLink";
import ShareButtons from "@/components/posts/ShareButtons";
import ShopImage from "@/components/shop/ShopImage";
import OpenInApp from "@/components/shop/OpenInApp";
import { appPath } from "@/lib/app-links";
import { shopDate } from "@/lib/format";
import { pageMetadata } from "@/lib/page-metadata";
import { shareImage } from "@/lib/seo";
import { getArticle, getNews, type NewsArticle } from "@/lib/simcard";

type Props = { params: Promise<{ locale: string; slug: string }> };

const loadArticle = cache(getArticle);

// Built and cached on first visit (see the layout).
export function generateStaticParams() {
  return [];
}

export async function generateMetadata(props: Props) {
  const { locale, slug } = await props.params;
  const article = await loadArticle(locale, slug);
  if (!article) return {};
  return pageMetadata({
    locale,
    path: `/tin-tuc/${slug}`,
    title: article.title,
    description: article.summary ?? undefined,
    image: shareImage("news", locale, slug, [
      article.title,
      article.categoryName,
      article.coverUrl,
    ]),
    appPath: appPath.news(slug),
  });
}

export default async function ArticlePage(props: Props) {
  const { locale, slug } = await props.params;
  setRequestLocale(locale);
  const [t, article, news] = await Promise.all([
    getTranslations({ locale, namespace: "Pages" }),
    loadArticle(locale, slug),
    getNews(locale),
  ]);
  if (!article) notFound();

  const related = news.filter((n) => n.slug !== slug).slice(0, 3);

  return (
    <article>
      <div className="mx-auto w-full max-w-[820px]">
        <Link
          href={`/${locale}/tin-tuc`}
          className="inline-flex items-center gap-1.5 font-mono text-[11.5px] uppercase tracking-[.08em] text-[#A6AEBB] transition-colors hover:text-accent"
        >
          ← {t("news")}
        </Link>
        <header className="mt-7">
          {article.categoryName && (
            <span className="inline-block rounded-[7px] bg-accent/[.08] px-2.5 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-[.06em] text-accent">
              {article.categoryName}
            </span>
          )}
          <h1 className="mt-4 text-[30px] font-semibold leading-[1.18] tracking-[-.03em] text-ink md:text-[38px]">
            {article.title}
          </h1>
          {article.summary && (
            <p className="mt-4 text-[17px] leading-[1.6] text-ink-2">
              {article.summary}
            </p>
          )}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-y border-line-soft py-4">
            <span className="font-mono text-[11px] uppercase tracking-[.06em] text-[#9AA3B2]">
              {shopDate(article.publishedAt, locale)}
            </span>
            <ShareButtons
              url={`/${locale}/tin-tuc/${slug}`}
              title={article.title}
            />
          </div>
        </header>
        {article.coverUrl && (
          <div className="relative mt-8 aspect-[16/9] w-full overflow-clip rounded-[20px] bg-[repeating-linear-gradient(135deg,#F1F4F8_0_13px,#F7F9FC_13px_26px)] md:rounded-[24px]">
            <ShopImage
              src={article.coverUrl}
              alt=""
              sizes="(max-width: 880px) 100vw, 820px"
              className="drift object-cover"
              priority
            />
          </div>
        )}
        <div className="flex flex-col gap-5 py-8 text-base leading-[1.7] text-[#3F4754]">
          {article.body.map((block, i) => (
            <Block key={i} block={block} />
          ))}
        </div>
        <OpenInApp path={appPath.news(slug)} className="mb-4" />
      </div>

      {related.length > 0 && (
        <div className="mt-14 border-t border-line-soft pt-10">
          <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[.12em] text-ink-3">
            {t("relatedArticles")}
          </h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((n) => (
              <NewsCardLink key={n.id} article={n} />
            ))}
          </div>
        </div>
      )}
    </article>
  );
}

function Block({ block }: { block: NewsArticle["body"][number] }) {
  if (block.type === "h2") {
    return (
      <h2 className="mt-4 text-2xl font-semibold leading-snug tracking-[-.02em] text-ink">
        {block.text}
      </h2>
    );
  }
  if (block.type === "quote") {
    return (
      <blockquote className="rounded-input bg-accent/5 px-5 py-4 text-ink-2">
        {block.text}
      </blockquote>
    );
  }
  if (block.type === "img" && block.url) {
    return (
      <figure>
        {/* Size is unknown until loaded, which next/image cannot lay out. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={block.url}
          alt={block.caption ?? ""}
          loading="lazy"
          className="w-full rounded-[18px]"
        />
        {block.caption && (
          <figcaption className="mt-2 text-sm text-ink-2">
            {block.caption}
          </figcaption>
        )}
      </figure>
    );
  }
  return <p className="whitespace-pre-line">{block.text}</p>;
}
