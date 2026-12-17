"use client";

import { useCallback, useEffect, useState } from "react";

import type { ApiError, ArrivalsResponse } from "@/lib/crowd/types";

export type UseArrivalsResult = {
  status: "idle" | "loading" | "error" | "ready";
  data: ArrivalsResponse | null;
  /** 같은 역의 도착 정보를 다시 받는다. */
  refresh: () => void;
};

/**
 * 출발역이 바뀔 때와 refresh를 부를 때만 /api/arrivals를 호출한다.
 * 자동으로 반복 호출하지 않는다.
 */
export function useArrivals(stationName: string | null): UseArrivalsResult {
  const [state, setState] = useState<{
    status: UseArrivalsResult["status"];
    data: ArrivalsResponse | null;
  }>({ status: "idle", data: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!stationName) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- 출발역이 비면 이전 결과를 지운다
      setState({ status: "idle", data: null });
      return;
    }
    const controller = new AbortController();
    setState({ status: "loading", data: null });
    fetch(`/api/arrivals?station=${encodeURIComponent(stationName)}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) {
          const body = (await res.json().catch(() => null)) as ApiError | null;
          throw new Error(body?.error ?? `HTTP ${res.status}`);
        }
        return (await res.json()) as ArrivalsResponse;
      })
      .then((data) => setState({ status: "ready", data }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        console.error("열차 도착 정보를 불러오지 못했습니다", error);
        setState({ status: "error", data: null });
      });
    return () => controller.abort();
  }, [stationName, attempt]);

  const refresh = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...state, refresh };
}
