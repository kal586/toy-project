import { describe, expect, test } from "vitest";

import {
  CROWD_LEVELS,
  CROWD_LEVEL_PEOPLE,
  PLACE_IMAGE_FALLBACK,
} from "@/lib/crowd/types";

import { FIXTURE_PLACES } from "./fixtures";
import {
  CROWD_LEGEND,
  CROWD_LEVEL_STYLE,
  getMarkerImageKey,
  getMarkerModel,
} from "./marker-model";

const place = (level: (typeof CROWD_LEVELS)[number]) => ({
  ...FIXTURE_PLACES[0],
  level,
});

describe("getMarkerModel", () => {
  test.each([
    ["여유", 1],
    ["보통", 2],
    ["약간 붐빔", 3],
    ["붐빔", 4],
  ] as const)("%s 단계는 사람 아이콘 %i개", (level, people) => {
    expect(getMarkerModel(place(level)).people).toBe(people);
  });

  test("사람 수는 공유 계약 CROWD_LEVEL_PEOPLE과 항상 같다", () => {
    for (const level of CROWD_LEVELS) {
      expect(getMarkerModel(place(level)).people).toBe(
        CROWD_LEVEL_PEOPLE[level],
      );
    }
  });

  test("단계마다 테두리 색이 서로 다르다", () => {
    const colors = CROWD_LEVELS.map((level) => CROWD_LEVEL_STYLE[level].color);
    expect(new Set(colors).size).toBe(CROWD_LEVELS.length);
  });

  test("대표 이미지 경로와 대체 이미지 경로를 함께 준다", () => {
    const model = getMarkerModel({ ...FIXTURE_PLACES[0], code: "POI008" });
    expect(model.imageSrc).toBe("/places/POI008.png");
    expect(model.fallbackSrc).toBe(PLACE_IMAGE_FALLBACK);
  });

  test("title에 지역 이름과 단계를 글자로 담는다(색만으로 구별하지 않는다)", () => {
    const model = getMarkerModel({
      ...FIXTURE_PLACES[0],
      name: "경복궁",
      level: "약간 붐빔",
    });
    expect(model.title).toBe("경복궁, 혼잡도 약간 붐빔");
  });
});

describe("getMarkerImageKey", () => {
  test("단계나 선택 상태가 바뀌면 키가 달라진다", () => {
    const base = getMarkerModel(place("여유"));
    const changed = getMarkerModel(place("붐빔"));
    expect(getMarkerImageKey(base, false)).not.toBe(getMarkerImageKey(changed, false));
    expect(getMarkerImageKey(base, false)).not.toBe(getMarkerImageKey(base, true));
    expect(getMarkerImageKey(base, true)).toBe(getMarkerImageKey(base, true));
  });
});

test("범례는 4단계를 사람 수 오름차순으로 담는다", () => {
  expect(CROWD_LEGEND.map((item) => item.level)).toEqual([...CROWD_LEVELS]);
  expect(CROWD_LEGEND.map((item) => item.people)).toEqual([1, 2, 3, 4]);
});
