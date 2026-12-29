import { getLocale, getTranslations } from "next-intl/server";
import OrderButtons from "@/components/shop/OrderButtons";
import ProductGrid from "@/components/shop/ProductGrid";
import { pageLocaleReady } from "@/i18n/page-locale";
import { getHome } from "@/lib/simcard";

/** Links people shared stay around after a product is taken off sale. */
export default async function ProductNotFound() {
  await pageLocaleReady();
  const locale = await getLocale();
  const [t, home] = await Promise.all([
    getTranslations("Shop"),
    getHome(locale).catch(() => null),
  ]);
  const others = home?.featured.slice(0, 4) ?? [];

  return (
    <section>
      <div className="mx-auto max-w-[560px] py-8 text-center sm:py-12">
        <h1 className="text-balance text-[28px] font-semibold leading-[1.2] tracking-[-.03em] text-ink sm:text-[36px]">
          {t("goneTitle")}
        </h1>
        <p className="mx-auto mb-6 mt-3 max-w-[460px] text-[15px] leading-relaxed text-ink-2">
          {t("goneBody")}
        </p>
        <OrderButtons soldOut />
      </div>
      {others.length > 0 && <ProductGrid products={others} />}
    </section>
  );
}
