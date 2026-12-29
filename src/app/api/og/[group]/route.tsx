import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { defaultLocale } from "@/i18n/routing";
import { SITE_URL } from "@/lib/seo";
import { getCompany, getProducts, type ProductCardData } from "@/lib/simcard";

export const dynamic = "force-dynamic";

const HOME_CATEGORIES = ["pocket_wifi", "home_wifi", "phone"];

/** The picture shown when a page is shared: logo and up to 3 products. */
export async function GET(_request: Request, props: { params: Promise<{ group: string }> }) {
  const { group } = await props.params;
  const [company, products] = await Promise.all([
    getCompany(),
    getProducts(defaultLocale),
  ]);
  const withPhoto = products.filter((p) => p.imageUrl);
  const chosen =
    group === "home"
      ? HOME_CATEGORIES.map((key) =>
          withPhoto.find((p) => p.categoryKey === key),
        )
      : withPhoto.filter((p) => p.categoryKey === group).slice(0, 3);
  if (group !== "home" && !products.some((p) => p.categoryKey === group)) {
    return new Response(null, { status: 404 });
  }

  const [font, logo, ...photos] = await Promise.all([
    readFile(
      join(
        process.cwd(),
        "node_modules/geist/dist/fonts/geist-sans/Geist-SemiBold.ttf",
      ),
    ),
    company.logoUrl && picture(company.logoUrl, 120),
    ...chosen
      .filter((p): p is ProductCardData => p !== undefined)
      .map((p) => picture(p.imageUrl!, 300)),
  ]);
  const shown = photos.filter((p) => p !== null);

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        gap: 48,
        padding: "0 72px",
        background: "#F3F6FE",
        color: "#101B33",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
        {logo && <img src={logo} width={120} height={120} alt="" />}
        <div style={{ display: "flex", flexDirection: "column" }}>
          <span style={{ fontSize: 68, letterSpacing: "-0.03em" }}>
            {company.name}
          </span>
          <span style={{ fontSize: 30, color: "#1E63D0" }}>
            {new URL(SITE_URL).host.replace(/^www\./, "")}
          </span>
        </div>
      </div>
      {shown.length > 0 && (
        <div style={{ display: "flex", gap: 28 }}>
          {shown.map((src) => (
            <div
              key={src}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 333,
                height: 320,
                borderRadius: 28,
                background: "#FFFFFF",
              }}
            >
              <img src={src} width={300} height={300} alt="" />
            </div>
          ))}
        </div>
      )}
    </div>,
    {
      width: 1200,
      height: 630,
      fonts: [{ name: "Geist", data: font, weight: 600 }],
      headers: {
        "Cache-Control":
          "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
      },
    },
  );
}

/** PNG data URL; the image renderer cannot read WebP. Null if unavailable. */
async function picture(url: string, size: number): Promise<string | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8_000) });
    if (!res.ok) return null;
    const png = await sharp(await res.arrayBuffer())
      .rotate()
      .resize(size, size, { fit: "contain", background: "#FFFFFF00" })
      .png()
      .toBuffer();
    return `data:image/png;base64,${png.toString("base64")}`;
  } catch {
    return null;
  }
}
