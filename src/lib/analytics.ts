/** Google Analytics 4 property, e.g. "G-ABC123". Nothing is loaded without it. */
export const GA_ID = /^G-[A-Z0-9]+$/.test(process.env.NEXT_PUBLIC_GA_ID ?? "")
  ? process.env.NEXT_PUBLIC_GA_ID
  : undefined;

type Tagged = Window & { gtag?: (...args: unknown[]) => void };

/** Counts a click. Never send anything a visitor typed. */
export function track(
  event: "order_click" | "store_click" | "chat_click" | "open_app_click",
  params: Record<string, string | number | null | undefined>,
) {
  (window as Tagged).gtag?.("event", event, params);
}
