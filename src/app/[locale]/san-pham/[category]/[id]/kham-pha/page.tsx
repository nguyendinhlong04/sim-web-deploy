import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { copyFor } from "@/components/explore/copy";
import { DEVICE_NAME, deviceOf } from "@/components/explore/device";
import ExploreScreen from "@/components/explore/ExploreScreen";
import { priceBoard } from "@/components/explore/price";
import RefreshIfStale from "@/components/shop/RefreshIfStale";
import { setPageLocale } from "@/i18n/page-locale";
import { productPath } from "@/lib/format";
import { pageMetadata } from "@/lib/page-metadata";
import { apiLang, getProduct } from "@/lib/simcard";

type Props = { params: Promise<{ locale: string; category: string; id: string }> };

// Built and cached on first visit (see the layout).
export function generateStaticParams() {
  return [];
}

async function loadTour(locale: string, id: string) {
  const product = /^\d{1,9}$/.test(id) ? await getProduct(locale, id) : null;
  if (!product) notFound();
  const device = deviceOf(product);
  const copy = copyFor(apiLang(locale));
  if (!device || !copy) redirect(productPath(locale, product));
  return { product, device, copy };
}

export async function generateMetadata(props: Props) {
  const { locale, id } = await props.params;
  const { product, device, copy } = await loadTour(locale, id);
  const t = await getTranslations({ locale, namespace: "Explore" });
  return pageMetadata({
    locale,
    path: `/san-pham/${product.categoryKey}/${product.id}/kham-pha`,
    title: t("open", { name: DEVICE_NAME[device] }),
    description: copy.scenes[`${device}-hero`].body,
    image: `/explore/${device}.jpg`,
  });
}

/** The customer app's 3D tour of a WiFi device. */
export default async function ExploreRoute(props: Props) {
  const { locale, id } = await props.params;
  setPageLocale(locale);
  const { product, device, copy } = await loadTour(locale, id);
  const t = await getTranslations({ locale, namespace: "Shop" });
  const price = priceBoard(product, copy.price, t);

  return (
    <>
      <RefreshIfStale renderedAt={Date.now()} />
      <ExploreScreen
        device={device}
        lang={apiLang(locale)}
        copy={copy}
        price={price}
        productUrl={productPath(locale, product)}
        planUrls={Object.fromEntries(
          price.plans.map(({ id }) => [
            id,
            productPath(locale, { categoryKey: product.categoryKey, id }),
          ]),
        )}
      />
    </>
  );
}
