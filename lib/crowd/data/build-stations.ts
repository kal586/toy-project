/**
 * stations-data.ts 생성 스크립트 (런타임에서 쓰지 않는다).
 *
 * 사용법: bun lib/crowd/data/build-stations.ts > lib/crowd/data/stations-data.ts
 * (bun이 .env.local을 읽는다. SEOUL_OPEN_API_KEY 필요. 키는 출력에 넣지 않는다.)
 *
 * 출처: 서울 열린데이터광장 "서울시 역사마스터 정보"(OA-21232, subwayStationMaster).
 * 같은 이름의 역은 노선을 모으고 좌표는 평균을 낸다. 역 이름은 도착 API가 받는 BLDN_NM 그대로다.
 */
export {};

type Row = { BLDN_NM: string; ROUTE: string; LAT: string; LOT: string };

const key = process.env.SEOUL_OPEN_API_KEY;
if (!key) throw new Error("SEOUL_OPEN_API_KEY가 없습니다.");

const res = await fetch(`http://openapi.seoul.go.kr:8088/${key}/json/subwayStationMaster/1/1000/`);
const json = (await res.json()) as { subwayStationMaster?: { row?: Row[] } };
const rows = json.subwayStationMaster?.row;
if (!rows?.length) throw new Error("역사마스터 응답이 비었습니다.");

/**
 * 역사마스터 이름과 도착 API 이름이 다르다. 2026-12-17 실측(역 653개를 괄호를 뗀 이름으로 조회):
 * 527곳은 괄호를 뗀 이름("강변", "삼성", "서울")으로 데이터가 나왔고, 아래 SHORT_NAME_MISS 126곳은
 * 나오지 않았다. 이 중 괄호가 있는 역은 원본 이름("군자(능동)", "천호(풍납토성)",
 * "총신대입구(이수)", "오목교(목동운동장앞)")으로 나온다. 괄호가 없는데도 안 나온 역은
 * 인천·김포·의정부·용인 노선처럼 서울시 도착 API가 다루지 않는 역이거나 이름이 달라서 목록에서 뺀다.
 *
 * 이 규칙으로 만든 556개 이름을 같은 날 전부 실제 조회해 검증했다: 546곳은 열차 데이터가 나왔고,
 * 10곳은 데이터 없음(INFO-200)이었다. 그중 "공릉"만 이름이 달랐고(OVERRIDES), 나머지 9곳은
 * 인천·김포 노선이거나 도착 정보가 없는 역이라 EXCLUDED로 뺐다. 결과는 547곳.
 */
const OVERRIDES: Record<string, string> = {
  "공릉(서울과학기술대)": "공릉(서울산업대입구)",
};
const EXCLUDED = new Set([
  "가정(루원시티)",
  "검단오류(검단산업단지)",
  "남한산성입구(성남법원.검찰청)",
  "사우(김포시청)",
  "시민공원(문화창작지대)",
  "아라(북부법원·검찰청)",
  "아시아드경기장(공촌사거리)",
  "운연(서창)",
  "지평",
]);
const SHORT_NAME_MISS = new Set(
  "4.19민주묘지 가재울 가정 가정중앙시장 간석오거리 갈산 강남대 걸포북변 검단사거리 검단오류 검단호수공원 검바위 경기도청북부청사 경인교대입구 경전철의정부 계산 고진 고촌 곤제 공릉 광나루 광명 구래 국제업무지구 군자 굽은다리 귤현 김량장 남동구청 남한산성입구 대흥 독정 동막 동백 동수 동오 동춘 둔전 마산 마전 만수 명지대 모래내시장 몽촌토성 문학경기장 박촌 발곡 범골 별내별가람 보평 부평시장 부평삼거리 사우 삼가 상도 상월곡 새말 새절 서구청 서동탄 서부여성회관 석바위시장 석천사거리 선학 세종대왕릉 센트럴파크 송도달빛축제공원 송산 숭실대입구 시민공원 시청.용인대 신검단중앙 신연수 신정 쌍용 아라 아시아드경기장 아차산 안암 양촌 어룡 어정 어린이대공원 여주 예술회관 오남 오목교 완정 왕길 운동장.송담대 운양 운연 운천 원곡 월곡 월드컵경기장 응암 의정부중앙 의정부시청 이수 인천가좌 인천대공원 인천대입구 인천시청 인천터미널 임진강 임학 작전 장기 전대.에버랜드 주안국가산단 증산 지석 지식정보단지 진접 천호 초당 총신대입구 캠퍼스타운 탑석 테크노파크 풍무 화랑대 화전 효자 흥선".split(" "),
);

/** 도착 API가 받는 이름을 고른다. 받을 수 없다고 판단한 역은 null. */
const arrivalName = (raw: string): string | null => {
  if (OVERRIDES[raw]) return OVERRIDES[raw];
  const short = raw.replace(/\(.*\)$/, "").replace(/^(.{2,})역$/, "$1");
  const name = !SHORT_NAME_MISS.has(short) ? short : raw.includes("(") ? raw : null;
  return name !== null && EXCLUDED.has(name) ? null : name;
};

/** 역사마스터의 ROUTE 표기를 도착 API가 쓰는 노선 이름에 맞춘다. */
const LINE_LABELS: Record<string, string> = {
  경부선: "1호선",
  경원선: "1호선",
  장항선: "1호선",
  경인선: "1호선",
  진접선: "4호선",
  과천선: "4호선",
  안산선: "4호선",
  일산선: "3호선",
  별내선: "8호선",
  "7호선(인천)": "7호선",
  "9호선(연장)": "9호선",
  중앙선: "경의중앙선",
  분당선: "수인분당선",
  수인선: "수인분당선",
  공항철도1호선: "공항철도",
  "신분당선(연장)": "신분당선",
  "신분당선(연장2)": "신분당선",
  "수도권 광역급행철도": "GTX-A",
  의정부선: "의정부경전철",
  에버라인선: "용인에버라인",
};
const lineLabel = (route: string) => LINE_LABELS[route] ?? route;

const byName = new Map<string, { lines: Set<string>; lats: number[]; lngs: number[] }>();
for (const r of rows) {
  const lat = Number(r.LAT);
  const lng = Number(r.LOT);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || !lat || !lng) continue;
  const name = arrivalName(r.BLDN_NM.trim());
  if (name === null) continue;
  const e = byName.get(name) ?? { lines: new Set(), lats: [], lngs: [] };
  e.lines.add(lineLabel(r.ROUTE.trim()));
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
