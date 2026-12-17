import type { KakaoMapsApi } from "./types";

const SDK_URL = "https://dapi.kakao.com/v2/maps/sdk.js";

/**
 * 앱 키는 NEXT_PUBLIC_ 변수라서 빌드 때 번들에 박힌다(JavaScript 키는 원래 브라우저에 공개되고,
 * 카카오 콘솔에 등록한 도메인으로만 쓸 수 있다).
 */
export function getKakaoMapAppKey(): string | undefined {
  const key = process.env.NEXT_PUBLIC_KAKAO_MAP_APP_KEY?.trim();
  return key ? key : undefined;
}

export function buildSdkUrl(appKey: string): string {
  // autoload=false: 스크립트가 로드된 뒤 kakao.maps.load()로 지도 모듈을 따로 불러온다.
  // libraries=clusterer: MarkerClusterer를 쓰려면 반드시 필요하다.
  const params = new URLSearchParams({
    appkey: appKey,
    autoload: "false",
    libraries: "clusterer",
  });
  return `${SDK_URL}?${params.toString()}`;
}

let pending: Promise<KakaoMapsApi> | null = null;

function injectScript(url: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = url;
    script.async = true;
    script.dataset.kakaoMapsSdk = "true";
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      reject(new Error("카카오맵 SDK 스크립트를 불러오지 못했습니다."));
    };
    document.head.appendChild(script);
  });
}

/**
 * 카카오맵 SDK를 한 번만 불러온다. 이미 불러왔거나 진행 중이면 같은 Promise를 돌려준다.
 * 실패하면 다음 호출에서 다시 시도할 수 있도록 캐시를 비운다.
 */
export function loadKakaoMaps(appKey: string): Promise<KakaoMapsApi> {
  if (pending) return pending;

  pending = (async () => {
    if (!window.kakao?.maps) {
      await injectScript(buildSdkUrl(appKey));
    }
    const maps = window.kakao?.maps;
    if (!maps) {
      throw new Error("카카오맵 SDK가 준비되지 않았습니다.");
    }
    await new Promise<void>((resolve) => maps.load(resolve));
    return maps;
  })().catch((error: unknown) => {
    pending = null;
    throw error;
  });

  return pending;
}

/** 테스트에서 모듈 상태를 되돌릴 때만 쓴다. */
export function resetKakaoMapsLoaderForTest() {
  pending = null;
}
