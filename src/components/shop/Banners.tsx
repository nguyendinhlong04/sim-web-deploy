import { useLocale } from "next-intl";
import BannerCarousel from "./BannerCarousel";
import ShopImage from "./ShopImage";
import { productPath } from "@/lib/format";
import { GET_APP_URL, type Banner, type ProductCardData } from "@/lib/simcard";

type Props = { banners: Banner[]; products: ProductCardData[] };

/** Promotions staff manage in SimCard; the same ones the app shows. */
export default function Banners({ banners, products }: Props) {
  const locale = useLocale();

  /** Where a banner leads on the web; app-only screens open the app. */
  function hrefOf({ targetType, targetValue }: Banner): string | null {
    if (!targetType || !targetValue) return null;
    if (targetType === "category") return `/${locale}/san-pham/${targetValue}`;
    if (targetType === "url") return targetValue;
    const product =
      targetType === "product" &&
      products.find((p) => String(p.id) === targetValue);
    return product ? productPath(locale, product) : GET_APP_URL;
  }

  return (
    <BannerCarousel labels={banners.map((banner) => banner.title)}>
      {banners.map((banner) => {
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
            className="relative flex min-h-[210px] lg:min-h-[260px] w-full shrink-0 snap-start flex-col justify-end overflow-hidden rounded-[22px] bg-[#0B0F1A] p-6 sm:w-[calc(50%-11px)] sm:p-[30px]"
          >
            {banner.imageUrl ? (
              <>
                <ShopImage
                  src={banner.imageUrl}
                  alt=""
                  sizes="(max-width: 640px) 100vw, 560px"
                  className="object-cover object-top"
                />
                <span className="absolute inset-0 bg-gradient-to-t from-[#0B0F1A]/90 via-[#0B0F1A]/55 to-[#0B0F1A]/20" />
              </>
            ) : (
              <span className="absolute -right-10 -top-[60px] h-[240px] w-[240px] rounded-full bg-[radial-gradient(circle,#6286ED_0%,transparent_68%)] opacity-[.4]" />
            )}
            <span className="relative">
              {banner.tag && (
                <span className="block font-mono text-[10.5px] uppercase tracking-[.08em] text-[#A9BEF7]">
                  {banner.tag}
                </span>
              )}
              <span className="mt-2.5 block text-balance text-[21px] font-semibold leading-[1.25] tracking-[-.02em] text-white sm:text-2xl">
                {banner.title}
              </span>
              {banner.subtitle && (
                <span className="mt-2 block text-sm leading-[1.55] text-[#D3D9E5]">
                  {banner.subtitle}
                </span>
              )}
              {href && banner.cta && (
                <span className="mt-4 inline-block rounded-[11px] bg-white px-4 py-2.5 text-[13.5px] font-semibold text-[#0B0F1A]">
                  {banner.cta} →
                </span>
              )}
            </span>
          </Box>
        );
      })}
    </BannerCarousel>
  );
}
