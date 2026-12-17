import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";

import type { ArrivalsResponse, StationsResponse } from "@/lib/crowd/types";
import { DeparturePanel } from "./departure-panel";

const stations: StationsResponse = {
  stations: [
    { name: "강남", lines: ["2호선", "신분당선"], lat: 37.4979, lng: 127.0276 },
    { name: "서울", lines: ["1호선", "4호선"], lat: 37.5547, lng: 126.9707 },
  ],
};

const arrivalsFor = (station: string): ArrivalsResponse => ({
  station,
  fetchedAt: "2026-12-17T01:30:05.000Z",
  arrivals: [
    { line: "2호선", direction: "성수행", message: `${station} 3분 후`, receivedAt: "2026-12-17 10:29:40" },
  ],
});

const json = (body: unknown, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(body), { status }));

let fetchMock: ReturnType<typeof vi.fn>;
let arrivalsFail = false;

beforeAll(() => {
  // cmdk와 base-ui가 jsdom에 없는 API를 부른다.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView ??= () => {};
});

beforeEach(() => {
  arrivalsFail = false;
  fetchMock = vi.fn((input: RequestInfo | URL) => {
    const url = String(input);
    if (url.startsWith("/api/stations")) return json(stations);
    if (url.startsWith("/api/arrivals")) {
      if (arrivalsFail) return json({ error: "boom" }, 502);
      const station = new URL(url, "http://x").searchParams.get("station")!;
      return json(arrivalsFor(station));
    }
    return json({ error: "not found" }, 404);
  });
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const arrivalCalls = () =>
  fetchMock.mock.calls.filter(([u]) => String(u).startsWith("/api/arrivals"));

test("위치가 있으면 가장 가까운 역을 출발역으로 정하고 도착 정보를 받는다", async () => {
  render(<DeparturePanel location={{ lat: 37.4985, lng: 127.029 }} locationStatus="granted" />);

  expect(await screen.findByText("강남 3분 후")).toBeInTheDocument();
  expect(screen.getByRole("combobox")).toHaveTextContent("강남역");
  expect(screen.getByText("현재 위치에서 가장 가까운 역입니다.")).toBeInTheDocument();
  expect(arrivalCalls()).toHaveLength(1);
  expect(String(arrivalCalls()[0][0])).toBe("/api/arrivals?station=%EA%B0%95%EB%82%A8");
});

test("위치 권한을 거부하면 검색으로 역을 고르고, 고르기 전에는 도착 정보를 받지 않는다", async () => {
  render(<DeparturePanel location={null} locationStatus="denied" />);

  expect(screen.getByText(/위치 권한이 없어/)).toBeInTheDocument();
  await waitFor(() => expect(screen.getByRole("combobox")).toBeEnabled());
  expect(arrivalCalls()).toHaveLength(0);

  await userEvent.click(screen.getByRole("combobox"));
  await userEvent.type(screen.getByPlaceholderText("역 이름을 입력하세요"), "서울");
  await userEvent.click(await screen.findByRole("option", { name: /서울/ }));

  expect(await screen.findByText("서울 3분 후")).toBeInTheDocument();
  expect(screen.getByText("직접 고른 역입니다.")).toBeInTheDocument();
});

test("위치로 정해진 출발역도 검색으로 바꿀 수 있다", async () => {
  render(<DeparturePanel location={{ lat: 37.4985, lng: 127.029 }} locationStatus="granted" />);
  await screen.findByText("강남 3분 후");

  await userEvent.click(screen.getByRole("combobox"));
  await userEvent.click(await screen.findByRole("option", { name: /서울/ }));

  expect(await screen.findByText("서울 3분 후")).toBeInTheDocument();
  expect(screen.getByRole("combobox")).toHaveTextContent("서울역");
});

test("새로 고침을 눌러야만 도착 정보를 다시 받는다", async () => {
  render(<DeparturePanel location={{ lat: 37.4985, lng: 127.029 }} locationStatus="granted" />);
  await screen.findByText("강남 3분 후");
  expect(arrivalCalls()).toHaveLength(1);

  await userEvent.click(screen.getByRole("button", { name: "새로 고침" }));
  await waitFor(() => expect(arrivalCalls()).toHaveLength(2));
});

test("도착 정보를 받지 못하면 오류와 다시 시도를 보여 주고, 다시 시도하면 복구된다", async () => {
  arrivalsFail = true;
  render(<DeparturePanel location={{ lat: 37.4985, lng: 127.029 }} locationStatus="granted" />);

  expect(await screen.findByText("열차 도착 정보를 불러오지 못했습니다")).toBeInTheDocument();

  arrivalsFail = false;
  await userEvent.click(screen.getByRole("button", { name: "다시 시도" }));
  expect(await screen.findByText("강남 3분 후")).toBeInTheDocument();
});

test("역 목록을 불러오지 못하면 오류와 다시 시도를 보여 준다", async () => {
  fetchMock.mockImplementationOnce(() => json({ error: "boom" }, 500));
  render(<DeparturePanel location={null} locationStatus="unavailable" />);
  expect(await screen.findByText("역 목록을 불러오지 못했습니다")).toBeInTheDocument();
});
