"use client";

import { useCallback, useEffect, useState } from "react";

import type { ApiError, CrowdResponse, PlaceCrowd } from "@/lib/crowd/types";

/** The Seoul API refreshes every place at once, about every five minutes. */
export const CROWD_REFRESH_MS = 5 * 60 * 1000;

export type UseCrowdResult = {
  places: PlaceCrowd[];
  updatedAt: string | null;
  /** "loading" only before the first successful load; later refreshes keep the last data. */
  status: "loading" | "ready" | "error";
  retry: () => void;
};

/** /api/crowd를 처음 한 번 받고, 열려 있는 동안 5분마다 다시 받는다. */
export function useCrowd(): UseCrowdResult {
  const [state, setState] = useState<Omit<UseCrowdResult, "retry">>({
    places: [],
    updatedAt: null,
    status: "loading",
  });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let controller = new AbortController();

    const load = () => {
      controller.abort();
      controller = new AbortController();
      const { signal } = controller;
      fetch("/api/crowd", { signal })
        .then(async (res) => {
          if (!res.ok) {
            const body = (await res.json().catch(() => null)) as ApiError | null;
            throw new Error(body?.error ?? `HTTP ${res.status}`);
          }
          return (await res.json()) as CrowdResponse;
        })
        .then((data) => setState({ places: data.places, updatedAt: data.updatedAt, status: "ready" }))
        .catch((error: unknown) => {
          if (signal.aborted) return;
          console.error("혼잡도를 불러오지 못했습니다", error);
          // Keep showing the last good data when a background refresh fails.
          setState((prev) => (prev.places.length > 0 ? prev : { ...prev, status: "error" }));
        });
    };

    load();
    const timer = setInterval(load, CROWD_REFRESH_MS);
    return () => {
      clearInterval(timer);
      controller.abort();
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setState((prev) => ({ ...prev, status: "loading" }));
    setAttempt((n) => n + 1);
  }, []);

  return { ...state, retry };
}
