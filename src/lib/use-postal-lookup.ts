"use client";

import { useState, useCallback, useRef, useEffect } from "react";

type ZipcloudResult = {
  address1: string; // prefecture
  address2: string; // city
  address3: string; // town
};

type ZipcloudResponse = {
  status: number;
  results: ZipcloudResult[] | null;
};

export function usePostalLookup() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const lookup = useCallback(
    async (postalCode: string): Promise<string | null> => {
      const clean = postalCode.replace(/[^0-9]/g, "");
      if (clean.length !== 7) return null;

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setError(null);

      try {
        const res = await fetch(
          `https://zipcloud.ibsnet.co.jp/api/search?zipcode=${clean}`,
          { signal: controller.signal },
        );
        const data: ZipcloudResponse = await res.json();

        if (data.results && data.results.length > 0) {
          const r = data.results[0];
          const address = `${r.address1}${r.address2}${r.address3}`;
          setLoading(false);
          return address;
        } else {
          setError("not_found");
          setLoading(false);
          return null;
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setError("not_found");
          setLoading(false);
        }
        return null;
      }
    },
    [],
  );

  return { lookup, loading, error, clearError: () => setError(null) };
}
