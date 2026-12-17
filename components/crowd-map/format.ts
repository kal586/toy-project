/**
 * 서울시가 주는 기준 시각("2026-12-17 10:35")을 화면 문구로 바꾼다.
 * 형식이 예상과 다르면 받은 문자열을 그대로 돌려줘서 값이 사라지지 않게 한다.
 */
export function formatUpdatedAt(updatedAt: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})/.exec(updatedAt);
  if (!match) return updatedAt;
  const [, , month, day, hour, minute] = match;
  return `${Number(month)}월 ${Number(day)}일 ${hour}:${minute}`;
}
