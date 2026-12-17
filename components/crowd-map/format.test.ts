import { expect, test } from "vitest";

import { formatUpdatedAt } from "./format";

test("서울시 기준 시각을 월 일 시:분으로 바꾼다", () => {
  expect(formatUpdatedAt("2026-12-17 10:35")).toBe("12월 17일 10:35");
  expect(formatUpdatedAt("2026-01-05 09:05")).toBe("1월 5일 09:05");
});

test("예상과 다른 형식이면 받은 문자열을 그대로 돌려준다", () => {
  expect(formatUpdatedAt("어제 저녁")).toBe("어제 저녁");
});
