import type { Theme } from "./theme";
/**
 * Everything the public site shows comes from the SimCard API that also feeds
 * the SKY MOBILE customer app (contract: SimCard repo,
 * docs/mobile-app/API-CONTRACT.md). Prices, promotions, stock and company
 * details are decided by that server; show its fields as they are and never
 * recompute or hard-code them here.
 */
export const SIMCARD_URL = (
  process.env.NEXT_PUBLIC_SIMCARD_API_URL || "https://skymobile.vn"
).replace(/\/+$/, "");

/** Opens the right store on a phone and shows a QR code on a computer. */
export const GET_APP_URL = `${SIMCARD_URL}/get-app`;

/**
 * The API lists rental plans only for app versions that can sign the rental
 * contract. Visitors here install the newest app before they rent.
 */
export const SIMCARD_HEADERS = { "X-App-Version": "99.0.0" };

/**
 * That version also unlocks eSIMs, which this site does not sell yet: leave
 * them out when staff open them to everyone.
 */
export function withoutEsim<T extends { simTypes?: string[] }>(items: T[]) {
  return items.filter(
    ({ simTypes }) => !simTypes?.length || simTypes.includes("physical"),
  );
}

export type Flash = {
  id: number;
  target: "selling" | "billing" | "gift";
  endsAt: string;
  soldPercent: number | null;
  billingMonths: number | null;
  gift: {
    type: "cash" | "product";
    amount: number | null;
    productName: string | null;
  } | null;
};

type PriceUnit = "month" | "once" | "none";

export type ProductCardData = {
  id: number;
  name: string;
  categoryKey: string;
  brand: string | null;
  imageUrl: string | null;
  price: number;
  originalPrice: number | null;
  priceUnit: PriceUnit;
  badges: string[];
  ratingAvg: number | null;
  ratingCount: number | null;
  flash: Flash | null;
  planSummary: {
    count: number;
    prepaidFrom: number | null;
    maxSaving: number | null;
    /** Lowest monthly rent; null when it cannot be rented. */
    rentalFrom: number | null;
  } | null;
  promotion: string | null;
  /** null = the shop does not check stock for this product. */
  inStock: boolean | null;
  simType?: "physical" | "esim" | null;
  simTypes?: string[];
  /** Flash-sale price of a monthly product, paid on delivery. */
  flashFirstPayment?: { price: number; originalPrice: number | null };
};

export type PlanOption = {
  productId: number;
  label: string | null;
  price: number;
  originalPrice: number | null;
  priceUnit: PriceUnit;
  firstMonthFee: number | null;
  firstMonthFeeOriginal: number | null;
  nextBillingDate: string | null;
  /** Prepaid plans: how many months the price covers. */
  months: number | null;
  compareTotal: number | null;
  saving: number | null;
  returnSupport: string | null;
  flash: Flash | null;
  inStock: boolean | null;
  simType?: "physical" | "esim" | null;
  requiresDocuments: boolean;
  /** Set when this plan is renting the device, not buying it. */
  rental: Rental | null;
};

export type Rental = {
  /** null = no fixed term. */
  minMonths: number | null;
  /** Paid once when the renter stops before the term ends. */
  cancelFee: number | null;
};

/** The rental contract before the renter's details are filled in. */
export type RentalContract = {
  title: string;
  company: { name: string; brand: string | null };
  device: { name: string };
  terms: {
    monthlyFee: number;
    firstPayment: number;
    billingDay: number | null;
    firstBillingDate: string | null;
    minMonths: number | null;
    minEndDate: string | null;
    cancelFee: number | null;
    trialDays: number;
  };
  mustKnow: string[];
  body: ContractBlock[];
  /** The Japanese text, which is the binding one. */
  bodyJa: ContractBlock[];
};

export type ContractBlock = { type: string; text: string | null };

