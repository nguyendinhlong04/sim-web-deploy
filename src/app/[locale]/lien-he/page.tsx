import { getTranslations, setRequestLocale } from "next-intl/server";
import { Mail, MapPin, Phone } from "lucide-react";
import { getSiteConfig } from "@/lib/site-config";

// ISR so admin edits to contact info (siteConfig) show up without a redeploy.
export const revalidate = 300;

export default async function ContactPage({
  params,
}: {
  params: { locale: string };
}) {
  setRequestLocale(params.locale);
  const [t, config] = await Promise.all([
    getTranslations({ locale: params.locale, namespace: "Pages" }),
    getSiteConfig(),
  ]);

  const infoCards = [
    {
      key: "phone",
      label: t("contactPhoneLabel"),
      value: config.companyPhone,
      Icon: Phone,
    },
    {
      key: "email",
      label: t("contactEmailLabel"),
      value: config.companyEmail,
      Icon: Mail,
    },
    {
      key: "address",
      label: t("contactAddressLabel"),
      value: config.companyAddress,
      Icon: MapPin,
    },
  ].filter((card) => Boolean(card.value));

  return (
    <section>
      <div className="font-mono text-xs uppercase tracking-[.16em] text-accent">
        {t("contact")}
      </div>
      <h1 className="mt-3 text-[28px] font-semibold tracking-[-.025em] sm:text-[34px]">
        {t("contactTitle")}
      </h1>
      <p className="mt-3 max-w-[560px] text-[15px] leading-[1.6] text-ink-2 sm:text-[16px]">
        {t("contactDesc")}
      </p>

      <div className="mt-9 grid items-start gap-8 lg:grid-cols-[1fr_1.1fr] lg:gap-10">
        {/* ── Info cards + map ── */}
        <div className="flex flex-col gap-3.5">
          {infoCards.map(({ key, label, value, Icon }) => (
            <div
              key={key}
              className="flex items-center gap-[15px] rounded-[16px] border border-[#ECEEF2] bg-white p-5"
            >
              <div className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-[13px] bg-accent/[.08] text-accent">
                <Icon size={21} strokeWidth={1.7} />
              </div>
              <div>
                <div className="font-mono text-[10px] uppercase text-[#9AA3B2]">
                  {label}
                </div>
                <div className="mt-[3px] text-[16px] font-semibold">{value}</div>
              </div>
            </div>
          ))}
          <div className="mt-0.5 flex aspect-video items-center justify-center overflow-hidden rounded-[16px] bg-[repeating-linear-gradient(135deg,#EDF0F4_0_12px,#F5F7FA_12px_24px)]">
            <span className="font-mono text-[11px] uppercase tracking-[.12em] text-[#AAB2C0]">
              {t("contactMapLabel")}
            </span>
          </div>
        </div>

        {/* ── Form card ── */}
        <div className="rounded-[22px] border border-[#ECEEF2] bg-white p-6 sm:p-[30px]">
          <h2 className="text-[20px] font-semibold tracking-[-.01em]">
            {t("contactFormTitle")}
          </h2>
          <form className="mt-5 flex flex-col gap-3.5">
            <input
              className="h-[52px] rounded-[13px] border border-line bg-page px-4 text-sm text-ink outline-none transition placeholder:text-[#A6AEBB] focus:border-accent focus:ring-2 focus:ring-accent/15"
              placeholder={t("contactName")}
              type="text"
            />
            <input
              className="h-[52px] rounded-[13px] border border-line bg-page px-4 text-sm text-ink outline-none transition placeholder:text-[#A6AEBB] focus:border-accent focus:ring-2 focus:ring-accent/15"
              placeholder={t("contactEmail")}
              type="email"
            />
            <textarea
              className="min-h-[140px] rounded-[13px] border border-line bg-page p-4 text-sm text-ink outline-none transition placeholder:text-[#A6AEBB] focus:border-accent focus:ring-2 focus:ring-accent/15"
              placeholder={t("contactMessage")}
            />
            <button
              className="mt-1 flex items-center justify-center gap-2 rounded-[14px] bg-accent p-4 text-[15.5px] font-semibold text-white transition hover:-translate-y-px hover:bg-accent-dark"
              type="submit"
            >
              {t("contactSubmit")}
              <span aria-hidden className="text-[16px]">→</span>
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
