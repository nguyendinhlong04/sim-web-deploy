import { getTranslations } from "next-intl/server";
import { locales } from "@/i18n/routing";
import { calendarDay, eventTime, yen } from "@/lib/format";
import { drawShareCard, type ShareCard } from "@/lib/share-card";
import {
  apiLang,
  getArticle,
  getCategories,
  getCompany,
  getEvent,
  getProduct,
} from "@/lib/simcard";

export const dynamic = "force-dynamic";

type Params = { kind: string; locale: string; id: string };
type Content = Omit<ShareCard, "shopName" | "logo" | "photo"> & {
  photoUrl: string | null;
};

/** The picture Facebook, Zalo, LINE… show for a product, article or event. */
export async function GET(_request: Request, props: { params: Promise<Params> }) {
  const { kind, locale, id } = await props.params;
  if (!locales.includes(locale as (typeof locales)[number])) return notFound();
  // Text comes from SimCard in the app's 8 languages; Hindi readers get English.
  const content = await load(kind, apiLang(locale), id);
  if (!content) return notFound();

  const { photoUrl, ...card } = content;
  const company = await getCompany();
  const [logo, photo] = await Promise.all([
    download(company.logoUrl),
    download(photoUrl),
  ]);
  const image = await drawShareCard({
    ...card,
    shopName: company.name,
    logo,
    photo,
  });
  // A photo that could not be fetched now may be there in a minute.
  const complete = Boolean(logo) && (!photoUrl || Boolean(photo));
  return new Response(new Uint8Array(image), {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": complete
        ? "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800"
        : "public, max-age=0, s-maxage=60",
    },
  });
}

const notFound = () => new Response(null, { status: 404 });

async function load(
  kind: string,
  locale: string,
  id: string,
): Promise<Content | null> {
  if (kind === "product") {
    const [product, categories] = await Promise.all([
      /^\d{1,9}$/.test(id) ? getProduct(locale, id) : null,
      getCategories(locale),
    ]);
    if (!product) return null;
    const facts = ["capacity", "networkType", "storage"].flatMap((key) => {
      const spec = product.specs.find((s) => s.key === key);
      if (!spec || spec.value.length > 20) return [];
      const value = spec.unit ? `${spec.value} ${spec.unit}` : spec.value;
      return product.name.includes(value) ? [] : value;
    });
    return {
      title: product.name,
      subtitle: facts.join(" · "),
      tag: categories.find((c) => c.key === product.categoryKey)?.name,
      photoUrl: product.imageUrl,
      wholePhoto: ["laptop", "fixed_broadband"].includes(product.categoryKey),
    };
  }
  if (kind === "news") {
    const article = await getArticle(locale, id);
    return (
      article && {
        title: article.title,
        tag: article.categoryName,
        photoUrl: article.coverUrl,
      }
    );
  }
  if (kind === "event") {
    const [event, t] = await Promise.all([
      getEvent(locale, id),
      getTranslations({ locale, namespace: "Shop" }),
    ]);
    if (!event) return null;
    const fee = event.feeJpy === 0 ? t("free") : yen(event.feeJpy);
    const time = eventTime(event, locale);
    return {
      title: event.title,
      // The calendar page already shows the date.
      subtitle: [
        event.coverUrl ? time : time.slice(time.indexOf(":") - 2),
        event.locationName,
      ]
        .filter(Boolean)
        .join(" · "),
      tag: `${t("events")} · ${fee}`,
      photoUrl: event.coverUrl,
      day: event.coverUrl ? undefined : calendarDay(event.startsAt, locale),
    };
  }
  return null;
}

async function download(url: string | null): Promise<Buffer | null> {
  if (!url) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8_000) });
    return res.ok ? Buffer.from(await res.arrayBuffer()) : null;
  } catch {
    return null;
  }
}
