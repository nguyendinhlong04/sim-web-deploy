import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";

// Resizes SimCard photos for next/image. Vercel's own optimizer has a monthly
// quota and answers 402 once it is used up; this route's results are kept by
// the CDN, so each size of a photo is made about once.
const SOURCE = "https://storage.googleapis.com/sim-app-files-2025-09-14/";
const WIDTHS = [32, 64, 96, 128, 256, 384, 640, 828, 1200, 1920];

export async function GET(request: NextRequest) {
  const src = request.nextUrl.searchParams.get("src") ?? "";
  const width = Number(request.nextUrl.searchParams.get("w"));
  if (!isPhoto(src) || !WIDTHS.includes(width)) {
    return NextResponse.json({ code: "not_found" }, { status: 404 });
  }

  try {
    const res = await fetch(src, {
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const image = await sharp(await res.arrayBuffer())
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 75 })
      .toBuffer();
    return new NextResponse(new Uint8Array(image), {
      headers: {
        "Content-Type": "image/webp",
        // A new upload gets a new address, so a photo never changes.
        "Cache-Control":
          "public, max-age=31536000, s-maxage=31536000, immutable",
      },
    });
  } catch {
    // ShopImage then loads the original file.
    return NextResponse.json(
      { code: "unavailable" },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}

/** Only files in SimCard's public bucket, whatever the address tries. */
function isPhoto(src: string) {
  try {
    return new URL(src).href.startsWith(SOURCE);
  } catch {
    return false;
  }
}
