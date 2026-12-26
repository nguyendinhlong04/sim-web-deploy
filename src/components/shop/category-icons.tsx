import type { ReactNode, SVGProps } from "react";

const dot = { fill: "currentColor", stroke: "none" };

/** The customer app's category icons. */
const DRAWINGS: Record<string, ReactNode> = {
  sim: (
    <>
      <path d="M7 3.5h7l4.5 4.5v12a1.5 1.5 0 0 1-1.5 1.5H7a1.5 1.5 0 0 1-1.5-1.5v-15A1.5 1.5 0 0 1 7 3.5Z" />
      <rect x="9" y="11" width="6" height="5.5" rx="1" />
    </>
  ),
  pocket_wifi: (
    <>
      <path d="M5 10.5a10 10 0 0 1 14 0" />
      <path d="M8 13.8a6 6 0 0 1 8 0" />
      <circle cx="12" cy="17.6" r="1.5" {...dot} />
    </>
  ),
  fixed_broadband: (
    <>
      <rect x="4" y="13" width="16" height="6.5" rx="2" />
      <path d="M7.5 13V7.5" />
      <path d="M12 13V5" />
      <circle cx="8" cy="16.2" r="1" {...dot} />
    </>
  ),
  home_wifi: (
    <>
      <path d="M5 9.5a10 10 0 0 1 14 0" />
      <path d="M8 12.8a6 6 0 0 1 8 0" />
      <rect x="8" y="15.5" width="8" height="4.5" rx="1.5" />
    </>
  ),
  electricity: <path d="M13 2.5 5.5 13H11l-1 8.5L17.5 11H12l1-8.5Z" />,
  phone: (
    <>
      <rect x="7" y="3" width="10" height="18" rx="2.5" />
      <path d="M10.5 18h3" />
    </>
  ),
  tablet: (
    <>
      <rect x="4.5" y="3.5" width="15" height="17" rx="2" />
      <path d="M10.5 17.5h3" />
    </>
  ),
  laptop: (
    <>
      <rect x="5" y="5" width="14" height="10" rx="1.5" />
      <path d="M3 18.5h18" />
    </>
  ),
};

const ICONS = Object.fromEntries(
  Object.entries(DRAWINGS).map(([key, drawing]) => [
    key,
    function CategoryIcon(props: SVGProps<SVGSVGElement>) {
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.9}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          {...props}
        >
          {drawing}
        </svg>
      );
    },
  ]),
);

export function categoryIcon(key: string) {
  return ICONS[key] ?? ICONS.phone;
}
