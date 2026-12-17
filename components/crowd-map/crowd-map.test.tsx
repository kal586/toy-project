import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";

import type { KakaoMapsApi } from "@/lib/kakao/types";

import { CrowdMap } from "./crowd-map";
import { FIXTURE_PLACES } from "./fixtures";

const sdk = vi.hoisted(() => ({
  key: "TEST_KEY" as string | undefined,
  load: vi.fn(),
}));

vi.mock("@/lib/kakao/load-sdk", () => ({
  getKakaoMapAppKey: () => sdk.key,
  loadKakaoMaps: (...args: unknown[]) => sdk.load(...args),
}));

vi.mock("./marker-image", () => ({
  renderMarkerImage: async () => ({
    dataUrl: "data:image/png;base64,AAAA",
    width: 80,
    height: 100,
    anchorX: 40,
    anchorY: 38,
  }),
}));

type Listener = () => void;

/** 호출 기록을 남기는 가짜 카카오맵 SDK. */
function createFakeMaps() {
  const created = {
    maps: 0,
    markers: [] as Array<{
      options: Record<string, unknown>;
      setImage: ReturnType<typeof vi.fn>;
    }>,
    overlays: [] as Array<{ setMap: ReturnType<typeof vi.fn> }>,
    clusterers: [] as Array<{
      options: Record<string, unknown>;
      addMarkers: ReturnType<typeof vi.fn>;
      removeMarkers: ReturnType<typeof vi.fn>;
      clear: ReturnType<typeof vi.fn>;
    }>,
    tilesets: [] as string[],
    overlayTypes: [] as unknown[],
    listeners: new Map<unknown, Listener>(),
  };

  class FakeMap {
    constructor() {
      created.maps += 1;
    }
    setBounds = vi.fn();
    setMaxLevel = vi.fn();
    addControl = vi.fn();
    relayout = vi.fn();
    addOverlayMapTypeId = (id: unknown) => created.overlayTypes.push(id);
  }
  class FakeMarker {
    options: Record<string, unknown>;
    setImage = vi.fn();
    setPosition = vi.fn();
    setZIndex = vi.fn();
    constructor(options: Record<string, unknown>) {
      this.options = options;
      created.markers.push(this);
    }
  }
  class FakeClusterer {
    options: Record<string, unknown>;
    addMarkers = vi.fn();
    removeMarkers = vi.fn();
    clear = vi.fn();
    constructor(options: Record<string, unknown>) {
      this.options = options;
      created.clusterers.push(this);
    }
  }
  class FakeOverlay {
    setMap = vi.fn();
    constructor() {
      created.overlays.push(this);
    }
  }

  const MapTypeId: Record<string, unknown> = {};
  const maps = {
    load: (callback: () => void) => callback(),
    Map: FakeMap,
    LatLng: class {
      constructor(
        public lat: number,
        public lng: number,
      ) {}
    },
    LatLngBounds: class {},
    Size: class {},
    Point: class {},
    MarkerImage: class {
      constructor(
        public src: string,
        public size: unknown,
        public options: unknown,
      ) {}
    },
    Marker: FakeMarker,
    CustomOverlay: FakeOverlay,
    MarkerClusterer: FakeClusterer,
    Tileset: Object.assign(class {}, {
      add: (id: string) => {
        created.tilesets.push(id);
        MapTypeId[id] = `tile:${id}`;
      },
    }),
    MapTypeId,
    ZoomControl: class {},
    ControlPosition: { RIGHT: "RIGHT" },
    event: {
      addListener: (target: unknown, _type: string, handler: Listener) => {
        created.listeners.set(target, handler);
      },
    },
  };
  return { maps: maps as unknown as KakaoMapsApi, created };
}

let fake: ReturnType<typeof createFakeMaps>;

beforeEach(() => {
  sdk.key = "TEST_KEY";
  fake = createFakeMaps();
  sdk.load.mockReset();
  sdk.load.mockResolvedValue(fake.maps);
});

const baseProps = {
  places: FIXTURE_PLACES.slice(0, 3),
  updatedAt: "2026-12-17 10:35",
  status: "ready" as const,
};

async function renderReady(props: Partial<Parameters<typeof CrowdMap>[0]> = {}) {
  const view = render(<CrowdMap {...baseProps} {...props} />);
  await waitFor(() => expect(fake.created.clusterers[0]?.addMarkers).toHaveBeenCalled());
  return view;
}

