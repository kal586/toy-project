import type { PlaceCode, PlaceCrowd } from "@/lib/crowd/types";

/**
 * 지도 마커는 카카오 Marker 이미지라서 키보드와 스크린 리더로 닿지 않는다.
 * 같은 지역을 고를 수 있는 목록을 화면 밖에 두고, 포커스를 받으면 화면에 보여 준다.
 */
export function PlaceList({
  places,
  selectedCode,
  onSelectPlace,
}: {
  places: PlaceCrowd[];
  selectedCode: PlaceCode | null;
  onSelectPlace?: (code: PlaceCode) => void;
}) {
  if (places.length === 0) return null;
  return (
    <nav
      aria-label="지역 목록"
      className="sr-only focus-within:not-sr-only focus-within:absolute focus-within:right-3 focus-within:bottom-10 focus-within:z-20 focus-within:max-h-1/2 focus-within:w-56 focus-within:overflow-y-auto focus-within:rounded-lg focus-within:border focus-within:bg-card focus-within:p-2 focus-within:text-sm focus-within:shadow-md"
    >
      <ul className="flex flex-col gap-1">
        {places.map((place) => (
          <li key={place.code}>
            <button
              type="button"
              aria-pressed={place.code === selectedCode}
              onClick={() => onSelectPlace?.(place.code)}
              className="w-full rounded px-2 py-1 text-left hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring aria-pressed:font-semibold"
            >
              {place.name}, 혼잡도 {place.level}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
