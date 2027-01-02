"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ArrowRight, MessageCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import OpenInApp from "./OpenInApp";
import { useAppStore } from "./StoreLinks";
import { track } from "@/lib/analytics";
import { OPEN_CHAT_EVENT } from "@/lib/chat";
import { GET_APP_URL } from "@/lib/simcard";

type Props = {
  /** What the visitor is looking at, for counting clicks. */
  product?: { id: number | null; name: string };
  /** Text placed in the chat box so staff know what the visitor asks about. */
  chatDraft?: string;
  soldOut?: boolean;
  /** Why there is no order button; "sold out" when not given. */
  soldOutLabel?: string;
  /** Text of the order button, if not "order in the app". */
  orderLabel?: string;
  /** This page in the customer app, for visitors who already have it. */
  appPath?: string;
  /**
   * Price text. When given, phones get the buttons in a bar that stays at the
   * bottom of the screen.
   */
  bar?: ReactNode;
};

/** Orders are placed in the customer app or with staff in chat. */
export default function OrderButtons({
  product,
  chatDraft,
  soldOut,
  soldOutLabel,
  orderLabel,
  appPath,
  bar,
}: Props) {
  const t = useTranslations("Shop");
  const orderText = orderLabel ?? t("orderInApp");
  const { phoneUrl, stores } = useAppStore();
  const [choosing, setChoosing] = useState(false);
  const askStore = !phoneUrl && stores.length > 0;
  const hasBar = bar !== undefined;

  // globals.css makes room for the bar and hides the chat bubble it replaces.
  useEffect(() => {
    if (!hasBar) return;
    document.body.classList.add("has-order-bar");
    return () => document.body.classList.remove("has-order-bar");
  }, [hasBar]);

  const count = (
    event: Parameters<typeof track>[0],
    extra?: Record<string, string>,
  ) =>
    track(event, { item_id: product?.id, item_name: product?.name, ...extra });
  const openChat = () => {
    count("chat_click", { button: "order" });
    window.dispatchEvent(
      new CustomEvent(OPEN_CHAT_EVENT, { detail: chatDraft }),
    );
  };
  const order = {
    href: phoneUrl ?? GET_APP_URL,
    target: "_blank",
    rel: "noopener",
    "aria-expanded": askStore ? choosing : undefined,
    onClick: (e: React.MouseEvent) => {
      if (!choosing) count("order_click");
      if (!askStore) return;
      e.preventDefault();
      setChoosing(!choosing);
    },
  };
  const storePicker = choosing && askStore && (
    <div className="rise flex items-center gap-4 rounded-[14px] border border-accent/[.14] bg-[#F5F7FE] p-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/app-qr.svg"
        alt=""
        width={116}
        height={116}
        className="hidden shrink-0 rounded-[10px] bg-white md:block"
      />
      <div className="min-w-0 flex-1">
        <p className="text-[13.5px] font-medium leading-[1.5] text-ink-2">
          <span className="hidden md:inline">{t("scanToGetApp")}</span>
          <span className="md:hidden">{t("getApp")}</span>
        </p>
        <div className="mt-3 flex flex-wrap gap-2.5">
          {stores.map((store) => (
            <a
              key={store.name}
              href={store.url}
              target="_blank"
              rel="noopener"
              onClick={() => count("store_click", { store: store.name })}
              className="flex-1 whitespace-nowrap rounded-[11px] bg-[#0E2450] px-4 py-3 text-center text-sm font-semibold text-white transition-opacity hover:opacity-85"
            >
              {store.name}
            </a>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <div className={hasBar ? "hidden md:block" : undefined}>
        <div className="flex flex-col-reverse gap-3 sm:flex-row lg:flex-col-reverse">
          <button
            type="button"
            onClick={openChat}
            className="flex flex-1 items-center justify-center gap-2 rounded-[13px] border border-[#E2E5EA] bg-white p-4 text-[15px] font-semibold text-ink transition-colors hover:border-ink"
          >
            <MessageCircle
              className="h-[18px] w-[18px] shrink-0"
              strokeWidth={1.8}
            />
            {t("askInChat")}
          </button>
          {!soldOut && (
            <a
              {...order}
              className="flex flex-1 items-center justify-center gap-2 rounded-[13px] bg-accent p-4 text-[15px] font-semibold text-white transition-all duration-200 hover:-translate-y-[1px] hover:bg-accent-dark"
            >
              {orderText}
              <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={2} />
            </a>
          )}
        </div>
        {storePicker && <div className="mt-3">{storePicker}</div>}
      </div>
      {appPath && <OpenInApp path={appPath} />}

      {hasBar && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] pt-3 md:hidden">
          {storePicker && <div className="mb-3">{storePicker}</div>}
          <div className="flex items-center gap-2.5">
            <div className="min-w-0 flex-1">
              <div className="text-[17px] max-[374px]:text-[15px] font-semibold leading-tight tracking-[-.02em] text-ink">
                {bar}
              </div>
              {soldOut && (
                <div className="mt-0.5 text-xs font-semibold text-danger">
                  {soldOutLabel ?? t("soldOut")}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={openChat}
              aria-label={t("askInChat")}
              className={`flex h-12 shrink-0 items-center justify-center gap-2 rounded-[13px] border border-[#E2E5EA] bg-white text-sm font-semibold text-ink ${soldOut ? "px-4" : "w-12"}`}
            >
              <MessageCircle className="h-5 w-5 shrink-0" strokeWidth={1.8} />
              {soldOut && t("askInChat")}
            </button>
            {!soldOut && (
              <a
                {...order}
                className="flex h-12 max-w-[52%] items-center justify-center rounded-[13px] bg-accent px-3 text-center text-sm font-semibold leading-tight text-white active:bg-accent-dark"
              >
                {orderText}
              </a>
            )}
          </div>
        </div>
      )}
    </>
  );
}
