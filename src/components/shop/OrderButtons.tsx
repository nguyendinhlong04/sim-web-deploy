"use client";

import { useState } from "react";
import { ArrowRight, MessageCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { useAppStore } from "./StoreLinks";
import { OPEN_CHAT_EVENT } from "@/lib/chat";
import { GET_APP_URL } from "@/lib/simcard";

type Props = {
  /** Text placed in the chat box so staff know what the visitor asks about. */
  chatDraft?: string;
  soldOut?: boolean;
};

/** Orders are placed in the customer app or with staff in chat. */
export default function OrderButtons({ chatDraft, soldOut }: Props) {
  const t = useTranslations("Shop");
  const { phoneUrl, stores } = useAppStore();
  const [choosing, setChoosing] = useState(false);
  const askStore = !phoneUrl && stores.length > 0;

  return (
    <div>
      <div className="flex flex-col-reverse gap-3 sm:flex-row">
        <button
          type="button"
          onClick={() =>
            window.dispatchEvent(
              new CustomEvent(OPEN_CHAT_EVENT, { detail: chatDraft }),
            )
          }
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
            href={phoneUrl ?? GET_APP_URL}
            target="_blank"
            rel="noopener"
            aria-expanded={askStore ? choosing : undefined}
            onClick={(e) => {
              if (!askStore) return;
              e.preventDefault();
              setChoosing(!choosing);
            }}
            className="flex flex-1 items-center justify-center gap-2 rounded-[13px] bg-accent p-4 text-[15px] font-semibold text-white transition-all duration-200 hover:-translate-y-[1px] hover:bg-accent-dark"
          >
            {t("orderInApp")}
            <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={2} />
          </a>
        )}
      </div>
      {choosing && askStore && (
        <div className="mt-3 rounded-[14px] border border-accent/[.14] bg-accent/5 p-4">
          <p className="text-[13.5px] font-medium text-ink-2">{t("getApp")}</p>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {stores.map((store) => (
              <a
                key={store.name}
                href={store.url}
                target="_blank"
                rel="noopener"
                className="rounded-[11px] bg-[#0B0F1A] px-4 py-3 text-center text-sm font-semibold text-white transition-opacity hover:opacity-85"
              >
                {store.name}
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
