import { getTranslations, setRequestLocale } from "next-intl/server";
import NewsCardLink from "@/components/posts/NewsCardLink";
import PageHeading from "@/components/shop/PageHeading";
import ShopImage from "@/components/shop/ShopImage";
import { shopDateTime, yen } from "@/lib/format";
import { localizedAlternates } from "@/lib/seo";
import { GET_APP_URL, getEvents, getNews } from "@/lib/simcard";

type Props = { params: { locale: string } };

export async function generateMetadata({ params: { locale } }: Props) {
  const t = await getTranslations({ locale, namespace: "Pages" });
  return {
    title: t("news"),
    description: t("newsSub"),
    alternates: localizedAlternates(locale, "/tin-tuc"),
  };
}

export default async function NewsPage({ params: { locale } }: Props) {
  setRequestLocale(locale);
  const [t, tShop, tHome, news, events] = await Promise.all([
    getTranslations({ locale, namespace: "Pages" }),
    getTranslations({ locale, namespace: "Shop" }),
    getTranslations({ locale, namespace: "Home" }),
    getNews(locale),
    getEvents(locale),
  ]);

  return (
    <div className="flex flex-col gap-12">
      <PageHeading title={tHome("newsTitle")} description={t("newsSub")} />

      {events.length > 0 && (
        <section>
          <h2 className="mb-5 text-[22px] font-semibold tracking-[-.02em] text-ink">
            {tShop("events")}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {events.map((event) => (
              <a
                key={event.id}
                href={GET_APP_URL}
                target="_blank"
                rel="noopener"
                className="flex flex-col gap-2 rounded-card border border-line bg-surface p-5 transition-shadow hover:shadow-pop"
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
                  {tShop("joinInApp")}
                </p>
              </a>
            ))}
          </div>
        </section>
      )}

      {news.length > 0 ? (
        <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {news.map((article) => (
            <NewsCardLink key={article.id} article={article} />
          ))}
        </div>
      ) : (
        <p className="py-16 text-center text-ink-2">{t("noPostsAvailable")}</p>
      )}
    </div>
  );
}
