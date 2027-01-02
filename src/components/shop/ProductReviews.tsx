import { useLocale, useTranslations } from "next-intl";
import ShopImage from "./ShopImage";
import { shopDate } from "@/lib/format";
import type { Reviews } from "@/lib/simcard";

type Props = { reviews: Reviews; shopName: string };

function Stars({ rating }: { rating: number }) {
  return (
    <span role="img" aria-label={`${rating}/5`} className="tracking-[.08em]">
      <span className="text-accent">{"★".repeat(rating)}</span>
      <span className="text-[#D5DAE2]">{"★".repeat(5 - rating)}</span>
    </span>
  );
}

export default function ProductReviews({ reviews, shopName }: Props) {
  const t = useTranslations("Shop");
  const labels = useTranslations("Products");
  const locale = useLocale();
  const { avg, count, histogram } = reviews.summary;

  return (
    <section className="mt-14 lg:mt-16">
      <h2 className="mb-7 text-[26px] font-semibold tracking-[-.02em] text-ink">
        {t("reviewsTitle")}
      </h2>
      <div className="grid items-start gap-5 lg:grid-cols-[300px_1fr] lg:gap-[22px]">
        <div className="rounded-[18px] border border-[#E7EBF4] bg-white p-6">
          <div className="flex items-baseline gap-3">
            <span className="text-[40px] font-semibold leading-none tracking-[-.025em] text-ink">
              {avg.toFixed(1)}
            </span>
            <span className="text-sm text-ink-3">
              {count} {labels("reviews")}
            </span>
          </div>
          <div className="mt-5 flex flex-col gap-2">
            {[5, 4, 3, 2, 1].map((star) => (
              <div
                key={star}
                className="flex items-center gap-2.5 font-mono text-[11px] text-ink-3"
              >
                <span className="w-6">{star}★</span>
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line-soft">
                  <span
                    className="draw-bar block h-full rounded-full bg-accent"
                    style={{ width: `${(histogram[star - 1] / count) * 100}%` }}
                  />
                </span>
                <span className="w-5 text-right">{histogram[star - 1]}</span>
              </div>
            ))}
          </div>
        </div>
        <ul className="divide-y divide-[#F4F5F8] rounded-[18px] border border-[#E7EBF4] bg-white">
          {reviews.items.map((review) => (
            <li key={review.id} className="px-5 py-5 sm:px-6">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <Stars rating={review.rating} />
                {review.customerDisplayName && (
                  <span className="text-sm font-semibold text-ink">
                    {review.customerDisplayName}
                  </span>
                )}
                {review.verifiedPurchase && (
                  <span className="rounded-md bg-ok/10 px-2 py-0.5 text-[11px] font-semibold text-ok">
                    {t("verifiedPurchase")}
                  </span>
                )}
                <span className="font-mono text-[11px] text-[#9AA3B2]">
                  {shopDate(review.createdAt, locale)}
                </span>
              </div>
              {review.title && (
                <p className="mt-2.5 text-[15px] font-semibold text-ink">
                  {review.title}
                </p>
              )}
              {review.body && (
                <p className="mt-2 whitespace-pre-line break-words text-[14.5px] leading-[1.6] text-[#3F4754]">
                  {review.body}
                </p>
              )}
              {review.imageUrls.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2.5">
                  {review.imageUrls.map((url) => (
                    <a
                      key={url}
                      href={url}
                      target="_blank"
                      rel="noopener"
                      className="relative h-[76px] w-[76px] overflow-hidden rounded-[14px] border border-[#E7EBF4]"
                    >
                      <ShopImage
                        src={url}
                        alt={t("reviewsTitle")}
                        sizes="76px"
                        className="object-cover"
                      />
                    </a>
                  ))}
                </div>
              )}
              {review.staffReply && (
                <div className="mt-3 rounded-[12px] bg-accent/5 px-4 py-3 text-sm leading-[1.6] text-[#3F4754]">
                  <p className="font-semibold text-ink">
                    {t("shopReply", { shop: shopName })}
                  </p>
                  <p className="mt-1 whitespace-pre-line">
                    {review.staffReply.body}
                  </p>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
