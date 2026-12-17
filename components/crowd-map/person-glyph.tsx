/**
 * 사람 아이콘. 지도 마커(캔버스 Path2D)와 범례(SVG)가 같은 모양을 쓰도록 경로를 한 곳에 둔다.
 * 좌표는 10 x 12 상자 기준이다.
 */
export const PERSON_PATH_SIZE = { width: 10, height: 12 } as const;
export const PERSON_PATH =
  "M5 0.4a2.6 2.6 0 1 1 0 5.2a2.6 2.6 0 0 1 0 -5.2z" +
  "M1 12v-2.2a3.4 3.4 0 0 1 3.4 -3.4h1.2a3.4 3.4 0 0 1 3.4 3.4v2.2z";

export function PersonGlyph({
  className,
  color = "currentColor",
}: {
  className?: string;
  color?: string;
}) {
  return (
    <svg
      viewBox={`0 0 ${PERSON_PATH_SIZE.width} ${PERSON_PATH_SIZE.height}`}
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path d={PERSON_PATH} fill={color} />
    </svg>
  );
}
