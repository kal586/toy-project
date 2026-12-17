import { expect, test } from "vitest";

import { stationLabel } from "./station-label";

test("역 이름에 역을 한 번만 붙인다", () => {
  expect(stationLabel("강남")).toBe("강남역");
  expect(stationLabel("서울역")).toBe("서울역");
});
