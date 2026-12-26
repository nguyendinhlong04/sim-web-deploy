import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import ShopImage from "@/components/shop/ShopImage";
import { shopDate } from "@/lib/format";
import type { NewsCard } from "@/lib/simcard";

/** One lead story and a short list, as on the app's home screen. */
export default function HomeNews({ news }: { news: NewsCard[] }) {
  const t = useTranslations("Home");
  const locale = useLocale();
  const [lead, ...rest] = news;
  const meta = (article: NewsCard) =>
    [article.categoryName, shopDate(article.publishedAt, locale)]
      .filter(Boolean)
      .join(" · ");

  return (
    <div
      className={`overflow-hidden rounded-[16px] border border-[#E7EBF4] bg-white ${rest.length > 0 ? "lg:grid lg:grid-cols-2" : ""}`}
    >
      <Link
        href={`/${locale}/tin-tuc/${lead.slug}`}
        prefetch={false}
        className="group block"
      >
        <span className="relative block aspect-[2/1] overflow-hidden bg-[linear-gradient(120deg,#1E63D0,#14337F)]">
          {lead.coverUrl && (
            <ShopImage
              src={lead.coverUrl}
              alt=""
              sizes="(max-width: 1024px) 100vw, 570px"
              className="object-cover"
            />
          )}
          <span className="absolute left-3 top-3 bg-[#F3C969] px-2.5 py-1 text-[10.5px] font-bold tracking-[.06em] text-[#0E2450]">
            {t("newsLead")}
          </span>
        </span>
        <span className="block p-4 lg:p-6">
          <span className="block text-xs font-semibold text-accent">
            {meta(lead)}
          </span>
          <span className="mt-2 block text-[17px] font-bold leading-[1.35] text-ink group-hover:text-accent lg:text-xl">
            {lead.title}
          </span>
          {lead.summary && (
            <span className="mt-1.5 line-clamp-2 text-[13.5px] leading-[1.55] text-ink-2">
              {lead.summary}
            </span>
          )}
        </span>
      </Link>
      {rest.length > 0 && (
        <div className="flex flex-col px-4 lg:border-l lg:border-line-soft lg:px-6">
          {rest.map((article) => (
            <Link
              key={article.id}
              href={`/${locale}/tin-tuc/${article.slug}`}
              prefetch={false}
              className="group flex flex-1 items-center gap-4 border-t border-line-soft py-3.5 lg:first:border-t-0"
            >
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-[14.5px] font-semibold leading-[1.4] text-ink group-hover:text-accent lg:text-base">
                  {article.title}
                </span>
                <span className="mt-1 block text-xs text-ink-2">
                  {meta(article)}
                </span>
              </span>
              <span className="relative h-16 w-[88px] shrink-0 overflow-hidden rounded-[8px] bg-[#EEF3FB] lg:h-[88px] lg:w-[132px]">
                {article.coverUrl && (
                  <ShopImage
                    src={article.coverUrl}
                    alt=""
                    sizes="132px"
                    className="object-cover"
                  />
                )}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
