import type { ArrivalsResponse, TrainArrival } from "@/lib/crowd/types";
import { STATIONS } from "@/lib/crowd/data/stations";
import captured from "./arrivals.json";

/**
 * 개발·테스트용 열차 도착 더미. 서울시 응답 문구 형식(arvlMsg2)을 흉내 낸다.
 * 역의 노선마다 방향 두 개씩, 고정된 값을 돌려준다(호출할 때마다 바뀌지 않는다).
 */
const SAMPLE_MESSAGES: ReadonlyArray<readonly [string, string]> = [
  ["전역 도착", "상행"],
  ["3분 후 (이전역)", "하행"],
  ["[5]번째 전역 (이전역)", "상행"],
  ["곧 도착", "하행"],
];

export function mockArrivals(station: string, now: () => Date = () => new Date()): ArrivalsResponse {
  const info = STATIONS.find((s) => s.name === station);
  // 서울시 recptnDt처럼 한국 시각(UTC+9)으로 적는다.
  const receivedAt = new Date(now().getTime() + 9 * 3600_000).toISOString().slice(0, 19).replace("T", " ");
  const arrivals: TrainArrival[] = (info?.lines ?? []).flatMap((line) =>
    SAMPLE_MESSAGES.map(([message, dir]) => ({
      line,
      direction: `종점행 - ${dir}방면 (더미)`,
      message,
      receivedAt,
    })),
  );
  return { station, arrivals, fetchedAt: now().toISOString() };
}

/**
 * 2026-12-17에 실제 API(realtimeStationArrival)로 받아 둔 응답. 강남, 서울, 군자(능동) 세 역만 있다.
 * 없는 역은 undefined를 돌려주고, 호출한 쪽이 mockArrivals 더미로 대신한다.
 */
export const capturedArrivalsResponse = (station: string): unknown =>
  (captured as Record<string, unknown>)[station];
