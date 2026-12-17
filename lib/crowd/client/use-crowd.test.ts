import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { CrowdResponse, PlaceCrowd } from "@/lib/crowd/types";
import { CROWD_REFRESH_MS, useCrowd } from "./use-crowd";

const place = (level: PlaceCrowd["level"], updatedAt: string): PlaceCrowd => ({
  code: "POI014",
  name: "강남역",
  lat: 37.498,
  lng: 127.028,
  level,
  message: "안내",
  populationMin: 76000,
  populationMax: 78000,
  updatedAt,
  forecasts: [],
});

const ok = (body: CrowdResponse) => new Response(JSON.stringify(body), { status: 200 });

describe("useCrowd", () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("처음 받은 혼잡도를 보여 주고 5분 뒤 새 값으로 바꾼다", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(ok({ updatedAt: "2026-12-17 10:35", places: [place("보통", "2026-12-17 10:35")], failedCodes: [] }))
      .mockResolvedValueOnce(ok({ updatedAt: "2026-12-17 10:40", places: [place("붐빔", "2026-12-17 10:40")], failedCodes: [] }));
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() => useCrowd());
    expect(result.current.status).toBe("loading");
    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(result.current.places[0].level).toBe("보통");

    await act(async () => {
      await vi.advanceTimersByTimeAsync(CROWD_REFRESH_MS);
    });
    await waitFor(() => expect(result.current.updatedAt).toBe("2026-12-17 10:40"));
    expect(result.current.places[0].level).toBe("붐빔");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("처음부터 실패하면 오류 상태가 되고 다시 시도로 회복한다", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: "down" }), { status: 502 }))
      .mockResolvedValueOnce(ok({ updatedAt: "2026-12-17 10:35", places: [place("여유", "2026-12-17 10:35")], failedCodes: [] }));
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "error").mockImplementation(() => {});

    const { result } = renderHook(() => useCrowd());
    await waitFor(() => expect(result.current.status).toBe("error"));

    act(() => result.current.retry());
    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(result.current.places).toHaveLength(1);
  });

  it("다시 받기가 실패해도 마지막으로 받은 혼잡도를 유지한다", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(ok({ updatedAt: "2026-12-17 10:35", places: [place("보통", "2026-12-17 10:35")], failedCodes: [] }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: "down" }), { status: 502 }));
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "error").mockImplementation(() => {});

    const { result } = renderHook(() => useCrowd());
    await waitFor(() => expect(result.current.status).toBe("ready"));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(CROWD_REFRESH_MS);
    });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(result.current.status).toBe("ready");
    expect(result.current.places[0].level).toBe("보통");
  });
});
