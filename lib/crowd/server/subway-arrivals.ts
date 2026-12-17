import type { ArrivalsResponse, TrainArrival } from "@/lib/crowd/types";
import { getApiMode } from "./api-mode";
import { capturedArrivalsResponse, mockArrivals } from "./mock/arrivals";
import { createKeyedTtlCache } from "./ttl-cache";

const BASE_URL = "http://swopenAPI.seoul.go.kr/api/subway";
const FETCH_TIMEOUT_MS = 8_000;
/** 같은 역을 여러 사용자가 연달아 새로 고쳐도 서울시에는 짧게만 묶어서 보낸다. */
const ARRIVALS_CACHE_TTL_MS = 30_000;
const MAX_ROWS = 100;
/** 모든 키가 한도를 넘으면 이 시간 동안 서울시를 부르지 않는다(헛호출로 한도 갱신을 늦추지 않기 위해). */
export const QUOTA_BACKOFF_MS = 10 * 60 * 1000;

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
/** 키의 일일 호출 한도(ERROR-337)를 넘었다. 다른 키로 다시 시도할 수 있다. */
export class ArrivalsQuotaError extends ArrivalsUnavailableError {}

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
  if (code === "ERROR-337") throw new ArrivalsQuotaError("서울시 지하철 API 일일 호출 한도를 넘었습니다.");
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

async function fetchArrivalsWithKey(
  station: string,
  apiKey: string,
  fetchImpl: typeof fetch,
  now: () => Date,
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

/**
 * 키를 순서대로 쓴다. 한도(ERROR-337)를 넘은 키는 건너뛰고 다음 키로 다시 시도한다.
 * 모든 키가 한도를 넘었으면 ArrivalsQuotaError.
 */
export async function fetchArrivals(
  station: string,
  apiKeys: string | readonly string[],
  fetchImpl: typeof fetch = fetch,
  now: () => Date = () => new Date(),
): Promise<ArrivalsResponse> {
  const keys = typeof apiKeys === "string" ? [apiKeys] : apiKeys;
  let lastError: unknown = new ArrivalsUnavailableError("사용할 수 있는 지하철 API 키가 없습니다.");
  for (const key of keys) {
    try {
      return await fetchArrivalsWithKey(station, key, fetchImpl, now);
    } catch (error) {
      lastError = error;
      if (!(error instanceof ArrivalsQuotaError)) throw error;
    }
  }
  throw lastError;
}

/** 설정된 키를 순서대로 모은다: SEOUL_SUBWAY_API_KEY, SEOUL_SUBWAY_API_KEY2. */
export function subwayApiKeys(env: Record<string, string | undefined> = process.env): string[] {
  return [env.SEOUL_SUBWAY_API_KEY, env.SEOUL_SUBWAY_API_KEY2].filter((k): k is string => !!k);
}

let quotaBlockedUntil = 0;

const cache = createKeyedTtlCache(
  async (station) => {
    const keys = subwayApiKeys();
    if (keys.length === 0) throw new ArrivalsUnavailableError("SEOUL_SUBWAY_API_KEY가 설정되지 않았습니다.");
    if (Date.now() < quotaBlockedUntil) {
      throw new ArrivalsQuotaError("서울시 지하철 API 일일 호출 한도를 넘어 잠시 호출하지 않습니다.");
    }
    try {
      return await fetchArrivals(station, keys);
    } catch (error) {
      if (error instanceof ArrivalsQuotaError) quotaBlockedUntil = Date.now() + QUOTA_BACKOFF_MS;
      throw error;
    }
  },
  { ttlMs: ARRIVALS_CACHE_TTL_MS, staleOnError: true },
);

/** 열차 도착. mock 모드에서는 서울시를 부르지 않고 더미를 돌려준다. */
export function getArrivals(station: string): Promise<ArrivalsResponse> {
  if (getApiMode() === "live") return cache.get(station);
  const captured = capturedArrivalsResponse(station);
  return Promise.resolve(
    captured
      ? { station, arrivals: parseArrivals(captured), fetchedAt: new Date().toISOString() }
      : mockArrivals(station),
  );
}
