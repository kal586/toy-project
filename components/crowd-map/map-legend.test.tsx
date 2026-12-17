import { render, screen, within } from "@testing-library/react";
import { expect, test } from "vitest";

import { MapLegend } from "./map-legend";

test("4단계 이름과 사람 아이콘 수를 글자로도 알려 준다", () => {
  render(<MapLegend updatedAt="2026-12-17 10:35" />);
  const legend = screen.getByRole("region", { name: "혼잡도 범례" });
  const items = within(legend).getAllByRole("listitem");

  expect(items).toHaveLength(4);
  expect(items[0]).toHaveTextContent("여유");
  expect(items[0]).toHaveTextContent("사람 아이콘 1개");
  expect(items[3]).toHaveTextContent("붐빔");
  expect(items[3]).toHaveTextContent("사람 아이콘 4개");
});

test("서울시 기준 시각을 보여 준다", () => {
  render(<MapLegend updatedAt="2026-12-17 10:35" />);
  expect(screen.getByText("12월 17일 10:35")).toBeInTheDocument();
});

test("기준 시각이 없으면 아직 받지 못했다고 알려 준다", () => {
  render(<MapLegend updatedAt={null} />);
  expect(screen.getByText(/기준 시각을 아직 받지 못했습니다/)).toBeInTheDocument();
});
