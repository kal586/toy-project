/**
 * stations-data.ts 생성 스크립트 (런타임에서 쓰지 않는다).
 *
 * 사용법: bun lib/crowd/data/build-stations.ts > lib/crowd/data/stations-data.ts
 * (bun이 .env.local을 읽는다. SEOUL_OPEN_API_KEY 필요. 키는 출력에 넣지 않는다.)
 *
 * 출처: 서울 열린데이터광장 "서울시 역사마스터 정보"(OA-21232, subwayStationMaster).
 * 같은 이름의 역은 노선을 모으고 좌표는 평균을 낸다.
 */
export {};

type Row = { BLDN_NM: string; ROUTE: string; LAT: string; LOT: string };

const key = process.env.SEOUL_OPEN_API_KEY;
if (!key) throw new Error("SEOUL_OPEN_API_KEY가 없습니다.");

const res = await fetch(`http://openapi.seoul.go.kr:8088/${key}/json/subwayStationMaster/1/1000/`);
const json = (await res.json()) as { subwayStationMaster?: { row?: Row[] } };
const rows = json.subwayStationMaster?.row;
if (!rows?.length) throw new Error("역사마스터 응답이 비었습니다.");

/** 도착 API는 "서울역"을 "서울"로 받는다. 그 밖의 이름은 그대로 쓴다. */
const arrivalName = (name: string) => name.replace(/\(.*\)$/, "").replace(/^(.{2,})역$/, "$1");

const byName = new Map<string, { lines: Set<string>; lats: number[]; lngs: number[] }>();
for (const r of rows) {
  const lat = Number(r.LAT);
  const lng = Number(r.LOT);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || !lat || !lng) continue;
  const name = arrivalName(r.BLDN_NM.trim());
  const e = byName.get(name) ?? { lines: new Set(), lats: [], lngs: [] };
  e.lines.add(r.ROUTE.trim());
  e.lats.push(lat);
  e.lngs.push(lng);
  byName.set(name, e);
}

const mean = (a: number[]) => Math.round((a.reduce((s, v) => s + v, 0) / a.length) * 1e6) / 1e6;
const stations = [...byName]
  .map(([name, e]) => ({ name, lines: [...e.lines], lat: mean(e.lats), lng: mean(e.lngs) }))
  .sort((a, b) => a.name.localeCompare(b.name, "ko"));

console.log(`/**
 * 서울 지하철역 이름(도착 API 기준), 노선, 좌표(WGS84).
 *
 * 출처: 서울 열린데이터광장 "서울시 역사마스터 정보"(OA-21232, subwayStationMaster, ${rows.length}행)
 *   https://data.seoul.go.kr/dataList/OA-21232/S/1/datasetView.do
 * 생성: lib/crowd/data/build-stations.ts (같은 이름의 역은 노선을 합치고 좌표를 평균).
 */
import type { Station } from "@/lib/crowd/types";

export const STATIONS_DATA: Station[] = ${JSON.stringify(stations, null, 2)};`);
