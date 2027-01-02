"use client";

import { useState } from "react";
import { useLocale } from "next-intl";
import { usePathname, useRouter } from "next/navigation";

const LANGS: { code: string; label: string; name: string }[] = [
  { code: "vi", label: "VI", name: "Tiếng Việt" },
  { code: "en", label: "EN", name: "English" },
  { code: "ja", label: "JA", name: "日本語" },
  { code: "fil", label: "FIL", name: "Filipino" },
  { code: "hi", label: "HI", name: "हिन्दी" },
  { code: "id", label: "ID", name: "Indonesia" },
  { code: "my", label: "MY", name: "မြန်မာ" },
  { code: "pt", label: "PT", name: "Português" },
  { code: "th", label: "TH", name: "ไทย" },
];

function Flag({ code }: { code: string }) {
  const flags: Record<string, React.ReactNode> = {
    vi: (
      <>
        <rect width="30" height="20" fill="#DA251D" />
        <path
          d="M15 4.2l1.76 5.41h5.69l-4.6 3.35 1.76 5.42L15 15.99l-4.6 3.4 1.76-5.42-4.6-3.35h5.69z"
          fill="#FFFF00"
        />
      </>
    ),
    en: (
      <>
        <rect width="30" height="20" fill="#B22234" />
        <g fill="#fff">
          <rect y="1.54" width="30" height="1.54" />
          <rect y="4.62" width="30" height="1.54" />
          <rect y="7.69" width="30" height="1.54" />
          <rect y="10.77" width="30" height="1.54" />
          <rect y="13.85" width="30" height="1.54" />
          <rect y="16.92" width="30" height="1.54" />
        </g>
        <rect width="12" height="10.77" fill="#3C3B6E" />
      </>
    ),
    ja: (
      <>
        <rect width="30" height="20" fill="#fff" />
        <circle cx="15" cy="10" r="6" fill="#BC002D" />
      </>
    ),
    fil: (
      <>
        <rect width="30" height="10" fill="#0038A8" />
        <rect y="10" width="30" height="10" fill="#CE1126" />
        <path d="M0 0L13 10L0 20Z" fill="#fff" />
        <circle cx="3.6" cy="10" r="1.8" fill="#FCD116" />
      </>
    ),
    hi: (
      <>
        <rect width="30" height="6.67" fill="#FF9933" />
        <rect y="6.67" width="30" height="6.66" fill="#fff" />
        <rect y="13.33" width="30" height="6.67" fill="#138808" />
        <circle
          cx="15"
          cy="10"
          r="2.5"
          fill="none"
          stroke="#000080"
          strokeWidth="0.7"
        />
      </>
    ),
    id: (
      <>
        <rect width="30" height="10" fill="#CE1126" />
        <rect y="10" width="30" height="10" fill="#fff" />
      </>
    ),
    my: (
      <>
        <rect width="30" height="6.67" fill="#FECB00" />
        <rect y="6.67" width="30" height="6.66" fill="#34B233" />
        <rect y="13.33" width="30" height="6.67" fill="#EA2839" />
        <path
          d="M15 5l1.32 4.06h4.27l-3.45 2.51 1.32 4.06L15 13.18l-3.46 2.51 1.32-4.06-3.45-2.51h4.27z"
          fill="#fff"
        />
      </>
    ),
    pt: (
      <>
        <rect width="30" height="20" fill="#009C3B" />
        <path d="M15 2.6L27.4 10L15 17.4L2.6 10Z" fill="#FFDF00" />
        <circle cx="15" cy="10" r="4" fill="#002776" />
      </>
    ),
    th: (
      <>
        <rect width="30" height="20" fill="#A51931" />
        <rect y="3.33" width="30" height="13.34" fill="#fff" />
        <rect y="6.67" width="30" height="6.66" fill="#2D2A4A" />
      </>
    ),
  };

  return (
    <svg
      viewBox="0 0 30 20"
      width={22}
      height={15}
      className="block rounded-[2px] shadow-[0_0_0_1px_rgba(16,24,40,.12)]"
      aria-hidden
    >
      {flags[code] || flags.vi}
    </svg>
  );
}

export default function LanguageSwitcher() {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const handleChange = (nextLocale: string) => {
    setOpen(false);
    if (!pathname) {
      router.push(`/${nextLocale}`);
      return;
    }

    const segments = pathname.split("/");
    if (segments.length > 1) {
      segments[1] = nextLocale;
      router.push(segments.join("/"));
      return;
    }

    router.push(`/${nextLocale}`);
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="inline-flex items-center gap-[7px] rounded-[11px] border border-[#E2E5EA] bg-white px-3 py-2 font-mono text-[12.5px] font-semibold text-ink transition-colors hover:border-ink"
      >
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#5B6883"
          strokeWidth="1.7"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18" />
          <path d="M12 3c2.6 2.6 2.6 15.4 0 18M12 3c-2.6 2.6-2.6 15.4 0 18" />
        </svg>
        <Flag code={locale} />
        <span className="hidden sm:inline">{locale.toUpperCase()}</span>
        <svg
          width="13"
          height="13"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#9AA3B2"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-[55]"
            onClick={() => setOpen(false)}
          />
          <div className="pop absolute right-0 top-[calc(100%+8px)] origin-top-right z-[60] w-[212px] rounded-[14px] border border-line bg-white p-1.5 shadow-[0_22px_48px_-20px_rgba(16,24,40,.34)]">
            {LANGS.map((lang) =>
              lang.code === locale ? (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => handleChange(lang.code)}
                  className="flex w-full items-center gap-2.5 rounded-[9px] bg-accent/[.07] px-[11px] py-[9px] text-left text-[13.5px] font-semibold text-accent"
                >
                  <Flag code={lang.code} />
                  <span className="flex-1">{lang.name}</span>
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M5 12l4 4 10-11" />
                  </svg>
                </button>
              ) : (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => handleChange(lang.code)}
                  className="flex w-full items-center gap-2.5 rounded-[9px] px-[11px] py-[9px] text-left text-[13.5px] font-medium text-[#3F4754] transition-colors hover:bg-[#F7F8FA]"
                >
                  <Flag code={lang.code} />
                  <span className="flex-1">{lang.name}</span>
                </button>
              ),
            )}
          </div>
        </>
      )}
    </div>
  );
}
