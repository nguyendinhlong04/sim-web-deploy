import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Clock, MapPin, Ticket, Users } from "lucide-react";
import ShareButtons from "@/components/posts/ShareButtons";
import StructuredData from "@/components/seo/StructuredData";
import OrderButtons from "@/components/shop/OrderButtons";
import ShopImage from "@/components/shop/ShopImage";
import { appPath } from "@/lib/app-links";
import { calendarDay, eventPath, eventTime, yen } from "@/lib/format";
import { pageMetadata } from "@/lib/page-metadata";
import { absoluteUrl, shareImage } from "@/lib/seo";
import { getEvent } from "@/lib/simcard";

type Props = { params: Promise<{ locale: string; id: string }> };

const loadEvent = cache(async (locale: string, id: string) =>
  /^[\w-]{1,40}$/.test(id) ? getEvent(locale, id) : null,
);

// Built and cached on first visit (see the layout).
export function generateStaticParams() {
  return [];
}

export async function generateMetadata(props: Props) {
  const { locale, id } = await props.params;
  const event = await loadEvent(locale, id);
  if (!event) return {};
  const time = eventTime(event, locale);
  return pageMetadata({
    locale,
    path: `/su-kien/${id}`,
    title: event.title,
    description: [time, event.locationName, event.subtitle]
      .filter(Boolean)
      .join(" · "),
    image: shareImage("event", locale, id, [
      event.title,
      time,
      event.locationName,
      String(event.feeJpy),
      event.coverUrl,
    ]),
    appPath: appPath.event(id),
  });
}