export type HikariCell = {
  adminFee: number | null;
  installVisit: number | null;
  contractMonths: number | null;
  cancelFee: number | null;
  deviceFee: number | null;
  /** 0 = free, null = not stated. */
  routerRent: number | null;
  openingTimeText: string | null;
};

export type Hikari = {
  housingTypes: string[];
  speeds: string[];
  monthly: number[][];
  productIds: number[][];
  benefits: string[];
  cells: HikariCell[][];
};

export type ProductDetailData = Omit<ProductCardData, "planSummary"> & {
  description: string | null;
  images: { url: string; kind: "image" | "video"; alt: string | null }[];
  firstMonthFee: number | null;
  firstMonthFeeOriginal: number | null;
  nextBillingDate: string | null;
  planOptions: PlanOption[];
  specs: { key: string; label: string; value: string; unit: string | null }[];
  activationSteps: string[];
  perks: string[];
  policies: { kind: string; title: string | null; content: string }[];
  promotions: { type: string; title: string; subtitle: string | null }[];
  requiresDocuments: boolean;
  hikari: Hikari | null;
  electricity: { allowMoveIn: boolean; allowSwitch: boolean } | null;
};

export type Category = { key: string; name: string; productCount: number };

export type Banner = {
  id: number;
  tag: string | null;
  title: string;
  subtitle: string | null;
  cta: string | null;
  imageUrl: string | null;
  targetType: string | null;
  targetValue: string | null;
};

export type FlashSale = {
  id: number;
  productId: number;
  name: string;
  categoryKey: string;
  imageUrl: string | null;
  price: number;
  originalPrice: number | null;
  priceUnit: PriceUnit;
  flash: Flash;
};

export type Home = {
  banners: Banner[];
  categories: Category[];
  featured: ProductCardData[];
  flashSales: FlashSale[];
};

export type NewsCard = {
  id: number;
  slug: string;
  category: string;
  categoryName: string | null;
  title: string;
  summary: string | null;
  coverUrl: string | null;
  readTimeMin: number | null;
  publishedAt: string;
};

export type NewsArticle = NewsCard & {
  body: {
    type: string;
    text: string | null;
    url: string | null;
    caption: string | null;
  }[];
};

export type ShopEvent = {
  id: number;
  title: string;
  subtitle: string | null;
  coverUrl: string | null;
  startsAt: string;
  endsAt: string | null;
  locationName: string | null;
  feeJpy: number;
};

export type ShopEventDetail = ShopEvent & {
  capacity: number;
  slotsLeft: number;
  status: "open" | "soon" | "full" | "closed" | "cancelled";
  about: string[];
  agenda: { time: string; text: string }[];
  prizes: { rank: string; value: string }[];
};

/** Company details staff edit in SimCard ("Nội dung app"), shared with the app. */
export type Company = {
  name: string;
  logoUrl: string | null;
  address: string | null;
  hotline: string | null;
  email: string | null;
  storeUrls: { ios: string | null; android: string | null };
  links: { label: string; url: string }[];
  /** App features staff have switched on or off, by flag name. */
  features: Record<string, boolean>;
  /** Seasonal decorations running now or starting soon. */
  themes: Theme[];
};

export type Reviews = {
  items: {
    id: number;
    rating: number;
    title: string | null;
    body: string | null;
    imageUrls: string[];
    customerDisplayName: string | null;
    verifiedPurchase: boolean;
    createdAt: string;
    staffReply: { body: string; createdAt: string } | null;
  }[];
  summary: {
    avg: number;
    count: number;
    /** Number of reviews with 1, 2, 3, 4 and 5 stars. */
    histogram: number[];
  };
};

export type Faq = { id: number; question: string; answer: string };

/** The API speaks the app's 8 languages; Hindi readers get English. */
export function apiLang(locale: string): string {
  return locale === "hi" ? "en" : locale;
}

/**
 * Returns null on 404 and `nullStatuses`. Any other failure throws, so a page being regenerated
 * keeps its last good version instead of caching an empty one.
 */
