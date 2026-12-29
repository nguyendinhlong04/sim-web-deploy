import { getTranslations, setRequestLocale } from "next-intl/server";
import { Zap } from "lucide-react";
import DenkiCompare from "@/components/shop/DenkiCompare";
import OrderButtons from "@/components/shop/OrderButtons";
import ProductGrid from "@/components/shop/ProductGrid";
import RefreshIfStale from "@/components/shop/RefreshIfStale";
import { pageMetadata } from "@/lib/page-metadata";
import { getProducts } from "@/lib/simcard";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata(props: Props) {
  const { locale } = await props.params;
  const t = await getTranslations({ locale, namespace: "Shop" });
  return pageMetadata({
    locale,
    path: "/dien",
    title: t("denkiTitle"),
    description: t("denkiDesc"),
  });
}

export default async function ElectricityPage(props: Props) {
  const { locale } = await props.params;
  setRequestLocale(locale);
  const [t, nav, products] = await Promise.all([
    getTranslations({ locale, namespace: "Shop" }),
    getTranslations({ locale, namespace: "Nav" }),
    getProducts(locale, "electricity"),
  ]);
  return (
    <div>
      <RefreshIfStale renderedAt={Date.now()} />
      <section className="relative overflow-hidden rounded-[30px] bg-[#0E2450] px-6 py-12 sm:px-12 sm:py-14 lg:px-16 lg:py-[72px]">
        <div className="absolute -right-[60px] -top-[90px] h-[380px] w-[380px] rounded-full bg-[radial-gradient(circle,#6286ED_0%,transparent_68%)] opacity-[.36]" />
        <div className="absolute -bottom-[100px] -left-[50px] h-[300px] w-[300px] rounded-full bg-[radial-gradient(circle,#4F2FD0_0%,transparent_70%)] opacity-[.26]" />
        <div className="relative max-w-[640px]">
          <div className="inline-flex items-center gap-[7px] font-mono text-xs font-medium uppercase tracking-[.16em] text-[#87A3F1]">
            <Zap size={14} strokeWidth={1.8} />
            {nav("electric")}
          </div>
          <h1 className="mt-5 text-balance text-[32px] font-semibold leading-[1.1] tracking-[-.03em] text-white sm:text-[42px] lg:text-[52px]">
            {t("denkiTitle")}
          </h1>
          <p className="mt-5 max-w-[540px] text-[16px] leading-[1.6] text-[#AEB6C6] sm:text-[18px]">
            {t("denkiDesc")}
          </p>
          {products.length > 0 && (
            <a
              href="#plans"
              className="mt-[30px] inline-block rounded-[11px] bg-white px-[18px] py-[11px] text-[13.5px] font-semibold text-[#0E2450] transition hover:-translate-y-px"
            >
              {t("plans")}
            </a>
          )}
        </div>
      </section>

      <DenkiCompare />

      {products.length > 0 && (
        <section id="plans" className="mt-14 scroll-mt-24">
          <h2 className="mb-7 font-mono text-xs uppercase tracking-[.16em] text-[#9AA3B2]">
            {t("plans")}
          </h2>
          <ProductGrid products={products} />
        </section>
      )}

      <section className="mt-14 rounded-[22px] border border-[#E7EBF4] bg-white p-6 sm:p-[30px]">
        <OrderButtons
          product={{ id: null, name: "electricity" }}
          chatDraft={t("denkiChatDraft")}
        />
      </section>
    </div>
  );
}
