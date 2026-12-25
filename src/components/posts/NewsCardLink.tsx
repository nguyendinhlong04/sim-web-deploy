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
      <div className="relative aspect-[16/10] overflow-hidden rounded-[18px] bg-[repeating-linear-gradient(135deg,#F1F4F8_0_12px,#F7F9FC_12px_24px)] transition-all duration-200 group-hover:-translate-y-[3px] group-hover:shadow-[0_18px_36px_-22px_rgba(16,24,40,.3)]">
        {article.coverUrl && (
          <ShopImage
            src={article.coverUrl}
            alt=""
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 380px"
            className="object-cover"
          />
        )}
      </div>
      <p className="mt-[15px] font-mono text-[10.5px] uppercase tracking-[.06em] text-accent">
        {[article.categoryName, shopDate(article.publishedAt, locale)]
          .filter(Boolean)
          .join(" · ")}
      </p>
      <h3 className="mt-[9px] text-lg font-semibold leading-[1.32] tracking-[-.01em] text-ink">
        {article.title}
      </h3>
      {article.summary && (
        <p className="mt-2 line-clamp-2 text-[13.5px] leading-[1.55] text-[#697186]">
          {article.summary}
        </p>
      )}
    </Link>
  );
}
