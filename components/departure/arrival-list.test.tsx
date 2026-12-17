import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";

import type { ArrivalsResponse } from "@/lib/crowd/types";
import { ArrivalList } from "./arrival-list";

const data: ArrivalsResponse = {
  station: "강남",
  fetchedAt: "2026-12-17T01:30:05.000Z",
  arrivals: [
    { line: "2호선", direction: "성수행 - 역삼방면", message: "3분 후", receivedAt: "2026-12-17 10:29:40" },
    { line: "2호선", direction: "성수행 - 역삼방면", message: "9분 후", receivedAt: "2026-12-17 10:29:41" },
    { line: "신분당선", direction: "광교행 - 양재방면", message: "전역 도착", receivedAt: "2026-12-17 10:29:50" },
  ],
};

test("불러오는 중에는 로딩 상태를 보여 준다", () => {
  render(<ArrivalList stationName="강남" status="loading" data={null} onRefresh={() => {}} />);
  expect(screen.getByRole("status", { name: /불러오는 중/ })).toBeInTheDocument();
});

test("오류에서는 안내와 다시 시도 버튼을 보여 주고, 누르면 새로 받는다", async () => {
  const onRefresh = vi.fn();
  render(<ArrivalList stationName="강남" status="error" data={null} onRefresh={onRefresh} />);
  expect(screen.getByText("열차 도착 정보를 불러오지 못했습니다")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "다시 시도" }));
  expect(onRefresh).toHaveBeenCalledOnce();
});

test("들어오는 열차가 없으면 빈 상태 문구를 보여 준다", () => {
  render(
    <ArrivalList
      stationName="강남"
      status="ready"
      data={{ ...data, arrivals: [] }}
      onRefresh={() => {}}
    />,
  );
  expect(screen.getByText("들어오는 열차가 없습니다")).toBeInTheDocument();
});

test("정상일 때 노선과 방면별로 묶어 도착 안내와 받은 시각을 보여 준다", async () => {
  const onRefresh = vi.fn();
  render(<ArrivalList stationName="강남" status="ready" data={data} onRefresh={onRefresh} />);

  expect(screen.getAllByText("2호선")).toHaveLength(1);
  expect(screen.getByText("성수행 - 역삼방면")).toBeInTheDocument();
  expect(screen.getByText("3분 후")).toBeInTheDocument();
  expect(screen.getByText("9분 후")).toBeInTheDocument();
  expect(screen.getByText("전역 도착")).toBeInTheDocument();
  expect(screen.getByText("10:29:40")).toBeInTheDocument();
  expect(screen.getByText("받은 시각 10:30:05")).toBeInTheDocument();

  await userEvent.click(screen.getByRole("button", { name: "새로 고침" }));
  expect(onRefresh).toHaveBeenCalledOnce();
});
