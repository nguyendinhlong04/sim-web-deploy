import Script from "next/script";
import { GA_ID } from "@/lib/analytics";

/** Page views, including moves between pages, are counted by the GA script. */
export default function Analytics() {
  if (!GA_ID) return null;
  return (
    <>
      <Script id="ga" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag("js",new Date());gtag("config","${GA_ID}");`}
      </Script>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
        strategy="afterInteractive"
      />
    </>
  );
}
