"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** Same pace as the customer app's home banners. */
const INTERVAL_MS = 4500;

/**
 * Slides through the banners and back by itself, one on phones and two side by
 * side on wider screens. Waits while the visitor touches, hovers or tabs into it.
 */
export default function BannerCarousel({
  labels,
  children,
}: {
  labels: string[];
  children: ReactNode;
}) {
  const track = useRef<HTMLDivElement>(null);
  const direction = useRef(1);
  const [index, setIndex] = useState(0);
  const [stops, setStops] = useState(labels.length);
  const [held, setHeld] = useState(false);
  const [visible, setVisible] = useState(false);

  /** Distance between two banners. */
  function step(el: HTMLElement) {
    const [first, second] = Array.from(el.children) as HTMLElement[];
    return second ? second.offsetLeft - first.offsetLeft : el.clientWidth;
  }

  function goTo(target: number) {
    const el = track.current;
    el?.scrollTo({ left: target * step(el), behavior: "smooth" });
  }

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const measure = () => {
      setStops(Math.round((el.scrollWidth - el.clientWidth) / step(el)) + 1);
      setIndex(Math.round(el.scrollLeft / step(el)));
    };
    measure();
    el.addEventListener("scroll", measure, { passive: true });
    const resize = new ResizeObserver(measure);
    resize.observe(el);
    const view = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { threshold: 0.5 },
    );
    view.observe(el);
    return () => {
      el.removeEventListener("scroll", measure);
      resize.disconnect();
      view.disconnect();
    };
  }, []);

  useEffect(() => {
    if (
      held ||
      !visible ||
      stops < 2 ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const timer = setTimeout(() => {
      if (index >= stops - 1) direction.current = -1;
      if (index <= 0) direction.current = 1;
      goTo(index + direction.current);
    }, INTERVAL_MS);
    return () => clearTimeout(timer);
  }, [index, held, visible, stops]);

  return (
    <div
      onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setHeld(false)}
      onTouchStart={() => setHeld(true)}
      onTouchEnd={() => setHeld(false)}
      onTouchCancel={() => setHeld(false)}
      onFocus={(e) => e.target.matches(":focus-visible") && setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <div
        ref={track}
        className="scrollbar-none relative flex snap-x snap-mandatory gap-3 overflow-x-auto rounded-[22px] sm:gap-[22px]"
      >
        {children}
      </div>
      {stops > 1 && (
        <div className="mt-2 flex justify-center">
          {labels.slice(0, stops).map((label, i) => (
            <button
              key={i}
              type="button"
              aria-label={label}
              aria-current={i === index}
              onClick={() => goTo(i)}
              className="group px-[3px] py-2.5"
            >
              <span
                className={`block h-1.5 rounded-full transition-all duration-300 ${i === index ? "w-5 bg-accent" : "w-1.5 bg-[#C9D1DE] group-hover:bg-[#9AA3B2]"}`}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
