"use client";

import { Facebook, Twitter, Link2, Check } from "lucide-react";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { absoluteUrl } from "@/lib/seo";

type ShareButtonsProps = {
  url: string;
  title: string;
};

export default function ShareButtons({ url, title }: ShareButtonsProps) {
  const t = useTranslations("Comments");
  const [copied, setCopied] = useState(false);

  // The same on the server and in the browser: React keeps the server's link.
  const fullUrl = absoluteUrl(url);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="flex items-center gap-2">
      <a
        href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(fullUrl)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E2E5EA] bg-white text-ink-2 transition-colors hover:border-ink hover:text-ink"
        title={t("shareOnFacebook")}
      >
        <Facebook size={15} strokeWidth={1.7} />
      </a>
      <a
        href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(fullUrl)}&text=${encodeURIComponent(title)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E2E5EA] bg-white text-ink-2 transition-colors hover:border-ink hover:text-ink"
        title={t("shareOnX")}
      >
        <Twitter size={15} strokeWidth={1.7} />
      </a>
      <button
        onClick={copyLink}
        className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E2E5EA] bg-white text-ink-2 transition-colors hover:border-ink hover:text-ink"
        title={t("copyLink")}
      >
        {copied ? (
          <Check size={15} strokeWidth={1.7} className="draw-check text-ok" />
        ) : (
          <Link2 size={15} strokeWidth={1.7} />
        )}
      </button>
    </div>
  );
}
