import { afterEach, beforeEach, expect, test, vi } from "vitest";

import {
  loadPlaceImageCodes,
  resetPlaceImageIndexForTest,
} from "./place-image-index";

beforeEach(() => resetPlaceImageIndexForTest());
afterEach(() => vi.unstubAllGlobals());

test("index.json의 코드를 집합으로 돌려주고 한 번만 요청한다", async () => {
  const fetchMock = vi.fn(async () =>
    Response.json({ codes: ["POI008", "POI060"] }),
  );
  vi.stubGlobal("fetch", fetchMock);

  const first = await loadPlaceImageCodes();
  await loadPlaceImageCodes();
  expect(first).toEqual(new Set(["POI008", "POI060"]));
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test("목록을 못 읽으면 null을 돌려준다(요청해 보고 실패하면 대체 이미지를 쓴다)", async () => {
  vi.stubGlobal("fetch", async () => new Response("", { status: 404 }));
  expect(await loadPlaceImageCodes()).toBeNull();

  resetPlaceImageIndexForTest();
  vi.stubGlobal("fetch", async () => {
    throw new Error("offline");
  });
  expect(await loadPlaceImageCodes()).toBeNull();
});

test("형식이 다르면 null", async () => {
  vi.stubGlobal("fetch", async () => Response.json({ codes: "POI008" }));
  expect(await loadPlaceImageCodes()).toBeNull();
});
