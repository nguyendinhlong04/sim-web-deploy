import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import ShareButtons from "@/components/posts/ShareButtons";
import ShopImage from "@/components/shop/ShopImage";
import { shopDate } from "@/lib/format";
import { localizedAlternates } from "@/lib/seo";
import { getArticle, type NewsArticle } from "@/lib/simcard";

type Props = { params: { locale: string; slug: string } };

const loadArticle = cache(getArticle);

// Built and cached on first visit (see the layout).
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params: { locale, slug } }: Props) {
  const article = await loadArticle(locale, slug);
  if (!article) return {};
  return {
    title: article.title,
    description: article.summary,
    alternates: localizedAlternates(locale, `/tin-tuc/${slug}`),
    openGraph: {
      title: article.title,
      description: article.summary ?? undefined,
      images: article.coverUrl ? [{ url: article.coverUrl }] : [],
    },
  };
}

export default async function ArticlePage({ params: { locale, slug } }: Props) {
  setRequestLocale(locale);
  const [t, article] = await Promise.all([
    getTranslations({ locale, namespace: "Pages" }),
    loadArticle(locale, slug),
  ]);
  if (!article) notFound();

  return (
    <article className="mx-auto max-w-[720px]">
      <Link
        href={`/${locale}/tin-tuc`}
        className="text-sm font-semibold text-accent hover:text-accent-dark"
      >
        {t("news")}
      </Link>
      <h1 className="mt-4 text-balance text-[30px] font-semibold leading-[1.15] tracking-[-.03em] text-ink sm:text-[40px]">
        {article.title}
      </h1>
      <p className="mt-4 text-sm text-ink-2">
        {[article.categoryName, shopDate(article.publishedAt, locale)]
          .filter(Boolean)
          .join(" · ")}
      </p>
      {article.coverUrl && (
        <div className="relative mt-7 aspect-[16/9] overflow-hidden rounded-card bg-line-soft">
          <ShopImage
            src={article.coverUrl}
            alt=""
            sizes="(max-width: 720px) 100vw, 720px"
            className="object-cover"
            priority
          />
        </div>
      )}
      <div className="mt-8 flex flex-col gap-5 text-[17px] leading-[1.75] text-ink">
        {article.body.map((block, i) => (
          <Block key={i} block={block} />
        ))}
      </div>
      <div className="mt-10 border-t border-line-soft pt-6">
        <ShareButtons
          url={`/${locale}/tin-tuc/${slug}`}
          title={article.title}
        />
      </div>
    </article>
  );
}

function Block({ block }: { block: NewsArticle["body"][number] }) {
  if (block.type === "h2") {
    return (
      <h2 className="mt-4 text-[23px] font-semibold leading-snug tracking-[-.02em]">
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
          className="w-full rounded-[14px]"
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
