import type { ArrivalsResponse, TrainArrival } from "@/lib/crowd/types";
import { createKeyedTtlCache } from "./ttl-cache";

const BASE_URL = "http://swopenAPI.seoul.go.kr/api/subway";
const FETCH_TIMEOUT_MS = 8_000;
/** 같은 역을 여러 사용자가 연달아 새로 고쳐도 서울시에는 짧게만 묶어서 보낸다. */
const ARRIVALS_CACHE_TTL_MS = 10_000;
const MAX_ROWS = 100;

/** 도착 API의 subwayId를 노선 이름으로 바꾸는 표. */
export const SUBWAY_LINE_NAMES: Record<string, string> = {
  "1001": "1호선",
  "1002": "2호선",
  "1003": "3호선",
  "1004": "4호선",
  "1005": "5호선",
  "1006": "6호선",
  "1007": "7호선",
  "1008": "8호선",
  "1009": "9호선",
  "1032": "GTX-A",
  "1063": "경의중앙선",
  "1065": "공항철도",
  "1067": "경춘선",
  "1075": "수인분당선",
  "1077": "신분당선",
  "1081": "경강선",
  "1092": "우이신설선",
  "1093": "서해선",
  "1094": "신림선",
};

export const UNKNOWN_LINE_NAME = "기타 노선";

export const lineNameFromSubwayId = (subwayId: unknown): string =>
  (typeof subwayId === "string" || typeof subwayId === "number"
    ? SUBWAY_LINE_NAMES[String(subwayId)]
    : undefined) ?? UNKNOWN_LINE_NAME;

export class ArrivalsUnavailableError extends Error {}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

/**
 * realtimeStationArrival 응답을 TrainArrival 목록으로 바꾼다.
 * 열차가 없을 때 서울시는 INFO-200(데이터 없음)을 돌려주므로 빈 배열로 본다.
 * 그 밖의 오류 코드나 알 수 없는 모양이면 ArrivalsUnavailableError.
 */
export function parseArrivals(json: unknown): TrainArrival[] {
  if (!isRecord(json)) throw new ArrivalsUnavailableError("열차 도착 응답을 해석할 수 없습니다.");

  const status = isRecord(json.errorMessage) ? json.errorMessage : json;
  const code = typeof status.code === "string" ? status.code : undefined;
  if (code === "INFO-200") return [];
  if (code !== undefined && code !== "INFO-000") {
    throw new ArrivalsUnavailableError(`서울시 지하철 API 오류: ${code}`);
  }

  const list = json.realtimeArrivalList;
  if (list === undefined && code === "INFO-000") return [];
  if (!Array.isArray(list)) throw new ArrivalsUnavailableError("열차 도착 응답을 해석할 수 없습니다.");

  return list.flatMap((row): TrainArrival[] => {
    if (!isRecord(row)) return [];
    const { trainLineNm, arvlMsg2, recptnDt } = row;
    if (typeof trainLineNm !== "string" || typeof arvlMsg2 !== "string") return [];
    return [
      {
        line: lineNameFromSubwayId(row.subwayId),
        direction: trainLineNm,
        message: arvlMsg2,
        receivedAt: typeof recptnDt === "string" ? recptnDt : "",
      },
    ];
  });
}

export async function fetchArrivals(
  station: string,
  apiKey: string,
  fetchImpl: typeof fetch = fetch,
  now: () => Date = () => new Date(),
): Promise<ArrivalsResponse> {
  let json: unknown;
  try {
    const response = await fetchImpl(
      `${BASE_URL}/${apiKey}/json/realtimeStationArrival/0/${MAX_ROWS}/${encodeURIComponent(station)}`,
      { cache: "no-store", signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) },
    );
    if (!response.ok) throw new ArrivalsUnavailableError(`서울시 지하철 API HTTP ${response.status}`);
    json = await response.json();
  } catch (error) {
    if (error instanceof ArrivalsUnavailableError) throw error;
    // 키가 들어간 URL이 오류 메시지에 담길 수 있어 원인은 버린다.
    throw new ArrivalsUnavailableError("서울시 지하철 API에 연결하지 못했습니다.");
  }
  return { station, arrivals: parseArrivals(json), fetchedAt: now().toISOString() };
}

const cache = createKeyedTtlCache(
  (station) => {
    const apiKey = process.env.SEOUL_SUBWAY_API_KEY;
    if (!apiKey) throw new ArrivalsUnavailableError("SEOUL_SUBWAY_API_KEY가 설정되지 않았습니다.");
    return fetchArrivals(station, apiKey);
  },
  { ttlMs: ARRIVALS_CACHE_TTL_MS },
);

export const getArrivals = cache.get;
