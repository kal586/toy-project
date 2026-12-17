"use client";

import { useCallback, useEffect, useState } from "react";

import type { LatLng } from "./nearest-station";

/**
 * checking: 아직 브라우저 답을 기다리는 중
 * granted: 위치를 얻음
 * denied: 사용자가 권한을 거부함
 * unavailable: 위치를 얻을 수 없음(시간 초과, 신호 없음)
 * unsupported: 브라우저가 위치 기능을 지원하지 않음
 */
export type GeolocationStatus =
  | "checking"
  | "granted"
  | "denied"
  | "unavailable"
  | "unsupported";

export type UseGeolocationResult = {
  status: GeolocationStatus;
  /** 허락했을 때만 값이 있다. */
  location: LatLng | null;
  /** 위치를 다시 요청한다. */
  retry: () => void;
};

const supportsGeolocation = () =>
  typeof navigator !== "undefined" && "geolocation" in navigator;

/**
 * 앱이 열릴 때 한 번 현재 위치를 요청한다. 위치를 계속 추적하지 않는다.
 * 사용자가 허락하지 않으면 location은 null로 남는다.
 */
export function useGeolocation(): UseGeolocationResult {
  const [state, setState] = useState<{ status: GeolocationStatus; location: LatLng | null }>({
    status: "checking",
    location: null,
  });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!supportsGeolocation()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- 브라우저 기능 유무는 마운트 뒤에만 알 수 있다
      setState({ status: "unsupported", location: null });
      return;
    }
    let cancelled = false;
    setState({ status: "checking", location: null });
    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (cancelled) return;
        setState({
          status: "granted",
          location: { lat: position.coords.latitude, lng: position.coords.longitude },
        });
      },
      (error) => {
        if (cancelled) return;
        setState({
          status: error.code === error.PERMISSION_DENIED ? "denied" : "unavailable",
          location: null,
        });
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 },
    );
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  return { ...state, retry };
}
