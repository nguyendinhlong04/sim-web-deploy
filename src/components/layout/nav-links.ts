/** Main navigation, shared by the desktop bar and the mobile menu. */
export function navLinks(
  locale: string,
  t: (
    key: "home" | "products" | "sim" | "homeWifi" | "electric" | "news" | "about"
  ) => string
) {
  return [
    { href: `/${locale}`, label: t("home"), exact: true },
    { href: `/${locale}/san-pham`, label: t("products"), exact: true },
    { href: `/${locale}/san-pham/sim`, label: t("sim") },
    { href: `/${locale}/home-wifi`, label: t("homeWifi") },
    { href: `/${locale}/dien`, label: t("electric") },
    { href: `/${locale}/tin-tuc`, label: t("news") },
    { href: `/${locale}/gioi-thieu`, label: t("about") },
  ];
}
