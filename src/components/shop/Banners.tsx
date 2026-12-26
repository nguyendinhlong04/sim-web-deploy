import { useLocale } from "next-intl";
import BannerCarousel from "./BannerCarousel";
import ShopImage from "./ShopImage";
import { categoryPath, productPath } from "@/lib/format";
import { GET_APP_URL, type Banner, type ProductCardData } from "@/lib/simcard";

/** The app's backgrounds for banners without a picture, in the same order. */
const BACKGROUNDS = [
  "linear-gradient(120deg,#1E63D0,#14337F)",
  "linear-gradient(120deg,#2BA8CF,#1E63D0)",
  "linear-gradient(120deg,#1FA971,#0E7A56)",
  "linear-gradient(120deg,#5B6EE6,#8A4FD8)",
];

type Props = { banners: Banner[]; products: ProductCardData[] };

/** Promotions staff manage in SimCard; the same ones the app shows. */
export default function Banners({ banners, products }: Props) {
  const locale = useLocale();

  /** Where a banner leads on the web; app-only screens open the app. */
  function hrefOf({ targetType, targetValue }: Banner): string | null {
    if (!targetType || !targetValue) return null;
    if (targetType === "category") return categoryPath(locale, targetValue);
    if (targetType === "url") return targetValue;
    const product =
      targetType === "product" &&
      products.find((p) => String(p.id) === targetValue);
    return product ? productPath(locale, product) : GET_APP_URL;
  }

  return (
    <BannerCarousel labels={banners.map((banner) => banner.title)}>
      {banners.map((banner, i) => {
        const href = hrefOf(banner);
        const external = href?.startsWith("http");
        const Box = href ? "a" : "div";
        return (
          <Box
            key={banner.id}
            {...(href && {
              href,
              ...(external && { target: "_blank", rel: "noopener" }),
            })}
            style={{ backgroundImage: BACKGROUNDS[i % BACKGROUNDS.length] }}
            className={`relative flex min-h-[180px] w-full shrink-0 snap-start flex-col items-start overflow-hidden rounded-[16px] px-[18px] py-5 sm:w-[calc(50%-8px)] sm:p-7 lg:min-h-[230px] ${banner.imageUrl ? "pr-[27%] sm:pr-[29%]" : ""}`}
          >
            {banner.imageUrl ? (
              // Staff pictures keep their subject on the right quarter.
              <ShopImage
                src={banner.imageUrl}
                alt=""
                sizes="(max-width: 640px) 100vw, 570px"
                className="object-cover object-[75%_0%]"
              />
            ) : (
              <>
                <span className="absolute -right-[34px] -top-[34px] h-[140px] w-[140px] rounded-full bg-white/[.08] lg:h-[200px] lg:w-[200px]" />
                <span className="absolute -bottom-[46px] right-[26px] h-[110px] w-[110px] rounded-full bg-white/[.16] lg:right-[60px] lg:h-[150px] lg:w-[150px]" />
              </>
            )}
            {banner.tag && (
              <span className="relative rounded-full bg-white/[.18] px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[.05em] text-white">
                {banner.tag}
              </span>
            )}
            <span className="relative mt-2.5 block max-w-[380px] text-balance text-[19px] font-bold leading-[1.3] text-white lg:text-[25px]">
              {banner.title}
            </span>
            {banner.subtitle && (
              <span className="relative mt-1.5 block max-w-[380px] text-[12.5px] leading-[1.45] text-white/90 lg:text-[14.5px]">
                {banner.subtitle}
              </span>
            )}
            {href && banner.cta && (
              <span className="relative mt-3.5 rounded-full bg-white px-4 py-2 text-[13px] font-bold text-accent lg:px-5 lg:py-2.5 lg:text-sm">
                {banner.cta}
              </span>
            )}
          </Box>
        );
      })}
    </BannerCarousel>
  );
}
