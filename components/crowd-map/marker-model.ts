import {
  CROWD_LEVELS,
  CROWD_LEVEL_PEOPLE,
  PLACE_IMAGE_FALLBACK,
  placeImagePath,
  type CrowdLevel,
  type PlaceCode,
  type PlaceCrowd,
} from "@/lib/crowd/types";

/**
 * 혼잡도 단계별 표시 규칙(docs/decisions/map-visual-style.md).
 * 색은 테두리에만 쓰고, 단계는 사람 아이콘 개수와 글자로도 구별된다.
 * 캔버스와 범례가 같은 값을 쓰도록 hex로 둔다(지도 위 표현이라 shadcn 토큰 대상이 아니다).
 */
export const CROWD_LEVEL_STYLE: Record<
  CrowdLevel,
  { color: string; label: string }
> = {
  여유: { color: "#3f9d7a", label: "여유" },
  보통: { color: "#4f8fd6", label: "보통" },
  "약간 붐빔": { color: "#e8a13a", label: "약간 붐빔" },
  붐빔: { color: "#dc4b55", label: "붐빔" },
};

export const CROWD_LEGEND = CROWD_LEVELS.map((level) => ({
  level,
  color: CROWD_LEVEL_STYLE[level].color,
  people: CROWD_LEVEL_PEOPLE[level],
}));

export type MarkerModel = {
  code: PlaceCode;
  name: string;
  level: CrowdLevel;
  color: string;
  /** 마커 아래에 붙이는 사람 아이콘 수(여유 1 ~ 붐빔 4). */
  people: 1 | 2 | 3 | 4;
  imageSrc: string;
  fallbackSrc: string;
  /** 마커 title과 접근성 이름에 쓰는 문장. */
  title: string;
};

export function getMarkerModel(place: PlaceCrowd): MarkerModel {
  return {
    code: place.code,
    name: place.name,
    level: place.level,
    color: CROWD_LEVEL_STYLE[place.level].color,
    people: CROWD_LEVEL_PEOPLE[place.level],
    imageSrc: placeImagePath(place.code),
    fallbackSrc: PLACE_IMAGE_FALLBACK,
    title: `${place.name}, 혼잡도 ${place.level}`,
  };
}

/** 같은 그림이면 같은 키라서 캔버스 합성 결과를 다시 쓴다. */
export function getMarkerImageKey(model: MarkerModel, selected: boolean) {
  return `${model.code}|${model.level}|${selected ? "selected" : "normal"}`;
}
