"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { pickTheme, type Theme } from "@/lib/theme";

const Shown = createContext<Theme | null>(null);

/** The seasonal theme on show, or null on ordinary days. */
export const useTheme = () => useContext(Shown);

const MAX_TIMER_MS = 6 * 3_600_000;

type Props = {
  themes: Theme[];
  locale: string;
  /** When the server built the page, so the browser starts from the same HTML. */
  renderedAt: number;
  children: ReactNode;
};

/** Turns themes on and off at their own times, also on a cached or open page. */
export default function ThemeProvider({
  themes,
  locale,
  renderedAt,
  children,
}: Props) {
  const [now, setNow] = useState(renderedAt);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const check = () => {
      const time = Date.now();
      setNow(time);
      const next = themes
        .flatMap((t) => [Date.parse(t.startsAt), Date.parse(t.endsAt)])
        .filter((at) => at > time);
      if (next.length > 0)
        timer = setTimeout(
          check,
          Math.min(MAX_TIMER_MS, Math.min(...next) - time + 500),
        );
    };
    check();
    return () => clearTimeout(timer);
  }, [themes]);

  return (
    <Shown.Provider value={pickTheme(themes, locale, now)}>
      {children}
    </Shown.Provider>
  );
}
