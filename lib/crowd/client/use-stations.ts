"use client";

import { useCallback, useEffect, useState } from "react";

import type { ApiError, Station, StationsResponse } from "@/lib/crowd/types";

export type UseStationsResult = {
  stations: Station[];
  status: "loading" | "ready" | "error";
  retry: () => void;
};

/** /api/stations에서 역 목록을 한 번 받는다. */
export function useStations(): UseStationsResult {
  const [state, setState] = useState<{ stations: Station[]; status: UseStationsResult["status"] }>({
    stations: [],
    status: "loading",
  });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/stations", { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) {
          const body = (await res.json().catch(() => null)) as ApiError | null;
          throw new Error(body?.error ?? `HTTP ${res.status}`);
        }
        return (await res.json()) as StationsResponse;
      })
      .then((data) => setState({ stations: data.stations, status: "ready" }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        console.error("역 목록을 불러오지 못했습니다", error);
        setState((prev) => ({ ...prev, status: "error" }));
      });
    return () => controller.abort();
  }, [attempt]);

  const retry = useCallback(() => {
    setState((prev) => ({ ...prev, status: "loading" }));
    setAttempt((n) => n + 1);
  }, []);
  return { ...state, retry };
}
