/** Main navigation, shared by the desktop bar and the mobile menu. */
export function navLinks(
  locale: string,
  t: (
    key:
      | "home"
      | "products"
      | "electric"
      | "sim"
      | "about"
      | "news"
      | "careers",
  ) => string,
) {
  return [
    { href: `/${locale}`, label: t("home"), icon: "🏠", exact: true },
    // Opens the list of categories. Exact, because SIM cards live under
    // /san-pham but have their own entry.
    {
      href: `/${locale}/san-pham`,
      label: t("products"),
      icon: "🛍️",
      exact: true,
      hasCategories: true,
    },
    { href: `/${locale}/dien`, label: t("electric"), icon: "⚡" },
    { href: `/${locale}/san-pham/sim`, label: t("sim"), icon: "📱" },
    { href: `/${locale}/gioi-thieu`, label: t("about"), icon: "ℹ️" },
    { href: `/${locale}/tin-tuc`, label: t("news"), icon: "📰" },
    { href: `/${locale}/tuyen-dung`, label: t("careers"), icon: "💼" },
  ];
}