export default async function EventPage(props: Props) {
  const { locale, id } = await props.params;
  setRequestLocale(locale);
  const [t, pages, event] = await Promise.all([
    getTranslations({ locale, namespace: "Shop" }),
    getTranslations({ locale, namespace: "Pages" }),
    loadEvent(locale, id),
  ]);
  if (!event) notFound();

  const day = calendarDay(event.startsAt, locale);
  const fee = event.feeJpy === 0 ? t("free") : yen(event.feeJpy);
  const ended =
    new Date(event.endsAt ?? event.startsAt).getTime() < Date.now();
  // The page is cached for minutes, the app decides who can still sign up.
  const closed =
    event.status === "cancelled"
      ? t("eventCancelled")
      : ended || event.status === "closed"
        ? t("eventEnded")
        : event.status === "full"
          ? t("eventFull")
          : null;
  const rows = [
    { icon: Clock, label: t("eventWhen"), value: eventTime(event, locale) },
    { icon: MapPin, label: t("eventWhere"), value: event.locationName },
    { icon: Ticket, label: t("eventFee"), value: fee },
    {
      icon: Users,
      label: t("eventSeats"),
      value: closed ? null : `${event.slotsLeft} / ${event.capacity}`,
    },
  ].filter((row) => row.value);

  return (
    <article className="mx-auto w-full max-w-[820px]">
      <StructuredData
        data={{
          "@context": "https://schema.org",
          "@type": "Event",
          name: event.title,
          startDate: event.startsAt,
          endDate: event.endsAt ?? undefined,
          eventStatus: `https://schema.org/${event.status === "cancelled" ? "EventCancelled" : "EventScheduled"}`,
          image: event.coverUrl ? [event.coverUrl] : undefined,
          location: event.locationName
            ? { "@type": "Place", name: event.locationName }
            : undefined,
          url: absoluteUrl(eventPath(locale, id)),
        }}
      />
      <Link
        href={`/${locale}/tin-tuc`}
        className="inline-flex items-center gap-1.5 font-mono text-[11.5px] uppercase tracking-[.08em] text-ink-3 transition-colors hover:text-accent"
      >
        ← {pages("news")}
      </Link>

      <div className="mt-6 overflow-clip rounded-[24px] bg-[linear-gradient(135deg,#14337F,#1E63D0)]">
        {event.coverUrl && (
          <div className="relative aspect-[2/1] w-full overflow-clip">
            <ShopImage
              src={event.coverUrl}
              alt=""
              sizes="(max-width: 880px) 100vw, 820px"
              className="drift object-cover"
              priority
            />
          </div>
        )}
        <div className="flex items-center gap-4 p-5 sm:gap-6 sm:p-7">
          <div className="w-[78px] shrink-0 overflow-hidden rounded-[14px] bg-white text-center sm:w-[92px]">
            <div className="bg-[#C93A3A] px-1 py-1 text-[12px] font-semibold leading-[1.4] text-white">
              {day.month}
            </div>
            <div className="py-1.5 text-[36px] font-semibold leading-[1.15] tracking-[-.03em] text-ink">
              {day.date}
            </div>
          </div>
          <div className="min-w-0">
            <h1 className="text-[22px] font-semibold leading-[1.25] tracking-[-.02em] text-white sm:text-[30px]">
              {event.title}
            </h1>
            {event.subtitle && (
              <p className="mt-2 text-sm leading-[1.5] text-white/85 sm:text-[15px]">
                {event.subtitle}
              </p>
            )}
          </div>
        </div>
      </div>

      <dl className="mt-5 divide-y divide-line-soft rounded-[18px] border border-[#E7EBF4] bg-white px-5">
        {rows.map(({ icon: Icon, label, value }) => (
          <div key={label} className="flex items-start gap-3 py-3.5">
            <Icon
              aria-hidden
              className="mt-0.5 h-[18px] w-[18px] shrink-0 text-accent"
              strokeWidth={1.9}
            />
            <dt className="shrink-0 text-sm leading-[1.5] text-ink-2">
              {label}
            </dt>
            <dd className="min-w-0 flex-1 break-words text-right text-sm font-semibold leading-[1.5] text-ink">
              {value}
            </dd>
          </div>
        ))}
      </dl>

      {closed && (
        <p className="mt-5 rounded-[14px] border border-[#E7EBF4] bg-white px-5 py-4 text-[15px] font-semibold text-ink">
          {closed}
        </p>
      )}

      <div className="mt-5">
        <OrderButtons
          product={{ id: null, name: event.title }}
          appPath={appPath.event(id)}
          orderLabel={t("joinInApp")}
          soldOut={closed !== null}
          soldOutLabel={closed ?? undefined}
          bar={fee}
          chatDraft={t("chatDraft", { product: event.title })}
        />
      </div>

      <div className="mt-8 flex flex-col gap-8 text-base leading-[1.7] text-[#3F4754]">
        {event.about.length > 0 && (
          <Section title={t("eventAbout")}>
            {event.about.map((text, i) => (
              <p key={i} className="mt-3 whitespace-pre-line">
                {text}
              </p>
            ))}
          </Section>
        )}
        {event.agenda.length > 0 && (
          <Section title={t("eventAgenda")}>
            <ol className="mt-4 flex flex-col gap-3 border-l-2 border-accent/20 pl-5">
              {event.agenda.map((item, i) => (
                <li key={i} className="flex gap-4">
                  <span className="shrink-0 font-semibold tabular-nums text-accent">
                    {item.time}
                  </span>
                  <span className="min-w-0">{item.text}</span>
                </li>
              ))}
            </ol>
          </Section>
        )}
        {event.prizes.length > 0 && (
          <Section title={t("eventPrizes")}>
            <dl className="mt-3 divide-y divide-line-soft rounded-[18px] border border-[#E7EBF4] bg-white px-5">
              {event.prizes.map((prize, i) => (
                <div key={i} className="flex justify-between gap-4 py-3">
                  <dt className="text-sm text-ink-2">{prize.rank}</dt>
                  <dd className="text-right text-sm font-semibold text-ink">
                    {prize.value}
                  </dd>
                </div>
              ))}
            </dl>
          </Section>
        )}
        <div className="border-t border-line-soft pt-5">
          <ShareButtons url={eventPath(locale, id)} title={event.title} />
        </div>
      </div>
    </article>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h2 className="text-[22px] font-semibold leading-snug tracking-[-.02em] text-ink">
        {title}
      </h2>
      {children}
    </section>
  );
}
