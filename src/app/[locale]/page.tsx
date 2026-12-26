import Link from "next/link";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Search } from "lucide-react";
import HomeNews from "@/components/posts/HomeNews";
import StructuredData from "@/components/seo/StructuredData";
import AppFeatures from "@/components/shop/AppFeatures";
import Banners from "@/components/shop/Banners";
import { categoryIcon } from "@/components/shop/category-icons";
import FlashSales from "@/components/shop/FlashSales";
import ProductGrid from "@/components/shop/ProductGrid";
import RefreshIfStale from "@/components/shop/RefreshIfStale";
import { categoryPath, yen } from "@/lib/format";
import { cheapest, pageMetadata } from "@/lib/page-metadata";
import { absoluteUrl } from "@/lib/seo";
import {
  getCategories,
  getCompany,
  getHome,
  getNews,
  getProducts,
} from "@/lib/simcard";

type Props = { params: { locale: string } };

const WIFI_KEYS = ["home_wifi", "fixed_broadband", "pocket_wifi"];

export async function generateMetadata({ params: { locale } }: Props) {
  const [t, nav, shop, products] = await Promise.all([
    getTranslations({ locale, namespace: "Home" }),
    getTranslations({ locale, namespace: "Nav" }),
    getTranslations({ locale, namespace: "Shop" }),
    getProducts(locale),
  ]);
  const prices = [
    { name: nav("sim"), keys: ["sim"] },
    { name: "WiFi", keys: WIFI_KEYS },
  ].flatMap(({ name, keys }) => {
    const lowest = cheapest(
      products.filter((p) => keys.includes(p.categoryKey)),
      "month",
    );
    return lowest
      ? [
          `${name}: ${shop("from", { price: `${yen(lowest.price)}${shop("perMonth")}` })}`,
        ]
      : [];
  });
  return pageMetadata({
    locale,
    path: "",
    description: [t("heroSubtitle"), prices.join(" · ")]
      .filter(Boolean)
      .join(" "),
  });
}

/** The app's order of categories, with its short names. */
const CATEGORY_TILES = [
  { key: "sim", label: "catSim" },
  { key: "pocket_wifi", label: "catPocketWifi" },
  { key: "fixed_broadband", label: "catHikari" },
  { key: "home_wifi", label: "catAirWifi" },
  { key: "electricity", label: "catElectricity" },
  { key: "phone", label: "catPhone" },
  { key: "tablet", label: "catTablet" },
  { key: "laptop", label: "catLaptop" },
] as const;
const CYAN_TILES = ["sim", "fixed_broadband", "phone", "tablet"];

/** Same order of sections as the customer app's home screen. */
export default async function HomePage({ params: { locale } }: Props) {
  setRequestLocale(locale);
  const [t, nav, shop, home, company, categories, products, news] =
    await Promise.all([
      getTranslations({ locale, namespace: "Home" }),
      getTranslations({ locale, namespace: "Nav" }),
      getTranslations({ locale, namespace: "Shop" }),
      getHome(locale),
      getCompany(),
      getCategories(locale),
      getProducts(locale),
      getNews(locale),
    ]);
  const tiles = CATEGORY_TILES.filter(({ key }) =>
    categories.some((c) => c.key === key && c.productCount > 0),
  );
  // The full list also carries the flash price paid on delivery.
  const featured = home.featured
    .slice(0, 6)
    .map((item) => products.find((p) => p.id === item.id) ?? item);

  return (
    <div className="flex flex-col gap-7 lg:gap-10">
      <RefreshIfStale renderedAt={Date.now()} />
      <StructuredData
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Product categories",
          itemListElement: categories.map((category, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: category.name,
            url: absoluteUrl(categoryPath(locale, category.key)),
          })),
        }}
      />

      <section className="-mb-2 flex flex-col gap-4 lg:-mb-4 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
        <h1 className="text-balance text-xl font-bold leading-[1.3] tracking-[-.01em] text-ink lg:text-[26px]">
          {t("heroTitle")}
        </h1>
        <Link
          href={`/${locale}/tim-kiem`}
          prefetch={false}
          className="flex h-12 min-w-0 shrink-0 items-center gap-2.5 rounded-[10px] border border-line bg-white px-4 text-[14.5px] text-ink-2 transition-colors hover:border-accent lg:w-[400px]"
        >
          <Search className="h-[18px] w-[18px] shrink-0" strokeWidth={2} />
          <span className="truncate">{shop("searchPlaceholder")}</span>
        </Link>
      </section>

      {home.banners.length > 0 && (
        <Banners banners={home.banners} products={products} />
      )}

      <section>
        <SectionHeader title={shop("categories")} />
        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 lg:grid-cols-8 lg:gap-3.5">
          {tiles.map(({ key, label }) => {
            const Icon = categoryIcon(key);
            return (
              <Link
                key={key}
                href={categoryPath(locale, key)}
                prefetch={false}
                className="flex min-w-0 flex-col items-center gap-2 rounded-[13px] border border-[#E7EBF4] bg-white px-1.5 pb-3 pt-3.5 text-center transition-colors duration-200 hover:border-accent/50 lg:gap-3 lg:pb-4 lg:pt-5"
              >
                <span
                  className={`flex h-11 w-11 items-center justify-center rounded-[10px] lg:h-14 lg:w-14 lg:rounded-[13px] ${CYAN_TILES.includes(key) ? "bg-[#EAF6FB] text-[#2BA8CF]" : "bg-[#EAF0FE] text-accent"}`}
                >
                  <Icon className="h-[22px] w-[22px] lg:h-7 lg:w-7" />
                </span>
                <span className="max-w-full break-words text-[12.5px] font-semibold leading-[1.35] text-ink lg:text-sm">
                  {t(label)}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {home.flashSales.length > 0 && (
        <section>
          <SectionHeader title={t("promoTitle")} />
          <FlashSales sales={home.flashSales} products={products} />
        </section>
      )}

      {featured.length > 0 && (
        <section>
          <SectionHeader
            title={t("featured")}
            href={`/${locale}/san-pham`}
            linkText={t("viewAll")}
          />
          <ProductGrid
            products={featured}
            className="grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 lg:!gap-3.5"
          />
        </section>
      )}

      <AppFeatures enabled={company.features} />

      {news.length > 0 && (
        <section>
          <SectionHeader
            title={nav("news")}
            href={`/${locale}/tin-tuc`}
            linkText={t("viewAll")}
          />
          <HomeNews news={news.slice(0, 4)} />
        </section>
      )}
    </div>
  );
}

function SectionHeader({
  title,
  href,
  linkText,
}: {
  title: string;
  href?: string;
  linkText?: string;
}) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-4 lg:mb-4">
      <h2 className="text-[17px] font-bold tracking-[-.01em] text-ink lg:text-[22px]">
        {title}
      </h2>
      {href && (
        <Link
          href={href}
          prefetch={false}
          className="shrink-0 text-[13.5px] font-semibold text-accent hover:text-accent-dark lg:text-[15px]"
        >
          {linkText}
        </Link>
      )}
    </div>
  );
}
