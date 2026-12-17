import { describe, expect, test } from "vitest";

import type { Station } from "@/lib/crowd/types";
import { distanceMeters, findNearestStation } from "./nearest-station";

const stations: Station[] = [
  { name: "강남", lines: ["2호선", "신분당선"], lat: 37.4979, lng: 127.0276 },
  { name: "역삼", lines: ["2호선"], lat: 37.5007, lng: 127.0366 },
  { name: "서울역", lines: ["1호선", "4호선"], lat: 37.5547, lng: 126.9707 },
];

describe("distanceMeters", () => {
  test("같은 좌표는 거리가 0이다", () => {
    expect(distanceMeters(stations[0], stations[0])).toBe(0);
  });

  test("강남역과 역삼역은 약 900m 떨어져 있다", () => {
    const d = distanceMeters(stations[0], stations[1]);
    expect(d).toBeGreaterThan(800);
    expect(d).toBeLessThan(1000);
  });
});

describe("findNearestStation", () => {
  test("가장 가까운 역을 고른다", () => {
    expect(findNearestStation({ lat: 37.4985, lng: 127.029 }, stations)?.name).toBe("강남");
    expect(findNearestStation({ lat: 37.5535, lng: 126.9725 }, stations)?.name).toBe("서울역");
  });

  test("목록 순서와 상관없이 같은 결과를 낸다", () => {
    const here = { lat: 37.5, lng: 127.036 };
    expect(findNearestStation(here, [...stations].reverse())?.name).toBe("역삼");
  });

  test("역 목록이 비어 있으면 null이다", () => {
    expect(findNearestStation({ lat: 37.5, lng: 127 }, [])).toBeNull();
  });
});
