import { describe, expect, it } from "vitest";
import { isKnownStation, STATIONS } from "./stations";

describe("STATIONS", () => {
  it("이름이 겹치지 않고 좌표가 서울 부근이다", () => {
    expect(new Set(STATIONS.map((s) => s.name)).size).toBe(STATIONS.length);
    for (const s of STATIONS) {
      expect(s.lines.length).toBeGreaterThan(0);
      expect(s.lat).toBeGreaterThan(36.5);
      expect(s.lat).toBeLessThan(38.2);
      expect(s.lng).toBeGreaterThan(126);
      expect(s.lng).toBeLessThan(128);
    }
  });

  it("isKnownStation은 목록에 있는 이름만 통과시킨다", () => {
    expect(isKnownStation(STATIONS[0].name)).toBe(true);
    expect(isKnownStation("없는역")).toBe(false);
  });
});
