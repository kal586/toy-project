/**
 * public/places/index.json(scripts/prepare-place-images.ts가 만든다)에서 이미지가 있는 지역 코드를 읽는다.
 * 없는 이미지를 요청해 404를 만들지 않고 곧바로 대체 이미지를 쓰기 위한 목록이다.
 * 목록을 읽지 못하면 null을 돌려주고, 호출하는 쪽은 예전처럼 요청한 뒤 실패하면 대체 이미지를 쓴다.
 */
export const PLACE_IMAGE_INDEX_PATH = "/places/index.json";

let pending: Promise<ReadonlySet<string> | null> | null = null;

export function loadPlaceImageCodes(): Promise<ReadonlySet<string> | null> {
  pending ??= fetch(PLACE_IMAGE_INDEX_PATH)
    .then(async (response) => {
      if (!response.ok) return null;
      const body: unknown = await response.json();
      const codes = (body as { codes?: unknown }).codes;
      if (!Array.isArray(codes)) return null;
      return new Set(codes.filter((code) => typeof code === "string"));
    })
    .catch(() => null);
  return pending;
}

/** 테스트에서 모듈 상태를 되돌릴 때만 쓴다. */
export function resetPlaceImageIndexForTest() {
  pending = null;
}
