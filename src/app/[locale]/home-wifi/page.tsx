import { getTranslations, setRequestLocale } from "next-intl/server";
import PageHeading from "@/components/shop/PageHeading";
import ProductGrid from "@/components/shop/ProductGrid";
import RefreshIfStale from "@/components/shop/RefreshIfStale";
import { localizedAlternates } from "@/lib/seo";
import { getCategories, getProducts } from "@/lib/simcard";

type Props = { params: { locale: string } };

const CATEGORY_KEYS = ["home_wifi", "fixed_broadband", "pocket_wifi"];

export async function generateMetadata({ params: { locale } }: Props) {
  const t = await getTranslations({ locale, namespace: "Nav" });
  return {
    title: t("homeWifi"),
    alternates: localizedAlternates(locale, "/home-wifi"),
  };
}

/** Everything that brings internet into a home, in one place. */
export default async function HomeWifiPage({ params: { locale } }: Props) {
  setRequestLocale(locale);
  const [tNav, t, categories, products] = await Promise.all([
    getTranslations({ locale, namespace: "Nav" }),
    getTranslations({ locale, namespace: "Shop" }),
    getCategories(locale),
    getProducts(locale),
  ]);

  return (
    <div className="flex flex-col gap-10">
      <RefreshIfStale renderedAt={Date.now()} />
      <PageHeading title={tNav("homeWifi")} description={t("wifiDesc")} />
      {CATEGORY_KEYS.map((key) => {
        const category = categories.find((c) => c.key === key);
        return (
          category && (
            <section key={key}>
              <h2 className="mb-5 text-[22px] font-semibold tracking-[-.02em] text-ink">
                {category.name}
              </h2>
              <ProductGrid
                products={products.filter((p) => p.categoryKey === key)}
              />
            </section>
          )
        );
      })}
    </div>
  );
}
