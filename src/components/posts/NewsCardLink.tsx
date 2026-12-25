import Link from "next/link";
import { useLocale } from "next-intl";
import ShopImage from "@/components/shop/ShopImage";
import { shopDate } from "@/lib/format";
import type { NewsCard } from "@/lib/simcard";

export default function NewsCardLink({ article }: { article: NewsCard }) {
  const locale = useLocale();
  return (
    <Link
      href={`/${locale}/tin-tuc/${article.slug}`}
      prefetch={false}
      className="group flex flex-col"
    >
      <div className="relative aspect-[16/10] overflow-hidden rounded-[18px] bg-line-soft">
        {article.coverUrl && (
          <ShopImage
            src={article.coverUrl}
            alt=""
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 380px"
            className="object-cover"
          />
        )}
      </div>
      <p className="mt-3.5 text-[13px] text-ink-2">
        {[article.categoryName, shopDate(article.publishedAt, locale)]
          .filter(Boolean)
          .join(" · ")}
      </p>
      <h3 className="mt-1.5 text-lg font-semibold leading-snug tracking-[-.01em] text-ink group-hover:text-accent">
        {article.title}
      </h3>
      {article.summary && (
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink-2">
          {article.summary}
        </p>
      )}
    </Link>
  );
}
