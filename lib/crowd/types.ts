/**
 * Shared data contract for the Seoul crowd map (docs/specs/seoul-crowd-map/spec.md).
 *
 * The data API owns producing these shapes; the map and the detail/departure
 * panels only consume them. Change this file in one place and tell every
 * consumer, because parallel work depends on it.
 *
 * Endpoints (served by Next.js Route Handlers, keys stay on the server):
 * - GET /api/crowd                    -> CrowdResponse
 * - GET /api/stations                 -> StationsResponse
 * - GET /api/arrivals?station={name}  -> ArrivalsResponse
 *
 * Representative images are served from /places/{POI code}.png.
 * PLACE_IMAGE_FALLBACK is shown when a place has no image yet (interim).
 */
import type { SEOUL_PLACES } from "@/lib/seoul-places";

/** Crowd level exactly as the Seoul API spells it (AREA_CONGEST_LVL). */
export const CROWD_LEVELS = ["여유", "보통", "약간 붐빔", "붐빔"] as const;
export type CrowdLevel = (typeof CROWD_LEVELS)[number];

/** Number of people icons drawn under a marker for each level. */
export const CROWD_LEVEL_PEOPLE: Record<CrowdLevel, 1 | 2 | 3 | 4> = {
  여유: 1,
  보통: 2,
  "약간 붐빔": 3,
  붐빔: 4,
};

export type PlaceCode = (typeof SEOUL_PLACES)[number]["code"];

export type CrowdForecast = {
  /** Local Seoul time as the API returns it, e.g. "2026-12-17 13:00". */
  time: string;
  level: CrowdLevel;
  populationMin: number;
  populationMax: number;
};

export type PlaceCrowd = {
  code: PlaceCode;
  name: string;
  /** WGS84 latitude of the place's representative point. */
  lat: number;
  /** WGS84 longitude of the place's representative point. */
  lng: number;
  level: CrowdLevel;
  /** Guidance sentence from the API (AREA_CONGEST_MSG). */
  message: string;
  populationMin: number;
  populationMax: number;
  /** Data time from the API (PPLTN_TIME), e.g. "2026-12-17 10:35". */
  updatedAt: string;
  /** Hourly forecast; empty when the API gives none. */
  forecasts: CrowdForecast[];
};

export type CrowdResponse = {
  /** Most recent PPLTN_TIME across places, or null when nothing loaded. */
  updatedAt: string | null;
  places: PlaceCrowd[];
  /** Places the Seoul API answered with an error; they are left off the map. */
  failedCodes: PlaceCode[];
};

export type Station = {
  /** Station name as the realtime arrival API expects it, e.g. "강남". */
  name: string;
  /** Line labels such as "2호선", "신분당선". */
  lines: string[];
  lat: number;
  lng: number;
};

export type StationsResponse = {
  stations: Station[];
};

export type TrainArrival = {
  /** Line label, e.g. "2호선". */
  line: string;
  /** Direction label from the API (trainLineNm), e.g. "성수행 - 역삼방면". */
  direction: string;
  /** Arrival guidance (arvlMsg2), e.g. "3분 후", "전역 도착". */
  message: string;
  /** When the API received this train's position (recptnDt). */
  receivedAt: string;
};

export type ArrivalsResponse = {
  station: string;
  arrivals: TrainArrival[];
  /** When our server fetched this response, ISO 8601. */
  fetchedAt: string;
};

/** Error body every endpoint returns with a non-2xx status. */
export type ApiError = {
  error: string;
};

export const placeImagePath = (code: PlaceCode) => `/places/${code}.png`;
export const PLACE_IMAGE_FALLBACK = "/places/fallback.png";
