import { describe, expect, it, vi } from "vitest";
import {
  ArrivalsUnavailableError,
  fetchArrivals,
  lineNameFromSubwayId,
  parseArrivals,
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
    const fetchMock = vi.fn(async (..._args: unknown[]) => new Response(JSON.stringify(success)));
    const result = await fetchArrivals("강남", "KEY", fetchMock as typeof fetch, now);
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
