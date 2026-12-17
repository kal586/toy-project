/**
 * 서울시 API를 실제로 부를지(live), 저장해 둔 응답으로 대신할지(mock) 정한다.
 *
 * 지하철 도착 API는 키당 하루 1000건이라 개발·테스트 중에 쓰면 금방 바닥난다.
 * 그래서 기본값은 운영 빌드(`NODE_ENV=production`)에서만 live이고, 개발 서버와 테스트는 mock이다.
 * 로컬에서 실제 API를 확인하려면 `.env.local`에 `SEOUL_API_MODE=live`를 넣는다.
 */
export type ApiMode = "live" | "mock";

export function getApiMode(env: Record<string, string | undefined> = process.env): ApiMode {
  const explicit = env.SEOUL_API_MODE;
  if (explicit === "live" || explicit === "mock") return explicit;
  return env.NODE_ENV === "production" ? "live" : "mock";
}

/** 응답 헤더로 데이터 출처를 알린다(개발 중 mock인지 한눈에 보기 위함). */
export const DATA_SOURCE_HEADER = "x-data-source";