describe("앱 키", () => {
  test("키가 없으면 지도 자리에 설정 안내를 보이고 SDK를 부르지 않는다", () => {
    sdk.key = undefined;
    render(<CrowdMap {...baseProps} />);

    expect(screen.getByText("카카오맵 앱 키가 필요합니다")).toBeInTheDocument();
    expect(screen.getByText("NEXT_PUBLIC_KAKAO_MAP_APP_KEY")).toBeInTheDocument();
    expect(sdk.load).not.toHaveBeenCalled();
  });

  test("SDK 로딩이 실패하면 오류와 다시 시도를 보이고, 누르면 다시 불러온다", async () => {
    sdk.load.mockRejectedValueOnce(new Error("network"));
    render(<CrowdMap {...baseProps} />);

    const retry = await screen.findByRole("button", { name: "다시 시도" });
    expect(screen.getByText("지도를 불러오지 못했습니다")).toBeInTheDocument();

    fireEvent.click(retry);
    await waitFor(() => expect(fake.created.maps).toBe(1));
    expect(sdk.load).toHaveBeenCalledTimes(2);
  });
});

describe("지도 구성", () => {
  test("서울 전체 범위로 지도, 파스텔 덧칠 타일셋, 묶음을 한 번씩 만든다", async () => {
    await renderReady();

    expect(fake.created.maps).toBe(1);
    expect(fake.created.tilesets).toEqual(["PASTEL_WASH"]);
    expect(fake.created.overlayTypes).toEqual(["tile:PASTEL_WASH"]);
    expect(fake.created.clusterers).toHaveLength(1);
  });

  test("지역마다 마커를 하나씩 묶음에 넣는다", async () => {
    await renderReady();
    expect(fake.created.markers).toHaveLength(3);
    const [added] = fake.created.clusterers[0].addMarkers.mock.calls[0];
    expect(added).toHaveLength(3);
  });

  test("마커를 누르면 그 지역 코드로 onSelectPlace를 부른다", async () => {
    const onSelectPlace = vi.fn();
    await renderReady({ onSelectPlace });

    const marker = fake.created.markers[1];
    act(() => fake.created.listeners.get(marker)?.());
    expect(onSelectPlace).toHaveBeenCalledWith(FIXTURE_PLACES[1].code);
  });

  test("선택이나 데이터가 바뀌어도 지도와 묶음을 다시 만들지 않는다", async () => {
    const view = await renderReady();

    view.rerender(
      <CrowdMap {...baseProps} selectedCode={FIXTURE_PLACES[0].code} />,
    );
    await waitFor(() =>
      expect(fake.created.markers[0].setImage).toHaveBeenCalled(),
    );
    view.rerender(
      <CrowdMap
        {...baseProps}
        places={FIXTURE_PLACES.slice(0, 2)}
        selectedCode={null}
      />,
    );
    await waitFor(() =>
      expect(fake.created.clusterers[0].removeMarkers).toHaveBeenCalled(),
    );

    expect(fake.created.maps).toBe(1);
    expect(fake.created.clusterers).toHaveLength(1);
    expect(fake.created.markers).toHaveLength(3);
  });

  test("사라진 지역의 마커만 묶음에서 뺀다", async () => {
    const view = await renderReady();
    view.rerender(<CrowdMap {...baseProps} places={FIXTURE_PLACES.slice(0, 2)} />);
    await waitFor(() =>
      expect(fake.created.clusterers[0].removeMarkers).toHaveBeenCalled(),
    );
    const [removed] = fake.created.clusterers[0].removeMarkers.mock.calls[0];
    expect(removed).toEqual([fake.created.markers[2]]);
  });
});

describe("현재 위치", () => {
  test("userLocation이 있으면 표시만 더하고, 없어지면 지운다", async () => {
    const view = await renderReady({ userLocation: { lat: 37.55, lng: 126.97 } });
    await waitFor(() => expect(fake.created.overlays).toHaveLength(1));
    expect(fake.created.overlays[0].setMap).toHaveBeenCalledWith(
      expect.anything(),
    );

    view.rerender(<CrowdMap {...baseProps} userLocation={null} />);
    expect(fake.created.overlays[0].setMap).toHaveBeenLastCalledWith(null);
  });
});

describe("상태 표시", () => {
  test("loading이면 불러오는 중 안내를 보이고 지도 조작을 가로막지 않는다", async () => {
    await renderReady({ status: "loading" });
    const notice = screen.getByRole("status");
    expect(notice).toHaveTextContent("혼잡도를 불러오는 중");
    expect(notice).toHaveClass("pointer-events-none");
  });

  test("error면 오류 안내와 다시 시도를 보이고 onRetry를 부른다", async () => {
    const onRetry = vi.fn();
    await renderReady({ status: "error", onRetry });

    expect(screen.getByRole("alert")).toHaveTextContent("혼잡도를 불러오지 못했습니다");
    fireEvent.click(screen.getByRole("button", { name: "다시 시도" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  test("ready이고 지역이 없으면 빈 상태 문구를 보인다", async () => {
    render(<CrowdMap {...baseProps} places={[]} />);
    expect(await screen.findByText(/보여 줄 지역이 아직 없습니다/)).toBeInTheDocument();
  });

  test("범례와 기준 시각은 항상 보인다", async () => {
    await renderReady();
    expect(screen.getByRole("region", { name: "혼잡도 범례" })).toBeInTheDocument();
    expect(screen.getByText("12월 17일 10:35")).toBeInTheDocument();
  });
});
