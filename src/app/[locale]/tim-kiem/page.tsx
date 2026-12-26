import { getTranslations, setRequestLocale } from "next-intl/server";
import ProductSearch from "@/components/shop/ProductSearch";
import { getCategories } from "@/lib/simcard";

type Props = { params: { locale: string } };

export async function generateMetadata({ params: { locale } }: Props) {
  const t = await getTranslations({ locale, namespace: "Shop" });
  return { title: t("search"), robots: { index: false } };
}

export default async function SearchPage({ params: { locale } }: Props) {
  setRequestLocale(locale);
  const [t, categories] = await Promise.all([
    getTranslations({ locale, namespace: "Shop" }),
    getCategories(locale),
  ]);

  return (
    <section>
      <h1 className="text-[28px] font-semibold tracking-[-.025em] text-ink sm:text-[34px]">
        {t("search")}
      </h1>
      <ProductSearch
        categories={categories.filter((c) => c.productCount > 0)}
      />
    </section>
  );
}
