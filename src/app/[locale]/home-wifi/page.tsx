import { getTranslations, setRequestLocale } from "next-intl/server";
import FibreCheck from "@/components/shop/FibreCheck";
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
  const [tNav, t, home, categories, products] = await Promise.all([
    getTranslations({ locale, namespace: "Nav" }),
    getTranslations({ locale, namespace: "Shop" }),
    getTranslations({ locale, namespace: "Home" }),
    getCategories(locale),
    getProducts(locale),
  ]);

  const fibre = products
    .filter((p) => p.categoryKey === "fixed_broadband")
    .map(({ id, name }) => ({ id, name }));

  return (
    <div className="flex flex-col gap-12">
      <RefreshIfStale renderedAt={Date.now()} />
      <PageHeading
        eyebrow={tNav("homeWifi")}
        title={t("wifiTitle")}
        description={home("wifiServiceDesc")}
      />
      {fibre.length > 0 && <FibreCheck providers={fibre} />}
      {CATEGORY_KEYS.map((key) => {
        const category = categories.find((c) => c.key === key);
        return (
          category && (
            <section key={key}>
              <h2 className="mb-[26px] border-b border-line-soft pb-5 text-2xl font-semibold tracking-[-.025em] text-ink">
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