async function get<T>(
  path: string,
  params: Record<string, string>,
  revalidate = 60,
  nullStatuses: number[] = [],
): Promise<T | null> {
  const base = path.startsWith("/api/") ? "" : "/api/app";
  const url = `${SIMCARD_URL}${base}${path}?${new URLSearchParams(params)}`;
  const request = () =>
    fetch(url, {
      headers: SIMCARD_HEADERS,
      next: { revalidate },
      signal: AbortSignal.timeout(8_000),
    });
  // One retry: a single stalled connection should not become an error page.
  let res = await request().catch(request);
  // The whole site shares one allowance (120 calls a minute, 20 back every 10
  // seconds). A crawler can use it up: wait for the refill, not an error page.
  for (let tries = 0; res.status === 429 && tries < 3; tries++) {
    await new Promise((done) => setTimeout(done, 5_000 + Math.random() * 6_000));
    res = await request().catch(request);
  }
  if (res.status === 404 || nullStatuses.includes(res.status)) return null;
  if (!res.ok) throw new Error(`SimCard API ${res.status}: ${path}`);
  return res.json() as Promise<T>;
}

async function getRequired<T>(...args: Parameters<typeof get>): Promise<T> {
  const data = await get<T>(...args);
  if (data === null) throw new Error(`SimCard API 404: ${args[0]}`);
  return data;
}

export async function getHome(locale: string) {
  const home = await getRequired<Home>("/home", { lang: apiLang(locale) });
  return { ...home, featured: withoutEsim(home.featured) };
}

export function getCategories(locale: string) {
  return getRequired<Category[]>("/catalog/categories", {
    lang: apiLang(locale),
  });
}

export async function getProducts(locale: string, category = "all") {
  const { flashSales } = await getHome(locale);
  const items: ProductCardData[] = [];
  for (let page = 1; ; page++) {
    const res = await getRequired<{
      items: ProductCardData[];
      hasMore: boolean;
    }>("/catalog/products", {
      lang: apiLang(locale),
      category,
      page: String(page),
      size: "50",
    });
    items.push(...res.items);
    if (!res.hasMore) break;
  }
  return withoutEsim(items).map((product) => {
    // The product list says a flash sale is on, but not its price.
    const sale = flashSales.find((s) => s.productId === product.id);
    return sale && product.priceUnit === "month" && sale.priceUnit === "once"
      ? {
          ...product,
          flashFirstPayment: {
            price: sale.price,
            originalPrice: sale.originalPrice,
          },
        }
      : product;
  });
}

export async function getProduct(locale: string, id: string, revalidate = 60) {
  const product = await get<ProductDetailData>(
    `/catalog/products/${id}`,
    { lang: apiLang(locale) },
    revalidate,
  );
  if (!product || product.simType === "esim") return null;
  return {
    ...product,
    planOptions: product.planOptions.filter((p) => p.simType !== "esim"),
  };
}

/** Null when the product is not for rent. */
export function getRentalContract(locale: string, id: string) {
  return get<RentalContract>(
    `/rentals/products/${id}/contract`,
    { lang: apiLang(locale) },
    300,
    [409],
  );
}

/** Approved reviews; null when staff have turned reviews off in the app. */
export function getReviews(locale: string, productId: number) {
  return get<Reviews>(
    `/products/${productId}/reviews`,
    { lang: apiLang(locale), size: "20" },
    300,
    [403],
  );
}

export async function getNews(locale: string): Promise<NewsCard[]> {
  const res = await getRequired<{ lead: NewsCard | null; latest: NewsCard[] }>(
    "/news",
    { lang: apiLang(locale), size: "50" },
    300,
  );
  return res.lead ? [res.lead, ...res.latest] : res.latest;
}

export function getArticle(locale: string, slug: string) {
  return get<NewsArticle>(
    `/news/${encodeURIComponent(slug)}`,
    { lang: apiLang(locale) },
    300,
  );
}

