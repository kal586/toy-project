import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import Home from "@/app/page";
import type { CrowdResponse, StationsResponse } from "@/lib/crowd/types";

// The real map needs the Kakao SDK; a stand-in exposes the props the page wires up.
vi.mock("@/components/crowd-map/crowd-map", () => ({
  CrowdMap: ({
    places,
    status,
    onSelectPlace,
  }: {
    places: CrowdResponse["places"];
    status: string;
    onSelectPlace?: (code: string) => void;
  }) => (
    <div data-testid="map" data-status={status}>
      {places.map((place) => (
        <button key={place.code} type="button" onClick={() => onSelectPlace?.(place.code)}>
          {place.name}
        </button>
      ))}
    </div>
  ),
}));

const crowd: CrowdResponse = {
  updatedAt: "2026-12-17 10:35",
  failedCodes: [],
  places: [
    {
      code: "POI014",
      name: "강남역",
      lat: 37.498,
      lng: 127.028,
      level: "약간 붐빔",
      message: "사람이 몰리고 있어요.",
      populationMin: 76000,
      populationMax: 78000,
      updatedAt: "2026-12-17 10:35",
      forecasts: [],
    },
  ],
};
const stations: StationsResponse = { stations: [{ name: "강남", lines: ["2호선"], lat: 37.498, lng: 127.028 }] };

beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.startsWith("/api/crowd")) return new Response(JSON.stringify(crowd));
      if (url.startsWith("/api/stations")) return new Response(JSON.stringify(stations));
      return new Response(JSON.stringify({ error: "unexpected" }), { status: 500 });
    }),
  );
  // Visitors who deny location still get the map and the station search.
  Object.defineProperty(navigator, "geolocation", {
    configurable: true,
    value: {
      getCurrentPosition: (_ok: PositionCallback, fail?: PositionErrorCallback | null) =>
        fail?.({ code: 1, message: "denied", PERMISSION_DENIED: 1 } as GeolocationPositionError),
    },
  });
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test("홈 화면은 혼잡도 지도와 출발역 패널을 함께 보여 준다", async () => {
  render(<Home />);

  expect(screen.getByRole("heading", { level: 1, name: "숨통" })).toBeInTheDocument();
  expect(screen.getByRole("complementary", { name: "출발역과 열차 도착" })).toBeInTheDocument();
  await waitFor(() => expect(screen.getByTestId("map")).toHaveAttribute("data-status", "ready"));
});

test("지도에서 지역을 고르면 그 지역의 상세가 열린다", async () => {
  const user = userEvent.setup();
  render(<Home />);

  await user.click(await screen.findByRole("button", { name: "강남역" }));

  const dialog = await screen.findByRole("dialog");
  expect(within(dialog).getByText("지역 상세")).toBeInTheDocument();
  expect(within(dialog).getByText("사람이 몰리고 있어요.")).toBeInTheDocument();
});
