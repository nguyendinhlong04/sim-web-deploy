"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type FadeInProps = {
  children: ReactNode;
  className?: string;
  as?: "div" | "section";
};

/**
 * Rises into place the first time it is scrolled to (styles in globals.css).
 * Only what is still below the screen is hidden, and only once the script runs,
 * so the page is complete without it.
 */
export default function FadeIn({
  children,
  className,
  as: Box = "div",
}: FadeInProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"wait" | "in">();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        // Above the screen counts as seen: the visitor jumped past it.
        if (entry.isIntersecting || entry.boundingClientRect.top < 0) {
          setState("in");
          observer.disconnect();
        } else setState("wait");
      },
      { rootMargin: "0px 0px -40px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <Box ref={ref} data-reveal={state} className={className}>
      {children}
    </Box>
  );
}
