import { cache } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Check, ChevronDown } from "lucide-react";
import { deviceOf } from "@/components/explore/device";
import StructuredData from "@/components/seo/StructuredData";
import AssuranceCard from "@/components/shop/AssuranceCard";
import FadeIn from "@/components/ui/FadeIn";
import { categoryIcon } from "@/components/shop/category-icons";
import HikariPlans from "@/components/shop/HikariPlans";
import OrderButtons from "@/components/shop/OrderButtons";
import { BESIDE_ID } from "@/components/shop/beside";
import ProductDescription from "@/components/shop/ProductDescription";
import ProductDetail from "@/components/shop/ProductDetail";
import ProductGallery from "@/components/shop/ProductGallery";
import ProductGrid from "@/components/shop/ProductGrid";
import ProductReviews from "@/components/shop/ProductReviews";
import RefreshIfStale from "@/components/shop/RefreshIfStale";
import Breadcrumb from "@/components/ui/Breadcrumb";
import { setPageLocale } from "@/i18n/page-locale";
import { ASSURANCES, assurancesOf } from "@/lib/assurance";
import { appPath } from "@/lib/app-links";
import { shareSummary } from "@/lib/description";
import { productPath, yen } from "@/lib/format";
import { pageMetadata } from "@/lib/page-metadata";
import { absoluteUrl, shareImage } from "@/lib/seo";
import {
  getCategories,
  getCompany,
  getProduct,
  getProducts,
  getReviews,
} from "@/lib/simcard";

type Props = { params: Promise<{ locale: string; category: string; id: string }> };

const PANEL =
  "overflow-hidden rounded-[18px] border border-[#E7EBF4] bg-white lg:rounded-[24px]";
const PANEL_TITLE =
  "px-5 pb-3 pt-5 text-lg font-semibold tracking-[-.02em] text-ink lg:px-8 lg:pb-4 lg:pt-7 lg:text-[22px]";

/** Specs short enough to read at a glance, most telling first. */
const HIGHLIGHTS = [
  "capacity",
  "carrier",
  "networkType",
  "cycle",
  "storage",
  "ram",
  "condition_percent",
  "warranty_months",
];

const loadProduct = cache(async (locale: string, id: string) =>
  /^\d{1,9}$/.test(id) ? getProduct(locale, id) : null,
);

// Built and cached on first visit (see the layout).
export function generateStaticParams() {
  return [];
}

export async function generateMetadata(props: Props) {
  const { locale, id } = await props.params;
  const product = await loadProduct(locale, id);
  if (!product) return {};
  const t = await getTranslations({ locale, namespace: "Shop" });
  const price =
    product.priceUnit !== "none" &&
    `${yen(product.price)}${product.priceUnit === "month" ? t("perMonth") : ""}`;
  const description = [price, product.description?.replace(/\s+/g, " ")]
    .filter(Boolean)
    .join(" · ")
    .slice(0, 160);
  return pageMetadata({
    locale,
    path: `/san-pham/${product.categoryKey}/${product.id}`,
    title: product.name,
    description,
    shareDescription: shareSummary(product.description) ?? product.name,
    image: shareImage("product", locale, product.id, [
      product.name,
      product.imageUrl,
    ]),
    appPath: appPath.product(product.id),
  });
}

