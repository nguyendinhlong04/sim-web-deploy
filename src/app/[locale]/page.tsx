import Link from "next/link";
import { getTranslations, setRequestLocale } from "next-intl/server";
import NewsCardLink from "@/components/posts/NewsCardLink";
import StructuredData from "@/components/seo/StructuredData";
import FlashNote from "@/components/shop/FlashNote";
import OrderButtons from "@/components/shop/OrderButtons";
import Price from "@/components/shop/Price";
import ProductGrid from "@/components/shop/ProductGrid";
import RefreshIfStale from "@/components/shop/RefreshIfStale";
import ShopImage from "@/components/shop/ShopImage";
import { productPath } from "@/lib/format";
import { absoluteUrl, localizedAlternates } from "@/lib/seo";
import { GET_APP_URL, getHome, getNews, type Banner } from "@/lib/simcard";

type Props = { params: { locale: string } };

export function generateMetadata({ params }: Props) {
  return { alternates: localizedAlternates(params.locale, "") };
}

export default async function HomePage({ params: { locale } }: Props) {
  setRequestLocale(locale);
  const [t, tHome, home, news] = await Promise.all([
    getTranslations({ locale, namespace: "Shop" }),
    getTranslations({ locale, namespace: "Home" }),
    getHome(locale),
    getNews(locale),
  ]);

  return (
    <div className="flex flex-col gap-14 sm:gap-20">
      <RefreshIfStale renderedAt={Date.now()} />
      <StructuredData
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Product categories",
          itemListElement: home.categories.map((category, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: category.name,
            url: absoluteUrl(`/${locale}/san-pham/${category.key}`),
          })),
        }}
      />

      <section className="rounded-[30px] bg-[#0E2450] px-6 py-12 sm:px-12 sm:py-16">
        <h1 className="max-w-[680px] text-balance text-[32px] font-semibold leading-[1.1] tracking-[-.03em] text-white sm:text-[46px]">
          {tHome("heroTitle")}
        </h1>
        <p className="mb-8 mt-4 max-w-[540px] text-base leading-relaxed text-white/75 sm:text-lg">
          {tHome("heroSubtitle")}
        </p>
        <OrderButtons />
      </section>

      {home.banners.length > 0 && (
        <section className="grid gap-4 sm:grid-cols-2">
          {home.banners.map((banner) => (
            <BannerCard key={banner.id} banner={banner} locale={locale} />
          ))}
        </section>
      )}

      <section>
        <SectionTitle title={t("categories")} />
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
          {home.categories.map((category) => (
            <Link
              key={category.key}
              href={`/${locale}/san-pham/${category.key}`}
              prefetch={false}
              className="flex min-h-[72px] items-center rounded-[16px] border border-line bg-surface px-4 text-[15px] font-semibold text-ink transition-colors hover:border-accent hover:text-accent"
            >
              {category.name}
            </Link>
          ))}
        </div>
      </section>

      {home.flashSales.length > 0 && (
        <section>
          <SectionTitle title={t("flashSale")} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {home.flashSales.map((sale) => (
              <Link
                key={sale.id}
                href={productPath(locale, { ...sale, id: sale.productId })}
                prefetch={false}
                className="flex gap-4 rounded-card border border-line bg-surface p-4 transition-shadow hover:shadow-pop"
              >
                <div className="relative h-24 w-24 shrink-0">
                  {sale.imageUrl && (
                    <ShopImage
                      src={sale.imageUrl}
                      alt={sale.name}
                      sizes="96px"
                      className="object-contain"
                    />
                  )}
                </div>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug text-ink">
                    {sale.name}
                  </h3>
                  <Price {...sale} />
                  <FlashNote flash={sale.flash} />
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {home.featured.length > 0 && (
        <section>
          <SectionTitle
            title={t("featured")}
            href={`/${locale}/san-pham`}
            linkText={tHome("viewAllProducts")}
          />
          <ProductGrid products={home.featured} />
        </section>
      )}

      {news.length > 0 && (
        <section>
          <SectionTitle
            title={tHome("newsTitle")}
            href={`/${locale}/tin-tuc`}
            linkText={tHome("viewAllNews")}
          />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {news.slice(0, 3).map((article) => (
              <NewsCardLink key={article.id} article={article} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function SectionTitle({
  title,
  href,
  linkText,
}: {
  title: string;
  href?: string;
  linkText?: string;
}) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <h2 className="text-[24px] font-semibold tracking-[-.02em] text-ink sm:text-[30px]">
        {title}
      </h2>
      {href && (
        <Link
          href={href}
          className="shrink-0 text-sm font-semibold text-accent hover:text-accent-dark"
        >
          {linkText}
        </Link>
      )}
    </div>
  );
}

/** Where a banner leads on the web; app-only screens open the app. */
function bannerHref(banner: Banner, locale: string): string | null {
  const { targetType: type, targetValue: value } = banner;
  if (!type || !value) return null;
  if (type === "category") return `/${locale}/san-pham/${value}`;
  if (type === "url") return value;
  return GET_APP_URL;
}

function BannerCard({ banner, locale }: { banner: Banner; locale: string }) {
  const href = bannerHref(banner, locale);
  const content = (
    <>
      {banner.imageUrl && (
        <div className="relative mb-4 aspect-[5/3] overflow-hidden rounded-[14px]">
          <ShopImage
            src={banner.imageUrl}
            alt=""
            sizes="(max-width: 640px) 100vw, 560px"
            className="object-cover"
          />
        </div>
      )}
      {banner.tag && (
        <p className="text-[13px] font-semibold text-accent">{banner.tag}</p>
      )}
      <h2 className="mt-1 text-xl font-semibold leading-snug tracking-[-.01em] text-ink">
        {banner.title}
      </h2>
      {banner.subtitle && (
        <p className="mt-2 text-[15px] leading-relaxed text-ink-2">
          {banner.subtitle}
        </p>
      )}
      {href && banner.cta && (
        <p className="mt-4 text-sm font-semibold text-accent">{banner.cta}</p>
      )}
    </>
  );
  const className = "rounded-card bg-[#EAF2FE] p-6";
  return href ? (
    <a href={href} className={`${className} transition-shadow hover:shadow-pop`}>
      {content}
    </a>
  ) : (
    <div className={className}>{content}</div>
  );
}
