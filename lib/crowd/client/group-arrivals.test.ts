import { expect, test } from "vitest";

import type { TrainArrival } from "@/lib/crowd/types";
import { groupArrivals } from "./group-arrivals";

const train = (line: string, direction: string, message: string): TrainArrival => ({
  line,
  direction,
  message,
  receivedAt: "2026-12-17 10:00:00",
});

test("노선과 방면이 같은 열차를 묶고 처음 나온 순서를 지킨다", () => {
  const groups = groupArrivals([
    train("2호선", "성수행 - 역삼방면", "3분 후"),
    train("신분당선", "광교행 - 양재방면", "전역 도착"),
    train("2호선", "성수행 - 역삼방면", "9분 후"),
    train("2호선", "내선순환", "1분 후"),
  ]);

  expect(groups.map((g) => [g.line, g.direction, g.arrivals.length])).toEqual([
    ["2호선", "성수행 - 역삼방면", 2],
    ["신분당선", "광교행 - 양재방면", 1],
    ["2호선", "내선순환", 1],
  ]);
});

test("열차가 없으면 빈 배열이다", () => {
  expect(groupArrivals([])).toEqual([]);
});
