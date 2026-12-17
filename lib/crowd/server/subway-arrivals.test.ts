import { describe, expect, it, vi } from "vitest";
import {
  ArrivalsQuotaError,
  ArrivalsUnavailableError,
  fetchArrivals,
  lineNameFromSubwayId,
  parseArrivals,
  subwayApiKeys,
  UNKNOWN_LINE_NAME,
} from "./subway-arrivals";

const success = {
  errorMessage: { status: 200, code: "INFO-000", message: "정상 처리되었습니다.", total: 2 },
  realtimeArrivalList: [
    {
      subwayId: "1002",
      statnNm: "강남",
      trainLineNm: "성수행 - 역삼방면",
      arvlMsg2: "3분 후 (선릉)",
      recptnDt: "2026-12-17 13:20:11",
    },
    {
      subwayId: "1077",
      statnNm: "강남",
      trainLineNm: "광교행 - 양재방면",
      arvlMsg2: "전역 도착",
      recptnDt: "2026-12-17 13:20:05",
    },
  ],
};

describe("lineNameFromSubwayId", () => {
  it("subwayId를 노선 이름으로 바꾼다", () => {
    expect(lineNameFromSubwayId("1002")).toBe("2호선");
    expect(lineNameFromSubwayId("1077")).toBe("신분당선");
    expect(lineNameFromSubwayId("1065")).toBe("공항철도");
    expect(lineNameFromSubwayId("1063")).toBe("경의중앙선");
    expect(lineNameFromSubwayId("9999")).toBe(UNKNOWN_LINE_NAME);
    expect(lineNameFromSubwayId(undefined)).toBe(UNKNOWN_LINE_NAME);
  });
});

describe("parseArrivals", () => {
  it("열차를 TrainArrival로 바꾼다", () => {
    expect(parseArrivals(success)).toEqual([
      {
        line: "2호선",
        direction: "성수행 - 역삼방면",
        message: "3분 후 (선릉)",
        receivedAt: "2026-12-17 13:20:11",
      },
      {
        line: "신분당선",
        direction: "광교행 - 양재방면",
        message: "전역 도착",
        receivedAt: "2026-12-17 13:20:05",
      },
    ]);
  });

  it("열차가 없다는 응답(INFO-200)은 빈 배열", () => {
    expect(parseArrivals({ status: 500, code: "INFO-200", message: "해당하는 데이터가 없습니다.", total: 0 })).toEqual([]);
    expect(parseArrivals({ errorMessage: { code: "INFO-200" } })).toEqual([]);
    expect(parseArrivals({ errorMessage: { code: "INFO-000" }, realtimeArrivalList: [] })).toEqual([]);
  });

  it("그 밖의 오류 코드나 이상한 모양은 ArrivalsUnavailableError", () => {
    expect(() => parseArrivals({ status: 500, code: "ERROR-300", message: "x" })).toThrow(ArrivalsUnavailableError);
    expect(() => parseArrivals(null)).toThrow(ArrivalsUnavailableError);
    expect(() => parseArrivals({})).toThrow(ArrivalsUnavailableError);
  });
});

describe("fetchArrivals", () => {
  const now = () => new Date("2026-12-17T04:20:30.000Z");

  it("역 이름을 인코딩해 조회하고 fetchedAt을 채운다", async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => new Response(JSON.stringify(success)));
    const result = await fetchArrivals("강남", "KEY", fetchMock, now);
    expect(String(fetchMock.mock.calls[0][0])).toBe(
      `http://swopenAPI.seoul.go.kr/api/subway/KEY/json/realtimeStationArrival/0/100/${encodeURIComponent("강남")}`,
    );
    expect(result.station).toBe("강남");
    expect(result.arrivals).toHaveLength(2);
    expect(result.fetchedAt).toBe("2026-12-17T04:20:30.000Z");
  });

  it("네트워크 실패나 HTTP 오류는 키를 드러내지 않는 ArrivalsUnavailableError", async () => {
    const boom = vi.fn(async () => {
      throw new Error("fail http://swopenAPI.seoul.go.kr/api/subway/SECRET/json");
    });
    const p1 = fetchArrivals("강남", "SECRET", boom as unknown as typeof fetch, now);
    await expect(p1).rejects.toBeInstanceOf(ArrivalsUnavailableError);
    await expect(p1).rejects.not.toThrow(/SECRET/);

    const http500 = vi.fn(async () => new Response("x", { status: 500 }));
    await expect(fetchArrivals("강남", "K", http500 as typeof fetch, now)).rejects.toBeInstanceOf(
      ArrivalsUnavailableError,
    );
  });
});

