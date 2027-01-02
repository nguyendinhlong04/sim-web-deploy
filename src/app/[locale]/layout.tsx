import { NextIntlClientProvider } from "next-intl";
import {
  getMessages,
  getTranslations,
  setRequestLocale,
} from "next-intl/server";
import { notFound } from "next/navigation";
import { locales } from "@/i18n/routing";
import ChatWidget from "@/components/chat/LazyChatWidget";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import ReferralNote from "@/components/shop/Referral";
import { StoreUrlsProvider } from "@/components/shop/StoreLinks";
import ThemeProvider from "@/components/theme/ThemeProvider";
import { ThemeStrip } from "@/components/theme/Decor";
import Analytics from "@/components/seo/Analytics";
import SiteStructuredData from "@/components/seo/SiteStructuredData";
import { getCategories, getCompany } from "@/lib/simcard";
import { SITE_URL, ogLocale } from "@/lib/seo";

export async function generateMetadata(
  props: {
    params: Promise<{ locale: string }>;
  }
) {
  const params = await props.params;
  const [t, company] = await Promise.all([
    getTranslations({ locale: params.locale, namespace: "Home" }),
    getCompany(),
  ]);

  const siteName = company.name;

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: siteName,
      template: `%s | ${siteName}`,
    },
    description: t("heroSubtitle"),
    icons: company.logoUrl
      ? { icon: company.logoUrl, apple: company.logoUrl }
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

// Empty list = pages are built on their first visit and then cached, so a
// deploy never depends on the SimCard API being reachable at build time.
export function generateStaticParams() {
  return [];
}

export default async function LocaleLayout(
  props: Readonly<{
    children: React.ReactNode;
    params: Promise<{ locale: string }>;
  }>
) {
  const params = await props.params;
  const { children } = props;

  if (!locales.includes(params.locale as (typeof locales)[number])) {
    notFound();
  }

  // Required for static rendering: without this, getMessages() reads the
  // locale from request headers and every page under [locale] silently
  // becomes dynamic, disabling all `revalidate` ISR declarations.
  setRequestLocale(params.locale);

  const [messages, company, allCategories] = await Promise.all([
    getMessages(),
    getCompany(),
    getCategories(params.locale),
  ]);
  const categories = allCategories.filter((c) => c.productCount > 0);

  // Only the recruitment pages use these texts; they add them back themselves.
  const { Recruit: _recruit, ...clientMessages } = messages;

  const chatTranslations =
    (messages as Record<string, Record<string, string>>).Chat || {};

  return (
    <NextIntlClientProvider locale={params.locale} messages={clientMessages}>
      <Analytics />
      <SiteStructuredData locale={params.locale} company={company} />
      <Header
        locale={params.locale}
        company={company}
        categories={categories}
      />
      <StoreUrlsProvider value={company.storeUrls}>
        <ThemeProvider
          themes={company.themes}
          locale={params.locale}
          renderedAt={Date.now()}
        >
          {/* Clips at the window, so the home picture can reach both edges. */}
          <div className="overflow-x-clip">
            <main className="mx-auto w-full max-w-container px-4 py-10 sm:px-8">
              {company.features.affiliate && company.features.signup && (
                <ReferralNote />
              )}
              {children}
            </main>
          </div>
          <ThemeStrip />
        </ThemeProvider>
        <Footer
          locale={params.locale}
          company={company}
          categories={categories}
        />
      </StoreUrlsProvider>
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
          preChatEmail:
            chatTranslations.preChatEmail || "Your email (optional)",
          startChat: chatTranslations.startChat || "Start chat",
          skip: chatTranslations.skip || "Skip",
          ratingTitle: chatTranslations.ratingTitle || "Rate this conversation",
          ratingThanks:
            chatTranslations.ratingThanks || "Thank you for your feedback!",
          connecting: chatTranslations.connecting || "Connecting...",
          sendFailed:
            chatTranslations.sendFailed || "Failed to send — tap to retry",
        }}
      />
    </NextIntlClientProvider>
  );
}
