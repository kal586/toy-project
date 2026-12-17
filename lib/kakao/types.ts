/**
 * 이 앱이 쓰는 카카오맵 JavaScript SDK 부분만 적은 최소 타입.
 * 공식 타입 패키지가 없어서(AGENTS.md 참고) 쓰는 API만 직접 선언한다.
 * 근거: https://apis.map.kakao.com/web/documentation/
 */

export type KakaoLatLng = { getLat(): number; getLng(): number };
export type KakaoLatLngBounds = unknown;
export type KakaoSize = unknown;
export type KakaoPoint = unknown;
export type KakaoMarkerImage = unknown;

export type KakaoMap = {
  setBounds(bounds: KakaoLatLngBounds): void;
  getLevel(): number;
  setLevel(level: number): void;
  getCenter(): KakaoLatLng;
  setMaxLevel(level: number): void;
  setMinLevel(level: number): void;
  addControl(control: unknown, position: unknown): void;
  addOverlayMapTypeId(mapTypeId: unknown): void;
  relayout(): void;
};

export type KakaoMarker = {
  setMap(map: KakaoMap | null): void;
  setPosition(position: KakaoLatLng): void;
  setImage(image: KakaoMarkerImage): void;
  setZIndex(zIndex: number): void;
  getPosition(): KakaoLatLng;
};

export type KakaoCustomOverlay = {
  setMap(map: KakaoMap | null): void;
  setPosition(position: KakaoLatLng): void;
};

export type KakaoMarkerClusterer = {
  addMarkers(markers: KakaoMarker[], nodraw?: boolean): void;
  removeMarkers(markers: KakaoMarker[], nodraw?: boolean): void;
  clear(): void;
  redraw(): void;
};

export type KakaoClusterStyle = Record<string, string>;

export type KakaoMapsApi = {
  load(callback: () => void): void;
  Map: new (
    container: HTMLElement,
    options: { center: KakaoLatLng; level: number },
  ) => KakaoMap;
  LatLng: new (lat: number, lng: number) => KakaoLatLng;
  LatLngBounds: new (
    southWest?: KakaoLatLng,
    northEast?: KakaoLatLng,
  ) => KakaoLatLngBounds;
  Size: new (width: number, height: number) => KakaoSize;
  Point: new (x: number, y: number) => KakaoPoint;
  MarkerImage: new (
    src: string,
    size: KakaoSize,
    options?: { offset?: KakaoPoint; alt?: string; spriteSize?: KakaoSize },
  ) => KakaoMarkerImage;
  Marker: new (options: {
    position: KakaoLatLng;
    image?: KakaoMarkerImage;
    title?: string;
    clickable?: boolean;
    zIndex?: number;
  }) => KakaoMarker;
  CustomOverlay: new (options: {
    position: KakaoLatLng;
    content: HTMLElement | string;
    xAnchor?: number;
    yAnchor?: number;
    zIndex?: number;
  }) => KakaoCustomOverlay;
  MarkerClusterer: new (options: {
    map: KakaoMap;
    averageCenter?: boolean;
    minLevel?: number;
    minClusterSize?: number;
    gridSize?: number;
    disableClickZoom?: boolean;
    styles?: KakaoClusterStyle[];
    calculator?: number[] | ((size: number) => number);
  }) => KakaoMarkerClusterer;
  Tileset: {
    new (options: {
      width: number;
      height: number;
      getTile: (x: number, y: number, z: number) => HTMLElement;
    }): unknown;
    add(id: string, tileset: unknown): void;
  };
  MapTypeId: Record<string, unknown>;
  ZoomControl: new () => unknown;
  ControlPosition: { RIGHT: unknown };
  event: {
    addListener(
      target: unknown,
      type: string,
      handler: (...args: unknown[]) => void,
    ): void;
  };
};

export type KakaoNamespace = { maps: KakaoMapsApi };

declare global {
  interface Window {
    kakao?: KakaoNamespace;
  }
}
