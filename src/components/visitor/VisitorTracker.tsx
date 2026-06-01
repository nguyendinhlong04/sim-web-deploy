"use client";

import { useEffect, useRef, useCallback } from "react";
import { usePathname } from "next/navigation";

const HEARTBEAT_INTERVAL = 30_000;

function getSessionId(): string {
  let sid = sessionStorage.getItem("_track_sid");
  if (!sid) {
    sid = crypto.randomUUID();
    sessionStorage.setItem("_track_sid", sid);
  }
  return sid;
}

function hasUtmParams(): boolean {
  const params = new URLSearchParams(window.location.search);
  return params.has("utm_source");
}

let sessionPromise: Promise<void> | null = null;
let sessionHadUtm = false;

export default function VisitorTracker() {
  const pathname = usePathname();
  const trackId = useRef<string | null>(null);
  const activeStart = useRef(performance.now());
  const accumulated = useRef(0);
  const lastSentDuration = useRef(0);
  const heartbeatTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const prevPathname = useRef<string | null>(null);
  const pageviewInFlight = useRef(false);
  const pendingPath = useRef<string | null>(null);

  const getDuration = useCallback(() => {
    const base = accumulated.current;
    if (!document.hidden) {
      return base + (performance.now() - activeStart.current);
    }
    return base;
  }, []);

  const sendHeartbeat = useCallback(
    (useSendBeacon = false) => {
      const sid = sessionStorage.getItem("_track_sid");
      const tid = trackId.current;
      if (!sid || !tid) return;

      const durationMs = getDuration();
      const duration = Math.round(durationMs / 1000);
      const prevDuration = lastSentDuration.current;
      if (duration <= 0 && prevDuration <= 0) return;

      const payload = JSON.stringify({
        sessionId: sid,
        trackId: tid,
        duration,
        prevDuration,
      });

      lastSentDuration.current = duration;

      if (useSendBeacon && navigator.sendBeacon) {
        navigator.sendBeacon(
          "/api/track/heartbeat",
          new Blob([payload], { type: "application/json" })
        );
      } else {
        fetch("/api/track/heartbeat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
          keepalive: true,
        }).catch(() => {});
      }
    },
    [getDuration]
  );

  const startHeartbeat = useCallback(() => {
    if (heartbeatTimer.current) clearInterval(heartbeatTimer.current);
    heartbeatTimer.current = setInterval(() => {
      if (!document.hidden) sendHeartbeat(false);
    }, HEARTBEAT_INTERVAL);
  }, [sendHeartbeat]);

  const ensureSession = useCallback(() => {
    const currentHasUtm = hasUtmParams();
    if (sessionPromise && (sessionHadUtm || !currentHasUtm)) {
      return sessionPromise;
    }

    if (currentHasUtm) sessionHadUtm = true;

    const sid = getSessionId();
    sessionPromise = fetch("/api/track/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId: sid,
        landingPage: window.location.href,
        language: navigator.language,
        screenWidth: window.screen.width,
        screenHeight: window.screen.height,
      }),
    })
      .then(() => {})
      .catch(() => {});
    return sessionPromise;
  }, []);

  const trackPageview = useCallback(
    async (urlPath: string) => {
      // Always record the latest requested path. If a previous pageview request
      // is still in flight, return now — the in-flight loop will pick this up
      // when it finishes, so fast navigations aren't dropped and trackId never
      // stays pointing at a stale page.
      pendingPath.current = urlPath;
      if (pageviewInFlight.current) return;
      pageviewInFlight.current = true;

      try {
        while (pendingPath.current) {
          const path = pendingPath.current;
          pendingPath.current = null;

          const sid = getSessionId();
          await ensureSession();

          accumulated.current = 0;
          activeStart.current = performance.now();
          lastSentDuration.current = 0;

          try {
            const res = await fetch("/api/track/pageview", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                sessionId: sid,
                urlPath: path,
                referrer: document.referrer || null,
              }),
            });
            const data = await res.json();
            trackId.current = data.trackId ?? null;
          } catch {
            trackId.current = null;
          }
        }
      } finally {
        pageviewInFlight.current = false;
      }

      startHeartbeat();
    },
    [startHeartbeat, ensureSession]
  );

  useEffect(() => {
    if (prevPathname.current && prevPathname.current !== pathname) {
      sendHeartbeat(true);
    }
    prevPathname.current = pathname;
    trackPageview(pathname);

    return () => {
      if (heartbeatTimer.current) clearInterval(heartbeatTimer.current);
    };
  }, [pathname, trackPageview, sendHeartbeat]);

  useEffect(() => {
    const onVisChange = () => {
      if (document.hidden) {
        accumulated.current += performance.now() - activeStart.current;
        sendHeartbeat(false);
      } else {
        activeStart.current = performance.now();
      }
    };

    const onPageHide = () => {
      accumulated.current += performance.now() - activeStart.current;
      sendHeartbeat(true);
    };

    document.addEventListener("visibilitychange", onVisChange);
    window.addEventListener("pagehide", onPageHide);

    return () => {
      document.removeEventListener("visibilitychange", onVisChange);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [sendHeartbeat]);

  return null;
}