export default async function ProductPage(props: Props) {
  const { locale, category, id } = await props.params;
  setPageLocale(locale);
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
  const statCards = HIGHLIGHTS.flatMap((key) => spec(key) ?? [])
    .filter((s) => s.value.length <= 20)
    .slice(0, 4);
  // These policies are shown next to the price of the plan they belong to.
  const isRetail = !product.hikari && !product.electricity;
  const besidePrice = ["return_support", ...(isRetail ? ASSURANCES : [])];
  const policies = product.policies.filter(
    (p) => !besidePrice.includes(p.kind),
  );
  // Every plan is a product with policies of its own. If one cannot be loaded
  // nothing is promised for it, as in the app.
  const assurances = Object.fromEntries(
    await Promise.all(
      (isRetail ? product.planOptions : []).map(async ({ productId }) => {
        const plan =
          productId === product.id
            ? product
            : await getProduct(locale, String(productId), 300).catch(() => null);
        return [productId, assurancesOf(plan?.policies ?? [])] as const;
      }),
    ),
  );
  assurances[product.id] ??= isRetail ? assurancesOf(product.policies) : [];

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
          // Only with reviews the visitor can read on this page.
          aggregateRating:
            reviews && reviews.summary.count > 0
              ? {
                  "@type": "AggregateRating",
                  ratingValue: reviews.summary.avg,
                  reviewCount: reviews.summary.count,
                }
              : undefined,
          offers:
            product.priceUnit === "none"
              ? undefined
              : {
                  "@type": "Offer",
                  url,
                  price: product.price,
                  priceCurrency: "JPY",
                  availability:
                    product.inStock === false
                      ? "https://schema.org/OutOfStock"
                      : "https://schema.org/InStock",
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

      <div className="mt-7 grid items-start gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-8 lg:rounded-[28px] lg:bg-[linear-gradient(150deg,#DCE6FD_0%,#EEF2FB_100%)] lg:p-8">
        <div className="flex min-w-0 flex-col gap-[18px] lg:h-full">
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
            <div className="flex aspect-[4/3] items-center justify-center rounded-[24px] border border-[#E7EBF4] bg-[repeating-linear-gradient(135deg,#F1F4F8_0_13px,#F7F9FC_13px_26px)]">
              <Icon className="h-24 w-24 text-[#C2CAD6]" strokeWidth={1.2} />
            </div>
          )}
          {statCards.length > 0 && (
            <dl
              className={`grid gap-3 ${isSim ? "" : "hidden lg:grid"} ${
                ["grid-cols-1", "grid-cols-2", "grid-cols-3"][
                  statCards.length - 1
                ] ?? "grid-cols-2 xl:grid-cols-4"
              }`}
            >
              {statCards.map((s) => (
                <div
                  key={s.key}
                  className="flex min-w-0 flex-col-reverse justify-end rounded-2xl border border-[#E7EBF4] bg-white p-3 text-center sm:p-4 lg:border-white lg:bg-white/70"
                >
                  <dt className="mt-1 text-[11.5px] leading-[1.35] text-ink-2">
                    {s.label}
                  </dt>
                  <dd className="break-words text-base font-semibold leading-tight tracking-[-.02em] text-ink sm:text-lg">
                    {s.value}
                    {s.unit && ` ${s.unit}`}
                  </dd>
                </div>
              ))}
            </dl>
          )}
          <div id={BESIDE_ID} className="hidden empty:hidden lg:block">
            {/* Keeps the room free until BesideGallery fills it. */}
            {(assurances[product.id].length > 0 || product.hikari) && (
              <div
                aria-hidden
                className="invisible [&:not(:last-child)]:hidden"
              >
                {product.hikari ? (
                  <div className="h-[112px]" />
                ) : (
                  <AssuranceCard items={assurances[product.id]} />
                )}
              </div>
            )}
          </div>
        </div>

        <div className="min-w-0 lg:rounded-[24px] lg:bg-white lg:p-8 lg:shadow-[0_24px_60px_-36px_rgba(27,68,189,.45)]">
          <div className="flex items-center justify-between gap-3">
            <span
              className={`font-mono text-[11px] uppercase tracking-[.08em] lg:rounded-[8px] lg:bg-accent/[.09] lg:px-2.5 lg:py-1.5 lg:font-semibold lg:text-accent ${isSim ? "text-accent" : "text-[#9AA3B2]"}`}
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
          <h1 className="mb-5 mt-3 text-[26px] font-semibold leading-[1.15] tracking-[-.025em] text-ink sm:text-[32px] lg:text-[30px]">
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
                product={{ id: product.id, name: product.name }}
                appPath={appPath.product(product.id)}
                bar={t("priceByUsage")}
                chatDraft={t("chatDraft", { product: product.name })}
              />
            </div>
          ) : (
            <ProductDetail
              key={product.id}
              product={{
                id: product.id,
                name: product.name,
                categoryKey: product.categoryKey,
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
              assurances={assurances}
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
        <div className="mt-14 flex flex-col gap-5 lg:mt-8 lg:gap-6">
          {product.specs.length > 0 && (
            <section className={PANEL}>
              <h2 className={PANEL_TITLE}>{labels("specs")}</h2>
              <dl className="px-2 pb-2 lg:grid lg:grid-cols-2 lg:gap-x-6 lg:px-5 lg:pb-6">
                {product.specs.map((s) => (
                  <div
                    key={s.key}
                    className="flex items-baseline justify-between gap-6 rounded-[10px] px-3 py-3 max-lg:odd:bg-[#F4F7FE] lg:[&:nth-child(4n+1)]:bg-[#F4F7FE] lg:[&:nth-child(4n+2)]:bg-[#F4F7FE]"
                  >
                    <dt className="max-w-[45%] shrink-0 text-sm text-ink-2">
                      {s.label}
                    </dt>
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
            <ProductDescription text={product.description} />
          )}
          {(product.activationSteps.length > 0 || policies.length > 0) && (
            <div className="grid auto-cols-fr items-start gap-5 lg:grid-flow-col lg:gap-6">
              {product.activationSteps.length > 0 && (
                <section className={PANEL}>
                  <h2 className={PANEL_TITLE}>{pages("simHowTitle")}</h2>
                  <ol className="flex flex-col gap-3 px-5 pb-5 lg:px-8 lg:pb-8">
                    {product.activationSteps.map((step, i) => (
                      <li key={step} className="flex items-center gap-[13px]">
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
                <section className={PANEL}>
                  <h2 className={PANEL_TITLE}>{t("policy")}</h2>
                  <div className="divide-y divide-line-soft lg:px-3 lg:pb-3">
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
          )}
        </div>
      )}

      {reviews && reviews.summary.count > 0 && (
        <FadeIn>
          <ProductReviews reviews={reviews} shopName={company.name} />
        </FadeIn>
      )}

      {related.length > 0 && (
        <FadeIn as="section" className="mt-14 lg:mt-16">
          <h2 className="mb-7 text-[26px] font-semibold tracking-[-.02em] text-ink">
            {labels("relatedProducts")}
          </h2>
          <ProductGrid products={related} />
        </FadeIn>
      )}
    </article>
  );
}