export async function getEvents(locale: string) {
  const res = await getRequired<{ items: ShopEvent[] }>(
    "/events",
    { lang: apiLang(locale) },
    300,
  );
  return res.items;
}

export type SpinGift = { lang: string; title: string; description: string };

const giftUrl = (code: string) =>
  `${SIMCARD_URL}/qua/${encodeURIComponent(code)}`;

/** Lucky-spin gift a customer shared. Null when the shop cancelled it. */
export async function getSpinGift(code: string): Promise<SpinGift | null> {
  const res = await fetch(`${giftUrl(code)}.json`, {
    next: { revalidate: 300 },
    signal: AbortSignal.timeout(8_000),
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`SimCard gift responded ${res.status}`);
  return res.json();
}

/** Its share picture (1200 × 630), drawn by SimCard. */
export const spinGiftImage = (code: string) => `${giftUrl(code)}.jpg`;

/** Null when the event does not exist or events are switched off in the app. */
export function getEvent(locale: string, id: string) {
  return get<ShopEventDetail>(
    `/events/${encodeURIComponent(id)}`,
    { lang: apiLang(locale) },
    300,
    [403],
  );
}

export type Job = {
  id: number;
  workCountry: string;
  employmentType: "full_time" | "contract" | "part_time";
  japaneseLevel: "none" | "n5" | "n4" | "n3" | "n2" | "n1";
  headcount: number | null;
  /** Last day to apply in Japan, yyyy-MM-dd. */
  deadline: string | null;
  /** The form must ask for nationality and residence status. */
  askResidence: boolean;
  /** Text staff wrote, by field name. The list has title, location and salary. */
  text: Record<string, string | null>;
};

/** Open jobs. Empty when the SimCard server does not have recruitment yet. */
export async function getJobs(locale: string): Promise<Job[]> {
  const res = await get<{ items: Job[] }>("/api/public/recruit/jobs", {
    lang: apiLang(locale),
  });
  return res?.items ?? [];
}

/** Null once the job no longer takes applications. */
export async function getJob(locale: string, id: string): Promise<Job | null> {
  if (!/^\d{1,9}$/.test(id)) return null;
  return get<Job>(`/api/public/recruit/jobs/${id}`, { lang: apiLang(locale) });
}

export function getContentPage(locale: string, slug: string) {
  return get<{ title: string; body: string; updatedAt: string | null }>(
    `/content/${slug}`,
    { lang: apiLang(locale) },
    300,
  );
}

export async function getFaqs(locale: string) {
  const res = await getRequired<{ faqs: Faq[] }>(
    "/support",
    { lang: apiLang(locale) },
    300,
  );
  return res.faqs;
}

const CONTACT_LABELS: Record<string, string> = {
  messengerUrl: "Messenger",
  zaloUrl: "Zalo",
  lineUrl: "LINE",
  instagramUrl: "Instagram",
  whatsappUrl: "WhatsApp",
  tiktokUrl: "TikTok",
  xUrl: "X",
};

export async function getCompany(): Promise<Company> {
  // Company details are the same in every language, and this endpoint has the
  // tightest rate limit, so all pages share one cached request.
  const res = await getRequired<{
    brand: { name: string; logoUrl: string | null };
    companyAddress: string | null;
    hotline: { number: string | null } | null;
    supportEmail: string | null;
    storeUrls: Company["storeUrls"];
    contacts: Record<string, string | null>;
    features: Record<string, boolean>;
    themes?: Theme[] | null;
  }>("/public/bootstrap", { lang: "ja" });

  return {
    name: res.brand.name,
    logoUrl: res.brand.logoUrl,
    address: res.companyAddress,
    hotline: res.hotline?.number ?? null,
    email: res.supportEmail,
    storeUrls: res.storeUrls,
    features: res.features,
    themes: res.themes ?? [],
    links: Object.entries(CONTACT_LABELS).flatMap(([key, label]) => {
      const url = res.contacts[key];
      return url ? [{ label, url }] : [];
    }),
  };
}
