import type { KakaoMapsApi } from "@/lib/kakao/types";

/**
 * 파스텔 덧칠 레이어(docs/decisions/map-visual-style.md).
 * 카카오 공식 Tileset + addOverlayMapTypeId로 기본 지도 위에 반투명 색을 한 겹 덮는다.
 * CSS 필터로 카카오 지도 DOM을 건드리지 않는다.
 *
 * 투명도는 지명과 역 이름이 덧칠 아래에서 읽히는 선에서 정한다(실제 지도에서 조정).
 */
export const PASTEL_WASH_ID = "PASTEL_WASH";
export const PASTEL_WASH_COLOR = "rgba(205, 232, 220, 0.34)";

const TILE_SIZE = 256;

export function addPastelWash(maps: KakaoMapsApi) {
  // Tileset.add는 같은 ID를 두 번 넣으면 덮어쓰므로, 이미 등록됐으면 다시 만들지 않는다.
  if (!maps.MapTypeId[PASTEL_WASH_ID]) {
    maps.Tileset.add(
      PASTEL_WASH_ID,
      new maps.Tileset({
        width: TILE_SIZE,
        height: TILE_SIZE,
        getTile: () => {
          const tile = document.createElement("div");
          tile.style.width = `${TILE_SIZE}px`;
          tile.style.height = `${TILE_SIZE}px`;
          tile.style.backgroundColor = PASTEL_WASH_COLOR;
          tile.style.pointerEvents = "none";
          return tile;
        },
      }),
    );
  }
  return maps.MapTypeId[PASTEL_WASH_ID];
}
