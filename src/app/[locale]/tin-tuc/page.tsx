import Link from "next/link";
import { getTranslations, setRequestLocale } from "next-intl/server";
import NewsCardLink from "@/components/posts/NewsCardLink";
import PageHeading from "@/components/shop/PageHeading";
import ShopImage from "@/components/shop/ShopImage";
import { eventPath, shopDate, shopDateTime, yen } from "@/lib/format";
import { pageMetadata } from "@/lib/page-metadata";
import { getEvents, getNews } from "@/lib/simcard";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata(props: Props) {
  const { locale } = await props.params;
  const t = await getTranslations({ locale, namespace: "Pages" });
  return pageMetadata({
    locale,
    path: "/tin-tuc",
    title: t("news"),
    description: t("newsSub"),
  });
}

export default async function NewsPage(props: Props) {
  const { locale } = await props.params;
  setRequestLocale(locale);
  const [t, tShop, tHome, news, events] = await Promise.all([
    getTranslations({ locale, namespace: "Pages" }),
    getTranslations({ locale, namespace: "Shop" }),
    getTranslations({ locale, namespace: "Home" }),
    getNews(locale),
    getEvents(locale),
  ]);

  const [featured, ...others] = news;

  return (
    <div>
      <PageHeading
        eyebrow={t("newsEyebrow")}
        title={tHome("newsTitle")}
        description={t("newsSub")}
      />

      {events.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-5 font-mono text-xs uppercase tracking-[.16em] text-[#9AA3B2]">
            {tShop("events")}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {events.map((event) => (
              <Link
                key={event.id}
                href={eventPath(locale, event.id)}
                prefetch={false}
                className="flex flex-col gap-2 rounded-[22px] border border-[#E7EBF4] bg-white p-5 transition-all duration-200 hover:-translate-y-[3px] hover:border-accent/40 hover:shadow-[0_18px_36px_-22px_rgba(16,24,40,.3)]"
              >
                {event.coverUrl && (
                  <div className="relative mb-2 aspect-[2/1] overflow-hidden rounded-[14px]">
                    <ShopImage
                      src={event.coverUrl}
                      alt=""
                      sizes="(max-width: 640px) 100vw, 560px"
                      className="object-cover"
                    />
                  </div>
                )}
                <h3 className="text-lg font-semibold leading-snug text-ink">
                  {event.title}
                </h3>
                {event.subtitle && (
                  <p className="text-sm text-ink-2">{event.subtitle}</p>
                )}
                <p className="text-sm text-ink-2">
                  {[
                    shopDateTime(event.startsAt, locale),
                    event.locationName,
                    event.feeJpy === 0 ? tShop("free") : yen(event.feeJpy),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                <p className="mt-1 text-sm font-semibold text-accent">
                  {t("newsReadMore")}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {featured ? (
        <>
          <Link
            href={`/${locale}/tin-tuc/${featured.slug}`}
            prefetch={false}
            className="group mt-8 grid items-center gap-6 rounded-[24px] border border-[#E7EBF4] bg-white p-5 transition-all duration-200 hover:border-accent/30 hover:shadow-[0_22px_44px_-26px_rgba(16,24,40,.3)] md:p-6 lg:grid-cols-[1.25fr_1fr] lg:gap-10"
          >
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[18px] bg-[repeating-linear-gradient(135deg,#F1F4F8_0_13px,#F7F9FC_13px_26px)]">
              {featured.coverUrl && (
                <ShopImage
                  src={featured.coverUrl}
                  alt=""
                  sizes="(max-width: 1024px) 100vw, 600px"
                  className="object-cover"
                  priority
                />
              )}
            </div>
            <div className="min-w-0">
              <span className="inline-block rounded-[7px] bg-accent/[.08] px-2.5 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-[.06em] text-accent">
                {t("newsFeatured")}
              </span>
              <div className="mt-3.5 font-mono text-[11px] uppercase tracking-[.06em] text-[#9AA3B2]">
                {[featured.categoryName, shopDate(featured.publishedAt, locale)]
                  .filter(Boolean)
                  .join(" · ")}
              </div>
              <h2 className="mt-2.5 text-[22px] font-semibold leading-[1.22] tracking-[-.02em] text-ink md:text-[28px]">
                {featured.title}
              </h2>
              {featured.summary && (
                <p className="mt-3 line-clamp-3 text-[15px] leading-[1.6] text-[#697186]">
                  {featured.summary}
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
          <div className="mt-10 grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((article) => (
              <NewsCardLink key={article.id} article={article} />
            ))}
          </div>
        </>
      ) : (
        <p className="py-20 text-center font-mono text-xs uppercase tracking-[.08em] text-ink-3">
          {t("noPostsAvailable")}
        </p>
      )}
    </div>
  );
}
