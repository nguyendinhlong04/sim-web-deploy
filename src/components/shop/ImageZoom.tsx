"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import ShopImage from "./ShopImage";

const ZOOM = 2.5;

type Props = { src: string; alt: string; onClose: () => void };

/** One product photo on the whole screen. Tap to look closer, drag to move. */
export default function ImageZoom({ src, alt, onClose }: Props) {
  const t = useTranslations("Explore");
  const dialog = useRef<HTMLDialogElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
      el?.close();
    };
  }, []);

  /** Keeps the tapped spot where the visitor tapped it. */
  function toggle(e: React.MouseEvent) {
    const el = area.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    const x = e.detail ? e.clientX - box.left : box.width / 2;
    const y = e.detail ? e.clientY - box.top : box.height / 2;
    setZoomed(!zoomed);
    requestAnimationFrame(() =>
      el.scrollTo(x * (ZOOM - 1), y * (ZOOM - 1)),
    );
  }

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-label={alt}
      className="photo-zoom m-0 h-dvh max-h-none w-screen max-w-none bg-white p-0"
    >
      <div
        ref={area}
        className="scrollbar-none h-full w-full overflow-auto overscroll-contain"
      >
        <button
          type="button"
          autoFocus
          aria-label={alt}
          aria-pressed={zoomed}
          onClick={toggle}
          className={`relative block outline-none photo-zoom-tap ${zoomed ? "cursor-zoom-out" : "cursor-zoom-in"}`}
          style={{
            width: zoomed ? `${ZOOM * 100}%` : "100%",
            height: zoomed ? `${ZOOM * 100}%` : "100%",
          }}
        >
          <ShopImage
            src={src}
            alt={alt}
            sizes="(max-width: 640px) 1200px, 1920px"
            className="object-contain"
          />
        </button>
      </div>
      <button
        type="button"
        aria-label={t("close")}
        onClick={() => dialog.current?.close()}
        className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full border border-line bg-white text-ink shadow-pop transition-colors hover:border-ink"
      >
        <X className="h-5 w-5" strokeWidth={2} aria-hidden />
      </button>
    </dialog>
  );
}
