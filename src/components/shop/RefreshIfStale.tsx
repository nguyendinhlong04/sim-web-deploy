"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

const MAX_AGE_MS = 5 * 60_000;
const REGENERATE_MS = 3_000;

/**
 * A cached page is served once more after it expires while a new one is built,
 * so on a quiet page the first visitor could see an old price. When that
 * happens, fetch the rebuilt page.
 */
export default function RefreshIfStale({ renderedAt }: { renderedAt: number }) {
  const router = useRouter();
  useEffect(() => {
    if (Date.now() - renderedAt < MAX_AGE_MS) return;
    const timer = setTimeout(() => router.refresh(), REGENERATE_MS);
    return () => clearTimeout(timer);
  }, [renderedAt, router]);
  return null;
}
