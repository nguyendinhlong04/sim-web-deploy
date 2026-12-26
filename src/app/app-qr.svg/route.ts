import { renderSVG } from "uqr";
import { GET_APP_URL } from "@/lib/simcard";

export const dynamic = "force-static";

/** QR code that opens the visitor's app store when scanned with a phone. */
export function GET() {
  return new Response(renderSVG(GET_APP_URL, { border: 2 }), {
    headers: { "Content-Type": "image/svg+xml" },
  });
}
