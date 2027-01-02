"use client";

import { useEffect, useRef, useState } from "react";
import { grainAt, makeGrains, type ThemeEffect } from "@/lib/theme";
import { useTheme } from "./ThemeProvider";

/** The page settles first, then things start to fall. */
const START_MS = 350;
/** Visitors who come back later than this see it again. */
const AGAIN_MS = 30 * 60_000;
const STORAGE_KEY = "theme-fall";

function playedRecently(key: string) {
  try {
    const [seen, at] = (sessionStorage.getItem(STORAGE_KEY) ?? "").split("|");
    return seen === key && Date.now() - Number(at) < AGAIN_MS;
  } catch {
    return false;
  }
}

/**
 * Snow, petals or confetti for about 8 seconds on the home page, once per visit.
 * Never takes a click, and does not run for visitors who ask for less motion.
 */
export default function FallingLayer() {
  const theme = useTheme();
  const effect = theme?.effect;
  const key = theme ? `${theme.id}:${theme.version}` : "";
  const [run, setRun] = useState("");

  useEffect(() => {
    if (!effect?.imageUrls.length) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: ReturnType<typeof setTimeout>;
    const update = () => {
      clearTimeout(timer);
      if (document.hidden) return setRun("");
      if (calm.matches || playedRecently(key)) return;
      timer = setTimeout(() => {
        try {
          sessionStorage.setItem(STORAGE_KEY, `${key}|${Date.now()}`);
        } catch {
          // Storage is blocked: it plays again on the next visit.
        }
        setRun(key);
      }, START_MS);
    };
    update();
    document.addEventListener("visibilitychange", update);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, [effect, key]);

  return effect && run === key && key ? (
    <Fall effect={effect} onEnd={() => setRun("")} />
  ) : null;
}

function Fall({ effect, onEnd }: { effect: ThemeEffect; onEnd: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  // Refreshed page data must not start the fall over.
  const first = useRef({ effect, onEnd });

  useEffect(() => {
    const { effect, onEnd } = first.current;
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    // Sized once: phones change height while scrolling as their bars hide.
    const { clientWidth: width, clientHeight: height } = el;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    el.width = width * ratio;
    el.height = height * ratio;

    const images = new Map(
      effect.imageUrls.map((url) => {
        const image = new Image();
        image.src = url;
        return [url, image];
      }),
    );
    const grains = makeGrains(effect, width, Date.now());
    const length = Math.max(...grains.map((g) => g.delay + g.seconds));
    let start = 0;
    let frame = requestAnimationFrame(function draw(time) {
      start ||= time;
      const seconds = (time - start) / 1000;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, el.width, el.height);
      if (seconds >= length) return onEnd();
      for (const g of grains) {
        const at = grainAt(g, height, effect, seconds);
        const image = images.get(g.url);
        if (at.opacity <= 0 || !image?.naturalWidth) continue;
        const k = g.size / Math.max(image.naturalWidth, image.naturalHeight);
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        ctx.translate(at.x + g.size / 2, at.y + g.size / 2);
        ctx.rotate((at.rotate * Math.PI) / 180);
        ctx.scale(at.scaleX * k, k);
        ctx.globalAlpha = at.opacity;
        ctx.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2);
      }
      frame = requestAnimationFrame(draw);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <canvas
      ref={canvas}
      aria-hidden
      className="pointer-events-none fixed inset-0 z-50 h-full w-full"
    />
  );
}
