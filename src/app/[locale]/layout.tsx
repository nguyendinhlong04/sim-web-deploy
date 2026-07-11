import dynamic from "next/dynamic";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { locales } from "@/i18n/routing";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import VisitorTracker from "@/components/visitor/VisitorTracker";
import CartProvider from "@/components/cart/CartProvider";
import SiteStructuredData from "@/components/seo/SiteStructuredData";
import { getSiteConfig } from "@/lib/site-config";
import { getNavCategories } from "@/lib/nav-data";
import { SITE_URL, ogLocale } from "@/lib/seo";

const ChatWidget = dynamic(() => import("@/components/chat/ChatWidget"), {
  ssr: false,
});

const CartDrawer = dynamic(() => import("@/components/cart/CartDrawer"), {
  ssr: false,
});

export async function generateMetadata({
  params,
}: {
  params: { locale: string };
}) {
  const [t, config] = await Promise.all([
    getTranslations({ locale: params.locale, namespace: "Home" }),
    getSiteConfig(),
  ]);

  const siteName = config.companyName || "Company Website";

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: siteName,
      template: `%s | ${siteName}`,
    },
    description: t("heroSubtitle"),
    icons: config.logoUrl
      ? { icon: config.logoUrl, apple: config.logoUrl }
      : undefined,
    openGraph: {
      siteName,
      title: siteName,
      description: t("heroSubtitle"),
      locale: ogLocale(params.locale),
      type: "website",
    },
  };
}

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: { locale: string };
}>) {
  if (!locales.includes(params.locale as (typeof locales)[number])) {
    notFound();
  }

  // Required for static rendering: without this, getMessages() reads the
  // locale from request headers and every page under [locale] silently
  // becomes dynamic, disabling all `revalidate` ISR declarations.
  setRequestLocale(params.locale);

  const [messages, config, navCategories] = await Promise.all([
    getMessages(),
    getSiteConfig(),
    getNavCategories(),
  ]);

  const footerCategories = navCategories.map((cat) => ({
    slug: cat.slug,
    name:
      cat.translations.find((t) => t.locale === params.locale)?.name ??
      cat.name,
  }));

  const siteConfig = {
    companyName: config.companyName,
    companyDesc: config.companyDesc,
    companyAddress: config.companyAddress,
    companyPhone: config.companyPhone,
    companyEmail: config.companyEmail,
    logoUrl: config.logoUrl,
  };

  const chatTranslations = (messages as Record<string, Record<string, string>>).Chat || {};

  return (
    <NextIntlClientProvider locale={params.locale} messages={messages}>
      <SiteStructuredData locale={params.locale} siteConfig={siteConfig} />
      <CartProvider>
        <Header locale={params.locale} siteConfig={siteConfig} />
        <VisitorTracker />
        <main className="mx-auto w-full max-w-container overflow-x-clip px-4 py-10 sm:px-8">{children}</main>
        <Footer
          siteConfig={siteConfig}
          locale={params.locale}
          categories={footerCategories}
        />
        <CartDrawer />
      </CartProvider>
      <ChatWidget
        locale={params.locale}
        translations={{
          title: chatTranslations.title || "Chat with us",
          placeholder: chatTranslations.placeholder || "Type a message...",
          offline: chatTranslations.offline || "No agents online",
          preChatTitle: chatTranslations.preChatTitle || "Start a conversation",
          preChatSubtitle:
            chatTranslations.preChatSubtitle ||
            "Fill in your details or skip to start chatting right away.",
          preChatName: chatTranslations.preChatName || "Your name (optional)",
          preChatEmail: chatTranslations.preChatEmail || "Your email (optional)",
          startChat: chatTranslations.startChat || "Start chat",
          skip: chatTranslations.skip || "Skip",
          ratingTitle: chatTranslations.ratingTitle || "Rate this conversation",
          ratingThanks: chatTranslations.ratingThanks || "Thank you for your feedback!",
          connecting: chatTranslations.connecting || "Connecting...",
          sendFailed: chatTranslations.sendFailed || "Failed to send — tap to retry",
        }}
      />
    </NextIntlClientProvider>
  );
}
