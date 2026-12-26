import { cache } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Check, ChevronDown } from "lucide-react";
import { deviceOf } from "@/components/explore/device";
import StructuredData from "@/components/seo/StructuredData";
import Collapsible from "@/components/shop/Collapsible";
import HikariPlans from "@/components/shop/HikariPlans";
import OrderButtons from "@/components/shop/OrderButtons";
import { categoryIcon } from "@/components/shop/ProductCard";
import ProductDetail from "@/components/shop/ProductDetail";
import ProductGallery from "@/components/shop/ProductGallery";
import ProductGrid from "@/components/shop/ProductGrid";
import ProductReviews from "@/components/shop/ProductReviews";
import RefreshIfStale from "@/components/shop/RefreshIfStale";
import Breadcrumb from "@/components/ui/Breadcrumb";
import { productPath } from "@/lib/format";
import { absoluteUrl, localizedAlternates } from "@/lib/seo";
import {
  getCategories,
  getCompany,
  getProduct,
  getProducts,
  getReviews,
} from "@/lib/simcard";

type Props = { params: { locale: string; category: string; id: string } };

const loadProduct = cache(async (locale: string, id: string) =>
  /^\d{1,9}$/.test(id) ? getProduct(locale, id) : null,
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
      `/san-pham/${product.categoryKey}/${product.id}`,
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

  const isSim = category === "sim";
  const [t, nav, pages, labels, categories, siblings, reviews, company] =
    await Promise.all([
      getTranslations({ locale, namespace: "Shop" }),
      getTranslations({ locale, namespace: "Nav" }),
      getTranslations({ locale, namespace: "Pages" }),
      getTranslations({ locale, namespace: "Products" }),
      getCategories(locale),
      getProducts(locale, category),
      getReviews(locale, product.id),
      getCompany(),
    ]);
  const related = siblings.filter((p) => p.id !== product.id).slice(0, 4);
  const spec = (key: string) => product.specs.find((s) => s.key === key);
  const url = absoluteUrl(productPath(locale, product));
  const categoryName =
    categories.find((c) => c.key === category)?.name ?? labels("title");
  const images = product.images.filter((image) => image.kind === "image");

  const device = deviceOf(product);
  const Icon = categoryIcon(category);
  const statCards = [spec("capacity"), spec("carrier"), spec("cycle")].filter(
    (s) => s !== undefined,
  );
  // The return-support policy is shown next to the plan it belongs to.
  const policies = product.policies.filter((p) => p.kind !== "return_support");

  const hasDetails =
    product.description !== null ||
    [product.specs, product.activationSteps, policies].some(
      (l) => l.length > 0,
    );

  return (
    <article>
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
      <Breadcrumb
        items={[
          { label: nav("home"), href: `/${locale}` },
          ...(isSim
            ? []
            : [{ label: labels("title"), href: `/${locale}/san-pham` }]),
          {
            label: isSim ? nav("sim") : categoryName,
            href: `/${locale}/san-pham/${category}`,
          },
          { label: product.name },
        ]}
      />

      <div className="mt-7 grid items-start gap-8 lg:grid-cols-[1.1fr_.9fr] lg:gap-12">
        <div className="min-w-0 lg:sticky lg:top-24">
          {images.length > 0 ? (
            <ProductGallery
              key={product.id}
              images={images}
              name={product.name}
              explore={
                device && {
                  device,
                  href: `${productPath(locale, product)}/kham-pha`,
                }
              }
            />
          ) : (
            <div className="flex aspect-[4/3] items-center justify-center rounded-[24px] border border-[#ECEEF2] bg-[repeating-linear-gradient(135deg,#F1F4F8_0_13px,#F7F9FC_13px_26px)]">
              <Icon className="h-24 w-24 text-[#C2CAD6]" strokeWidth={1.2} />
            </div>
          )}
          {isSim && statCards.length > 0 && (
            <div className="mt-[18px] flex gap-3.5">
              {statCards.map((s) => (
                <div
                  key={s.key}
                  className="min-w-0 flex-1 rounded-2xl border border-[#ECEEF2] bg-white p-3 text-center sm:p-4"
                >
                  <div className="break-words text-base font-semibold leading-tight tracking-[-.02em] text-ink sm:text-xl">
                    {s.value}
                  </div>
                  <div className="mt-1 font-mono text-[10px] text-[#8A93A3]">
                    {s.label}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="min-w-0">
          <div className="flex items-center justify-between gap-3">
            <span
              className={`font-mono text-[11px] uppercase tracking-[.08em] ${isSim ? "text-accent" : "text-[#9AA3B2]"}`}
            >
              {product.brand ?? spec("carrier")?.value ?? categoryName}
            </span>
            {product.ratingAvg !== null && (
              <span className="text-[13px] text-ink-2">
                <span className="text-accent">★</span>{" "}
                {product.ratingAvg.toFixed(1)} · {product.ratingCount}{" "}
                {labels("reviews")}
              </span>
            )}
          </div>
          <h1 className="mb-5 mt-3 text-[26px] font-semibold leading-[1.15] tracking-[-.025em] text-ink sm:text-[32px]">
            {product.name}
          </h1>
          {product.promotions.map((promotion) => (
            <p
              key={promotion.title}
              className="mb-4 rounded-[12px] border border-accent/[.14] bg-accent/5 px-3.5 py-3 text-[12.5px] leading-[1.5] text-[#3F4754]"
            >
              <span className="text-accent">★</span> {promotion.title}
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
            <div className="flex flex-col gap-5">
              <p className="text-[15px] leading-[1.6] text-ink-2">
                {t("denkiPriceNote")}
              </p>
              <Link
                href={`/${locale}/dien`}
                className="text-[15px] font-semibold text-accent hover:text-accent-dark"
              >
                {t("denkiTitle")} →
              </Link>
              {!product.electricity.allowSwitch && (
                <p className="text-sm text-ink-2">{t("moveInOnly")}</p>
              )}
              <OrderButtons
                chatDraft={t("chatDraft", { product: product.name })}
              />
            </div>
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
          {product.perks.length > 0 && (
            <ul className="mt-6 flex flex-col gap-3">
              {product.perks.map((perk) => (
                <li key={perk} className="flex items-start gap-2.5">
                  <Check
                    className="mt-px h-[18px] w-[18px] shrink-0 text-accent"
                    strokeWidth={2}
                  />
                  <span className="min-w-0 text-[14.5px] leading-[1.5] text-[#3F4754]">
                    {perk}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {hasDetails && (
        <div className="mt-14 grid items-start gap-10 lg:mt-16 lg:grid-cols-[1.1fr_.9fr] lg:gap-12">
          <div className="flex min-w-0 flex-col gap-10">
            {product.specs.length > 0 && (
              <section>
                <h2 className="text-2xl font-semibold tracking-[-.02em] text-ink">
                  {labels("specs")}
                </h2>
                <dl className="mt-5 divide-y divide-[#F4F5F8] overflow-hidden rounded-[18px] border border-[#ECEEF2] bg-white">
                  {product.specs.map((s) => (
                    <div
                      key={s.key}
                      className="flex items-baseline justify-between gap-6 px-5 py-4"
                    >
                      <dt className="shrink-0 text-sm text-ink-3">{s.label}</dt>
                      <dd className="min-w-0 break-words text-right text-sm font-medium text-ink">
                        {s.value}
                        {s.unit && ` ${s.unit}`}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}
            {product.description && (
              <Collapsible
                title={labels("description")}
                text={product.description}
              />
            )}
          </div>
          <div className="flex min-w-0 flex-col gap-10">
            {product.activationSteps.length > 0 && (
              <section>
                <h2 className="text-2xl font-semibold tracking-[-.02em] text-ink">
                  {pages("simHowTitle")}
                </h2>
                <ol className="mt-5 flex flex-col gap-3">
                  {product.activationSteps.map((step, i) => (
                    <li
                      key={step}
                      className="flex items-center gap-[13px] rounded-[14px] border border-[#ECEEF2] bg-white px-[18px] py-4"
                    >
                      <span className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full bg-accent/[.09] font-mono text-[13px] font-semibold text-accent">
                        {i + 1}
                      </span>
                      <span className="min-w-0 text-sm leading-[1.5] text-[#3F4754]">
                        {step}
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            )}
            {policies.length > 0 && (
              <section>
                <h2 className="text-2xl font-semibold tracking-[-.02em] text-ink">
                  {t("policy")}
                </h2>
                <div className="mt-5 divide-y divide-[#F4F5F8] overflow-hidden rounded-[18px] border border-[#ECEEF2] bg-white">
                  {policies.map((policy) => {
                    // `title` is a staff-only label, always in Vietnamese. The
                    // heading written for customers is the content's first line.
                    const [heading, ...body] = policy.content.split("\n");
                    return body.length > 0 ? (
                      <details key={policy.kind} className="group">
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 text-[15px] font-medium text-ink [&::-webkit-details-marker]:hidden">
                          <span className="min-w-0">{heading}</span>
                          <ChevronDown
                            className="h-5 w-5 shrink-0 text-[#9AA3B2] transition-transform group-open:rotate-180"
                            strokeWidth={2}
                          />
                        </summary>
                        <p className="whitespace-pre-line px-5 pb-5 text-sm leading-[1.65] text-ink-2">
                          {body.join("\n").trim()}
                        </p>
                      </details>
                    ) : (
                      <p
                        key={policy.kind}
                        className="px-5 py-4 text-sm leading-[1.65] text-ink-2"
                      >
                        {heading}
                      </p>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        </div>
      )}

      {reviews && reviews.summary.count > 0 && (
        <ProductReviews reviews={reviews} shopName={company.name} />
      )}

      {related.length > 0 && (
        <section className="mt-14 lg:mt-16">
          <h2 className="mb-7 text-[26px] font-semibold tracking-[-.02em] text-ink">
            {labels("relatedProducts")}
          </h2>
          <ProductGrid products={related} />
        </section>
      )}
    </article>
  );
}
