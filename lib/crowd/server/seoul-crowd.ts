import {
  CROWD_LEVELS,
  type CrowdForecast,
  type CrowdLevel,
  type CrowdResponse,
  type PlaceCode,
  type PlaceCrowd,
} from "@/lib/crowd/types";
import { PLACE_COORDINATES } from "@/lib/crowd/data/place-coordinates";
import { SEOUL_PLACES } from "@/lib/seoul-places";
import { getApiMode } from "./api-mode";
import mockCrowd from "./mock/crowd.json";
import { createTtlCache } from "./ttl-cache";

const BASE_URL = "http://openapi.seoul.go.kr:8088";
const FETCH_TIMEOUT_MS = 8_000;
/** 서울시는 약 5분마다 전 지역을 한 번에 갱신한다. */
export const CROWD_CACHE_TTL_MS = 5 * 60 * 1000;
/** 서울시 서버에 동시에 거는 요청 수. 121곳을 한꺼번에 쏘지 않는다. */
const CONCURRENCY = 30;

export class CrowdUnavailableError extends Error {}

type RawForecast = {
  FCST_TIME?: unknown;
  FCST_CONGEST_LVL?: unknown;
  FCST_PPLTN_MIN?: unknown;
  FCST_PPLTN_MAX?: unknown;
};

const isLevel = (value: unknown): value is CrowdLevel =>
  typeof value === "string" && (CROWD_LEVELS as readonly string[]).includes(value);

const toCount = (value: unknown): number | null => {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string" || value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

function parseForecast(raw: unknown): CrowdForecast | null {
  if (!isRecord(raw)) return null;
  const { FCST_TIME, FCST_CONGEST_LVL, FCST_PPLTN_MIN, FCST_PPLTN_MAX } = raw as RawForecast;
  const min = toCount(FCST_PPLTN_MIN);
  const max = toCount(FCST_PPLTN_MAX);
  if (typeof FCST_TIME !== "string" || !isLevel(FCST_CONGEST_LVL) || min === null || max === null) {
    return null;
  }
  return { time: FCST_TIME, level: FCST_CONGEST_LVL, populationMin: min, populationMax: max };
}

/**
 * citydata_ppltn 응답 한 건을 PlaceCrowd로 바꾼다.
 * 오류 응답이거나 필수 값이 빠졌으면 null(이 지역은 failedCodes로 간다).
 */
export function parsePlaceCrowd(
  json: unknown,
  place: { code: PlaceCode },
): PlaceCrowd | null {
  if (!isRecord(json)) return null;
  const list = json["SeoulRtd.citydata_ppltn"];
  const item = Array.isArray(list) ? list[0] : null;
  if (!isRecord(item)) return null;

  const coords = PLACE_COORDINATES[place.code];
  const level = item.AREA_CONGEST_LVL;
  const min = toCount(item.AREA_PPLTN_MIN);
  const max = toCount(item.AREA_PPLTN_MAX);
  if (
    !coords ||
    !isLevel(level) ||
    min === null ||
    max === null ||
    typeof item.AREA_NM !== "string" ||
    typeof item.PPLTN_TIME !== "string"
  ) {
    return null;
  }

  const rawForecasts = Array.isArray(item.FCST_PPLTN) ? item.FCST_PPLTN : [];
  return {
    code: place.code,
    name: item.AREA_NM,
    lat: coords.lat,
    lng: coords.lng,
    level,
    message: typeof item.AREA_CONGEST_MSG === "string" ? item.AREA_CONGEST_MSG : "",
    populationMin: min,
    populationMax: max,
    updatedAt: item.PPLTN_TIME,
    forecasts: rawForecasts.flatMap((f) => {
      const parsed = parseForecast(f);
      return parsed ? [parsed] : [];
    }),
  };
}

/** 지역별 결과를 합쳐 CrowdResponse를 만든다. 기준 시각은 가장 최근 PPLTN_TIME이다. */
export function buildCrowdResponse(
  results: ReadonlyArray<{ code: PlaceCode; crowd: PlaceCrowd | null }>,
): CrowdResponse {
  const places = results.flatMap((r) => (r.crowd ? [r.crowd] : []));
  const failedCodes = results.flatMap((r) => (r.crowd ? [] : [r.code]));
  // "YYYY-MM-DD HH:mm" 형식이라 문자열 비교가 곧 시간 비교다.
  const updatedAt = places.reduce<string | null>(
    (latest, p) => (latest === null || p.updatedAt > latest ? p.updatedAt : latest),
    null,
  );
  return { updatedAt, places, failedCodes };
}

type FetchLike = typeof fetch;

async function fetchPlace(
  place: { code: PlaceCode },
  apiKey: string,
  fetchImpl: FetchLike,
): Promise<PlaceCrowd | null> {
  try {
    const response = await fetchImpl(
      `${BASE_URL}/${apiKey}/json/citydata_ppltn/1/5/${place.code}`,
      { cache: "no-store", signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) },
    );
    if (!response.ok) return null;
    return parsePlaceCrowd(await response.json(), place);
  } catch {
    // 키가 들어간 URL이 담길 수 있으므로 오류 내용은 기록하지 않는다.
    return null;
  }
}

async function mapWithLimit<T, R>(items: readonly T[], limit: number, fn: (item: T) => Promise<R>) {
  const out: R[] = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

/** 121곳을 모두 조회한다. 하나도 못 읽으면 CrowdUnavailableError. */
export async function fetchCrowd(
  apiKey: string,
  fetchImpl: FetchLike = fetch,
  places: ReadonlyArray<{ code: PlaceCode }> = SEOUL_PLACES,
): Promise<CrowdResponse> {
  const results = await mapWithLimit(places, CONCURRENCY, async (place) => ({
    code: place.code,
    crowd: await fetchPlace(place, apiKey, fetchImpl),
  }));
  const response = buildCrowdResponse(results);
  if (response.places.length === 0) {
    throw new CrowdUnavailableError("서울시 혼잡도 데이터를 하나도 불러오지 못했습니다.");
  }
  return response;
}

const cache = createTtlCache(
  () => {
    const apiKey = process.env.SEOUL_OPEN_API_KEY;
    if (!apiKey) throw new CrowdUnavailableError("SEOUL_OPEN_API_KEY가 설정되지 않았습니다.");
    return fetchCrowd(apiKey);
  },
  { ttlMs: CROWD_CACHE_TTL_MS, staleOnError: true },
);

/** 5분 캐시를 거친 혼잡도. 사용자 요청마다 121번 호출하지 않는다. */
export const getCrowd = (): Promise<CrowdResponse> =>
  getApiMode() === "mock" ? Promise.resolve(mockCrowd as CrowdResponse) : cache.get();
