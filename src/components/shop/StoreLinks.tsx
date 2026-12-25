"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { GET_APP_URL, type Company } from "@/lib/simcard";

const StoreUrls = createContext<Company["storeUrls"]>({
  ios: null,
  android: null,
});

type ProviderProps = { value: Company["storeUrls"]; children: ReactNode };

// A wrapper, because a server component cannot render a context directly.
export function StoreUrlsProvider({ value, children }: ProviderProps) {
  return <StoreUrls.Provider value={value}>{children}</StoreUrls.Provider>;
}

export type Store = { name: string; url: string };

/**
 * The app store for the visitor's phone. `phoneUrl` is null on a computer,
 * where the visitor has to pick from `stores`.
 */
export function useAppStore(): { phoneUrl: string | null; stores: Store[] } {
  const urls = useContext(StoreUrls);
  const [os, setOs] = useState<"ios" | "android" | null>(null);

  useEffect(() => {
    const { userAgent, maxTouchPoints } = navigator;
    if (/android/i.test(userAgent)) setOs("android");
    // iPads report themselves as a Mac, but no Mac has a touch screen.
    else if (
      /iphone|ipad|ipod/i.test(userAgent) ||
      (/macintosh/i.test(userAgent) && maxTouchPoints > 1)
    )
      setOs("ios");
  }, []);

  const stores: Store[] = [];
  if (urls.ios) stores.push({ name: "App Store", url: urls.ios });
  if (urls.android) stores.push({ name: "Google Play", url: urls.android });
  return { phoneUrl: os && (urls[os] ?? GET_APP_URL), stores };
}
