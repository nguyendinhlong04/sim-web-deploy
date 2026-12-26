import { ANDROID_PACKAGE } from "@/lib/app-links";

export const dynamic = "force-static";

/**
 * Lets Android open links to this site straight in the customer app. The value
 * is the SHA-256 of the key Google Play signs the app with (Play Console, App
 * integrity). Without it Android keeps opening the links in the browser.
 */
const FINGERPRINTS = (process.env.ANDROID_CERT_SHA256 ?? "")
  .split(",")
  .map((value) => value.trim().toUpperCase())
  .filter((value) => /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(value));

export function GET() {
  return Response.json(
    FINGERPRINTS.length === 0
      ? []
      : [
          {
            relation: ["delegate_permission/common.handle_all_urls"],
            target: {
              namespace: "android_app",
              package_name: ANDROID_PACKAGE,
              sha256_cert_fingerprints: FINGERPRINTS,
            },
          },
        ],
  );
}
