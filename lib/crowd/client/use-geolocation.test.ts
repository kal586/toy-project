import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { useGeolocation } from "./use-geolocation";

afterEach(() => {
  vi.unstubAllGlobals();
});

const stubGeolocation = (getCurrentPosition: Geolocation["getCurrentPosition"]) =>
  vi.stubGlobal("navigator", { geolocation: { getCurrentPosition } });

test("허락하면 좌표를 돌려준다", async () => {
  stubGeolocation((success) =>
    success({ coords: { latitude: 37.5, longitude: 127.0 } } as GeolocationPosition),
  );
  const { result } = renderHook(() => useGeolocation());
  await waitFor(() => expect(result.current.status).toBe("granted"));
  expect(result.current.location).toEqual({ lat: 37.5, lng: 127.0 });
});

test("답을 기다리는 동안은 checking이고 위치는 null이다", () => {
  stubGeolocation(() => {});
  const { result } = renderHook(() => useGeolocation());
  expect(result.current).toMatchObject({ status: "checking", location: null });
});

test("권한을 거부하면 denied이고 위치는 null이다", async () => {
  stubGeolocation((_ok, fail) =>
    fail?.({ code: 1, PERMISSION_DENIED: 1 } as GeolocationPositionError),
  );
  const { result } = renderHook(() => useGeolocation());
  await waitFor(() => expect(result.current.status).toBe("denied"));
  expect(result.current.location).toBeNull();
});

test("시간 초과 같은 실패는 unavailable이다", async () => {
  stubGeolocation((_ok, fail) =>
    fail?.({ code: 3, PERMISSION_DENIED: 1 } as GeolocationPositionError),
  );
  const { result } = renderHook(() => useGeolocation());
  await waitFor(() => expect(result.current.status).toBe("unavailable"));
});

test("브라우저가 지원하지 않으면 unsupported이다", async () => {
  vi.stubGlobal("navigator", {});
  const { result } = renderHook(() => useGeolocation());
  await waitFor(() => expect(result.current.status).toBe("unsupported"));
});

test("retry는 위치를 다시 요청한다", async () => {
  const getCurrentPosition = vi.fn<Geolocation["getCurrentPosition"]>((_ok, fail) =>
    fail?.({ code: 2, PERMISSION_DENIED: 1 } as GeolocationPositionError),
  );
  stubGeolocation(getCurrentPosition);
  const { result } = renderHook(() => useGeolocation());
  await waitFor(() => expect(result.current.status).toBe("unavailable"));
  act(() => result.current.retry());
  await waitFor(() => expect(getCurrentPosition).toHaveBeenCalledTimes(2));
});