describe("키 폴백과 mock", () => {
  const quota = { status: 500, code: "ERROR-337", message: "일일 호출건수", total: 0 };
  const now = () => new Date("2026-12-17T04:20:30.000Z");

  it("첫 키가 한도(ERROR-337)를 넘으면 다음 키로 다시 시도한다", async () => {
    const fetchMock = vi.fn<typeof fetch>(async (url) =>
      String(url).includes("/K1/") ? new Response(JSON.stringify(quota)) : new Response(JSON.stringify(success)),
    );
    const result = await fetchArrivals("강남", ["K1", "K2"], fetchMock, now);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.arrivals).toHaveLength(2);
  });

  it("모든 키가 한도를 넘으면 ArrivalsQuotaError, 다른 오류는 키를 바꾸지 않는다", async () => {
    const allQuota = vi.fn<typeof fetch>(async () => new Response(JSON.stringify(quota)));
    await expect(fetchArrivals("강남", ["K1", "K2"], allQuota, now)).rejects.toBeInstanceOf(ArrivalsQuotaError);
    expect(allQuota).toHaveBeenCalledTimes(2);

    const other = vi.fn<typeof fetch>(async () => new Response(JSON.stringify({ code: "ERROR-300" })));
    await expect(fetchArrivals("강남", ["K1", "K2"], other, now)).rejects.toBeInstanceOf(ArrivalsUnavailableError);
    expect(other).toHaveBeenCalledTimes(1);
  });

  it("subwayApiKeys는 설정된 키만 순서대로 모은다", () => {
    expect(subwayApiKeys({ SEOUL_SUBWAY_API_KEY: "a", SEOUL_SUBWAY_API_KEY2: "b" })).toEqual(["a", "b"]);
    expect(subwayApiKeys({ SEOUL_SUBWAY_API_KEY2: "b" })).toEqual(["b"]);
    expect(subwayApiKeys({})).toEqual([]);
  });

  it("mock 모드의 getArrivals는 서울시를 부르지 않는다", async () => {
    const spy = vi.spyOn(globalThis, "fetch");
    const { getArrivals } = await import("./subway-arrivals");
    const { STATIONS } = await import("@/lib/crowd/data/stations");
    const result = await getArrivals(STATIONS[0].name);
    expect(spy).not.toHaveBeenCalled();
    expect(result.arrivals.length).toBeGreaterThan(0);
    spy.mockRestore();
  });
});

describe("저장해 둔 실제 응답", () => {
  it("강남·서울·군자(능동)은 실제 응답을 파싱한 결과를 돌려준다", async () => {
    const { getArrivals } = await import("./subway-arrivals");
    const gangnam = await getArrivals("강남");
    expect(gangnam.arrivals).toHaveLength(7);
    expect(new Set(gangnam.arrivals.map((a) => a.line))).toEqual(new Set(["2호선", "신분당선"]));
    expect(gangnam.arrivals.every((a) => a.direction && a.message && a.receivedAt)).toBe(true);
    expect((await getArrivals("서울")).arrivals).toHaveLength(22);
  });
});

describe("한도 소진 시 호출 중단", () => {
  it("모든 키가 한도를 넘으면 한동안 서울시를 다시 부르지 않는다", async () => {
    vi.resetModules();
    vi.stubEnv("SEOUL_API_MODE", "live");
    vi.stubEnv("SEOUL_SUBWAY_API_KEY", "K1");
    vi.stubEnv("SEOUL_SUBWAY_API_KEY2", "K2");
    const quota = { status: 500, code: "ERROR-337", message: "x", total: 0 };
    const spy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => new Response(JSON.stringify(quota)));
    const mod = await import("./subway-arrivals");
    await expect(mod.getArrivals("강남")).rejects.toBeInstanceOf(mod.ArrivalsQuotaError);
    expect(spy).toHaveBeenCalledTimes(2); // 키 두 개를 한 번씩
    await expect(mod.getArrivals("서울")).rejects.toBeInstanceOf(mod.ArrivalsQuotaError);
    expect(spy).toHaveBeenCalledTimes(2); // 두 번째 역은 서울시를 부르지 않았다
    spy.mockRestore();
    vi.unstubAllEnvs();
  });
});
