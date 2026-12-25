"use client";

import { MessageCircle, Smartphone } from "lucide-react";
import { useTranslations } from "next-intl";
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
  return (
    <div className="flex flex-wrap gap-3">
      {!soldOut && (
        <a
          href={GET_APP_URL}
          target="_blank"
          rel="noopener"
          className="inline-flex min-h-[48px] items-center gap-2 rounded-[13px] bg-accent px-6 text-[15px] font-semibold text-white transition-colors hover:bg-accent-dark"
        >
          <Smartphone size={18} />
          {t("orderInApp")}
        </a>
      )}
      <button
        type="button"
        onClick={() =>
          window.dispatchEvent(
            new CustomEvent(OPEN_CHAT_EVENT, { detail: chatDraft })
          )
        }
        className="inline-flex min-h-[48px] items-center gap-2 rounded-[13px] border border-line bg-white px-6 text-[15px] font-semibold text-ink transition-colors hover:border-ink"
      >
        <MessageCircle size={18} />
        {t("askInChat")}
      </button>
    </div>
  );
}
