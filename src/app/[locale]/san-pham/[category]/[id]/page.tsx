import { cache } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import StructuredData from "@/components/seo/StructuredData";
import HikariPlans from "@/components/shop/HikariPlans";
import OrderButtons from "@/components/shop/OrderButtons";
import ProductDetail from "@/components/shop/ProductDetail";
import ProductGallery from "@/components/shop/ProductGallery";
import RefreshIfStale from "@/components/shop/RefreshIfStale";
import { productPath } from "@/lib/format";
import { absoluteUrl, localizedAlternates } from "@/lib/seo";
import { getCategories, getProduct } from "@/lib/simcard";

type Props = { params: { locale: string; category: string; id: string } };

const loadProduct = cache(async (locale: string, id: string) =>
  /^\d{1,9}$/.test(id) ? getProduct(locale, id) : null
);

// Built and cached on first visit (see the layout).
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params: { locale, id } }: Props) {
  const product = await loadProduct(locale, id);
  if (!product) return {};
  const description = product.description?.replace(/\s+/g, " ").slice(0, 160);
  return {
    title: product.name,
    description,
    alternates: localizedAlternates(
      locale,
      `/san-pham/${product.categoryKey}/${product.id}`
    ),
    openGraph: {
      title: product.name,
      description,
      images: product.imageUrl ? [{ url: product.imageUrl }] : [],
    },
  };
}

export default async function ProductPage({
  params: { locale, category, id },
}: Props) {
  setRequestLocale(locale);
  const product = await loadProduct(locale, id);
  if (!product) notFound();
  if (product.categoryKey !== category) redirect(productPath(locale, product));

  const [t, categories] = await Promise.all([
    getTranslations({ locale, namespace: "Shop" }),
    getCategories(locale),
  ]);
  const url = absoluteUrl(productPath(locale, product));
  const categoryName = categories.find((c) => c.key === category)?.name;
  const images = product.images.filter((image) => image.kind === "image");

  return (
    <article className="flex flex-col gap-12">
      <RefreshIfStale renderedAt={Date.now()} />
      <StructuredData
        data={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: product.name,
          image: images.map((image) => image.url),
          description: product.description ?? undefined,
          brand: product.brand
            ? { "@type": "Brand", name: product.brand }
            : undefined,
          offers:
            product.priceUnit === "none"
              ? undefined
              : {
                  "@type": "Offer",
                  url,
                  price: product.price,
                  priceCurrency: "JPY",
                },
        }}
      />
      <nav className="-mb-6 flex flex-wrap gap-x-2 text-sm text-ink-2">
        <Link href={`/${locale}/san-pham`} className="hover:text-ink">
          {t("allProducts")}
        </Link>
        <span aria-hidden>/</span>
        <Link href={`/${locale}/san-pham/${category}`} className="hover:text-ink">
          {categoryName}
        </Link>
      </nav>

      <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-12">
        <ProductGallery images={images} name={product.name} />
        <div className="flex min-w-0 flex-col gap-5">
          <h1 className="text-balance text-[26px] font-semibold leading-tight tracking-[-.02em] text-ink sm:text-[34px]">
            {product.name}
          </h1>
          {product.promotions.map((promotion) => (
            <p
              key={promotion.title}
              className="rounded-input bg-ok/10 px-4 py-3 text-sm font-medium text-ok"
            >
              {promotion.title}
              {promotion.subtitle && ` · ${promotion.subtitle}`}
            </p>
          ))}
          {product.hikari ? (
            <HikariPlans
              productId={product.id}
              name={product.name}
              hikari={product.hikari}
            />
          ) : product.electricity ? (
            <>
              <p className="text-[15px] leading-relaxed text-ink-2">
                {t("denkiPriceNote")}
              </p>
              <Link
                href={`/${locale}/dien`}
                className="text-[15px] font-semibold text-accent hover:text-accent-dark"
              >
                {t("denkiTitle")}
              </Link>
              {!product.electricity.allowSwitch && (
                <p className="text-sm text-ink-2">{t("moveInOnly")}</p>
              )}
              <OrderButtons
                chatDraft={t("chatDraft", { product: product.name })}
              />
            </>
          ) : (
            <ProductDetail
              key={product.id}
              product={{
                id: product.id,
                name: product.name,
                price: product.price,
                originalPrice: product.originalPrice,
                priceUnit: product.priceUnit,
                firstMonthFee: product.firstMonthFee,
                firstMonthFeeOriginal: product.firstMonthFeeOriginal,
                nextBillingDate: product.nextBillingDate,
                flash: product.flash,
                inStock: product.inStock,
                requiresDocuments: product.requiresDocuments,
                planOptions: product.planOptions,
              }}
            />
          )}
        </div>
      </div>

      <div className="grid gap-10 lg:grid-cols-2 lg:gap-12">
        {product.specs.length > 0 && (
          <section>
            <h2 className="mb-4 text-xl font-semibold text-ink">{t("specs")}</h2>
            <dl className="divide-y divide-line-soft border-y border-line-soft">
              {product.specs.map((spec) => (
                <div key={spec.key} className="grid grid-cols-[2fr_3fr] gap-4 py-3 text-[15px]">
                  <dt className="text-ink-2">{spec.label}</dt>
                  <dd className="text-ink">
                    {spec.value}
                    {spec.unit && ` ${spec.unit}`}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        )}
        {product.perks.length > 0 && (
          <TextSection title={t("perks")} text={product.perks.join("\n")} />
        )}
        {product.description && (
          <TextSection title={t("description")} text={product.description} />
        )}
        {product.activationSteps.length > 0 && (
          <TextSection
            title={t("activation")}
            text={product.activationSteps.join("\n")}
          />
        )}
        {product.policies
          // Shown next to the plan it belongs to.
          .filter((policy) => policy.kind !== "return_support")
          .map((policy) => {
            // `title` is a staff-only label, always in Vietnamese. The heading
            // written for customers is the first line of the content.
            const [heading, ...body] = policy.content.split("\n");
            return (
              <TextSection
                key={policy.kind}
                title={body.length ? heading : t("policy")}
                text={body.length ? body.join("\n") : heading}
              />
            );
          })}
      </div>
    </article>
  );
}

/** Staff write these as plain text; line breaks carry the layout. */
function TextSection({ title, text }: { title: string; text: string }) {
  return (
    <section>
      <h2 className="mb-4 text-xl font-semibold text-ink">{title}</h2>
      <p className="whitespace-pre-line text-[15px] leading-[1.7] text-ink-2">
        {text}
      </p>
    </section>
  );
}
