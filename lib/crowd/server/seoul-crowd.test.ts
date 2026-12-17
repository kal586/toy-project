import { describe, expect, it, vi } from "vitest";
import { PLACE_COORDINATES } from "@/lib/crowd/data/place-coordinates";
import { SEOUL_PLACES } from "@/lib/seoul-places";
import { ppltnError, ppltnNoForecast, ppltnSuccess } from "./__fixtures__/citydata-ppltn";
import {
  buildCrowdResponse,
  CrowdUnavailableError,
  fetchCrowd,
  parsePlaceCrowd,
} from "./seoul-crowd";

const hongdae = { code: "POI007" } as const;

describe("parsePlaceCrowd", () => {
  it("문자열 숫자를 파싱하고 예측과 좌표를 채운다", () => {
    expect(parsePlaceCrowd(ppltnSuccess, hongdae)).toEqual({
      code: "POI007",
      name: "홍대 관광특구",
      ...PLACE_COORDINATES.POI007,
      level: "약간 붐빔",
      message: "사람이 몰려있을 수 있어요.",
      populationMin: 42000,
      populationMax: 44000,
      updatedAt: "2026-12-17 13:10",
      forecasts: [
        { time: "2026-12-17 14:00", level: "붐빔", populationMin: 45000, populationMax: 47000 },
        { time: "2026-12-17 15:00", level: "보통", populationMin: 30000, populationMax: 32000 },
      ],
    });
  });

  it("예측이 없으면 forecasts는 빈 배열", () => {
    expect(parsePlaceCrowd(ppltnNoForecast, hongdae)?.forecasts).toEqual([]);
  });

  it("오류 응답과 이상한 입력은 null", () => {
    expect(parsePlaceCrowd(ppltnError, hongdae)).toBeNull();
    expect(parsePlaceCrowd(null, hongdae)).toBeNull();
    expect(parsePlaceCrowd("<html>", hongdae)).toBeNull();
  });

  it("알 수 없는 혼잡도 단계나 숫자가 아닌 인구는 null", () => {
    const item = ppltnSuccess["SeoulRtd.citydata_ppltn"][0];
    const wrap = (patch: object) => ({ "SeoulRtd.citydata_ppltn": [{ ...item, ...patch }] });
    expect(parsePlaceCrowd(wrap({ AREA_CONGEST_LVL: "모름" }), hongdae)).toBeNull();
    expect(parsePlaceCrowd(wrap({ AREA_PPLTN_MIN: "" }), hongdae)).toBeNull();
  });

  it("해석할 수 없는 예측 항목만 건너뛴다", () => {
    const item = ppltnSuccess["SeoulRtd.citydata_ppltn"][0];
    const json = {
      "SeoulRtd.citydata_ppltn": [{ ...item, FCST_PPLTN: [item.FCST_PPLTN[0], { FCST_TIME: "x" }] }],
    };
    expect(parsePlaceCrowd(json, hongdae)?.forecasts).toHaveLength(1);
  });
});

describe("buildCrowdResponse", () => {
  it("실패한 지역은 failedCodes로, 기준 시각은 가장 최근 값으로", () => {
    const ok = parsePlaceCrowd(ppltnSuccess, hongdae)!;
    const response = buildCrowdResponse([
      { code: "POI007", crowd: ok },
      { code: "POI022" as never, crowd: null },
    ]);
    expect(response.places).toEqual([ok]);
    expect(response.failedCodes).toEqual(["POI022"]);
    expect(response.updatedAt).toBe("2026-12-17 13:10");
  });

  it("아무것도 없으면 updatedAt은 null", () => {
    expect(buildCrowdResponse([]).updatedAt).toBeNull();
  });
});

describe("fetchCrowd", () => {
  const jsonResponse = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status });

  it("지역마다 한 번씩 조회하고 오류 난 지역은 목록에서 뺀다", async () => {
    const places = [{ code: "POI007" }, { code: "POI022" }] as const;
    const fetchMock = vi.fn(async (url: string | URL | Request) =>
      String(url).endsWith("POI007") ? jsonResponse(ppltnSuccess) : jsonResponse(ppltnError),
    );
    const result = await fetchCrowd("KEY", fetchMock as typeof fetch, places as never);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[0][0])).toBe(
      "http://openapi.seoul.go.kr:8088/KEY/json/citydata_ppltn/1/5/POI007",
    );
    expect(result.places.map((p) => p.code)).toEqual(["POI007"]);
    expect(result.failedCodes).toEqual(["POI022"]);
  });

  it("전부 실패하면 CrowdUnavailableError이고 오류에 키가 담기지 않는다", async () => {
    const fetchMock = vi.fn(async () => {
      throw new Error("connect failed http://openapi.seoul.go.kr:8088/SECRET/json");
    });
    const promise = fetchCrowd("SECRET", fetchMock as unknown as typeof fetch);
    await expect(promise).rejects.toBeInstanceOf(CrowdUnavailableError);
    await expect(promise).rejects.not.toThrow(/SECRET/);
  });

  it("실제 지역 목록 121곳 전부에 좌표가 있다", () => {
    for (const { code } of SEOUL_PLACES) expect(PLACE_COORDINATES[code]).toBeDefined();
    expect(SEOUL_PLACES).toHaveLength(121);
  });
});

describe("mock 모드", () => {
  it("getCrowd는 서울시를 부르지 않고 저장해 둔 121곳 응답을 돌려준다", async () => {
    const spy = vi.spyOn(globalThis, "fetch");
    const { getCrowd } = await import("./seoul-crowd");
    const result = await getCrowd();
    expect(spy).not.toHaveBeenCalled();
    expect(result.places).toHaveLength(121);
    spy.mockRestore();
  });
});
