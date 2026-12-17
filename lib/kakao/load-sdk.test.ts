import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import {
  buildSdkUrl,
  getKakaoMapAppKey,
  loadKakaoMaps,
  resetKakaoMapsLoaderForTest,
} from "./load-sdk";

beforeEach(() => {
  resetKakaoMapsLoaderForTest();
  delete window.kakao;
  document.head.innerHTML = "";
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("getKakaoMapAppKey", () => {
  test("환경 변수가 없거나 비어 있으면 undefined", () => {
    vi.stubEnv("NEXT_PUBLIC_KAKAO_MAP_APP_KEY", "");
    expect(getKakaoMapAppKey()).toBeUndefined();
    vi.stubEnv("NEXT_PUBLIC_KAKAO_MAP_APP_KEY", "   ");
    expect(getKakaoMapAppKey()).toBeUndefined();
  });

  test("값이 있으면 앞뒤 공백을 지워 돌려준다", () => {
    vi.stubEnv("NEXT_PUBLIC_KAKAO_MAP_APP_KEY", " abc123 ");
    expect(getKakaoMapAppKey()).toBe("abc123");
  });
});

test("SDK 주소는 autoload=false와 clusterer 라이브러리를 요청한다", () => {
  const url = new URL(buildSdkUrl("KEY"));
  expect(url.origin + url.pathname).toBe("https://dapi.kakao.com/v2/maps/sdk.js");
  expect(url.searchParams.get("appkey")).toBe("KEY");
  expect(url.searchParams.get("autoload")).toBe("false");
  expect(url.searchParams.get("libraries")).toBe("clusterer");
});

describe("loadKakaoMaps", () => {
  test("스크립트가 로드되면 kakao.maps.load 콜백 뒤에 maps를 돌려준다", async () => {
    const maps = { load: vi.fn((callback: () => void) => callback()) };
    const promise = loadKakaoMaps("KEY");

    const script = document.head.querySelector("script");
    expect(script?.src).toContain("autoload=false");
    window.kakao = { maps: maps as never };
    script?.onload?.(new Event("load"));

    await expect(promise).resolves.toBe(maps);
    expect(maps.load).toHaveBeenCalledOnce();
  });

  test("여러 번 불러도 스크립트는 한 번만 넣는다", async () => {
    const maps = { load: (callback: () => void) => callback() };
    const first = loadKakaoMaps("KEY");
    const second = loadKakaoMaps("KEY");
    expect(second).toBe(first);

    window.kakao = { maps: maps as never };
    document.head.querySelector("script")?.onload?.(new Event("load"));
    await first;
    expect(document.head.querySelectorAll("script")).toHaveLength(1);
  });

  test("스크립트를 못 받으면 거부하고, 다음 호출에서 다시 시도한다", async () => {
    const failed = loadKakaoMaps("KEY");
    document.head.querySelector("script")?.onerror?.(new Event("error"));
    await expect(failed).rejects.toThrow("카카오맵 SDK");

    const retry = loadKakaoMaps("KEY");
    expect(retry).not.toBe(failed);
    expect(document.head.querySelectorAll("script")).toHaveLength(1);
    document.head.querySelector("script")?.onerror?.(new Event("error"));
    await expect(retry).rejects.toThrow();
  });
});
