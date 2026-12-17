"use client";

import { useEffect, useRef, useState } from "react";

import { getKakaoMapAppKey, loadKakaoMaps } from "@/lib/kakao/load-sdk";
import type {
  KakaoCustomOverlay,
  KakaoMap,
  KakaoMapsApi,
  KakaoMarker,
  KakaoMarkerClusterer,
} from "@/lib/kakao/types";
import type { PlaceCode, PlaceCrowd } from "@/lib/crowd/types";
import { cn } from "@/lib/utils";

import { renderMarkerImage } from "./marker-image";
import { getMarkerImageKey, getMarkerModel } from "./marker-model";
import { MapLegend } from "./map-legend";
import {
  EmptyNotice,
  ErrorNotice,
  LoadingNotice,
  MissingKeyNotice,
  SdkErrorNotice,
} from "./map-notices";
import { PlaceList } from "./place-list";
import { addPastelWash, PASTEL_WASH_ID } from "./pastel-wash";

export type CrowdMapStatus = "loading" | "ready" | "error";

export type CrowdMapProps = {
  /** 지도에 올릴 지역. 오류가 난 지역은 호출하는 쪽에서 빼고 넘긴다. */
  places: PlaceCrowd[];
  /** 서울시가 준 기준 시각(CrowdResponse.updatedAt). */
  updatedAt: string | null;
  status: CrowdMapStatus;
  /** 혼잡도 전체를 불러오지 못했을 때 "다시 시도"가 부른다. */
  onRetry?: () => void;
  selectedCode?: PlaceCode | null;
  onSelectPlace?: (code: PlaceCode) => void;
  /** 있으면 현재 위치 표시만 더한다. 지도를 옮기지 않는다. */
  userLocation?: { lat: number; lng: number } | null;
  className?: string;
};

/** 처음 범위: 서울 전체. */
const SEOUL_CENTER = { lat: 37.5665, lng: 126.978 };
const SEOUL_BOUNDS = {
  southWest: { lat: 37.45, lng: 126.84 },
  northEast: { lat: 37.68, lng: 127.16 },
};
/** 이보다 더 축소하면 서울이 점으로 보여서 막는다. */
const MAX_LEVEL = 11;
/** 마커(너비 약 80px)가 서로 닿기 전에 묶이도록 격자를 넓게 잡는다. */
const CLUSTER_GRID_SIZE = 80;

const CLUSTER_STYLE = {
  width: "44px",
  height: "44px",
  lineHeight: "38px",
  textAlign: "center",
  borderRadius: "50%",
  background: "#ffffff",
  border: "3px solid #2f7d62",
  color: "#1f2a24",
  fontSize: "15px",
  fontWeight: "700",
  boxShadow: "0 2px 6px rgba(31, 42, 36, 0.3)",
};

type SdkState =
  | { phase: "loading" }
  | { phase: "ready"; maps: KakaoMapsApi }
  | { phase: "error" };

type MarkerEntry = {
  marker: KakaoMarker;
  imageKey: string;
  lat: number;
  lng: number;
};

type MapRefs = {
  maps: KakaoMapsApi;
  map: KakaoMap;
  clusterer: KakaoMarkerClusterer;
};

export function CrowdMap({
  places,
  updatedAt,
  status,
  onRetry,
  selectedCode = null,
  onSelectPlace,
  userLocation = null,
  className,
}: CrowdMapProps) {
  const appKey = getKakaoMapAppKey();
  const [sdk, setSdk] = useState<SdkState>({ phase: "loading" });
  const [attempt, setAttempt] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  /** 지도는 한 번만 만든다. 상세를 열고 닫아도 위치와 확대 수준이 유지된다. */
  const mapRef = useRef<MapRefs | null>(null);
  const markersRef = useRef(new Map<PlaceCode, MarkerEntry>());
  const syncGenerationRef = useRef(0);
  const onSelectRef = useRef(onSelectPlace);

  useEffect(() => {
    onSelectRef.current = onSelectPlace;
  }, [onSelectPlace]);

  // 1) SDK 로딩
  useEffect(() => {
    if (!appKey) return;
    let cancelled = false;
    loadKakaoMaps(appKey).then(
      (maps) => {
        if (!cancelled) setSdk({ phase: "ready", maps });
      },
      () => {
        if (!cancelled) setSdk({ phase: "error" });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [appKey, attempt]);

  // 2) 지도, 덧칠 레이어, 묶음(clusterer) 만들기: SDK가 준비되면 한 번만
  useEffect(() => {
    if (sdk.phase !== "ready") return;
    const container = containerRef.current;
    if (!container) return;
    const { maps } = sdk;
    const markers = markersRef.current;

    const map = new maps.Map(container, {
      center: new maps.LatLng(SEOUL_CENTER.lat, SEOUL_CENTER.lng),
      level: 8,
    });
    map.setBounds(
      new maps.LatLngBounds(
        new maps.LatLng(
          SEOUL_BOUNDS.southWest.lat,
          SEOUL_BOUNDS.southWest.lng,
        ),
        new maps.LatLng(
          SEOUL_BOUNDS.northEast.lat,
          SEOUL_BOUNDS.northEast.lng,
        ),
      ),
    );
    map.setMaxLevel(MAX_LEVEL);
    map.addControl(new maps.ZoomControl(), maps.ControlPosition.RIGHT);

    addPastelWash(maps);
    map.addOverlayMapTypeId(maps.MapTypeId[PASTEL_WASH_ID]);

    const clusterer = new maps.MarkerClusterer({
      map,
      averageCenter: true,
      minClusterSize: 2,
      gridSize: CLUSTER_GRID_SIZE,
      // 묶음을 누르면 기본 동작대로 확대되어 개별 마커로 풀린다.
      disableClickZoom: false,
      styles: [CLUSTER_STYLE],
      calculator: () => 0,
    });
    mapRef.current = { maps, map, clusterer };

    let resizeObserver: ResizeObserver | undefined;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => map.relayout());
      resizeObserver.observe(container);
    }

    return () => {
      resizeObserver?.disconnect();
      syncGenerationRef.current += 1;
      clusterer.clear();
      markers.clear();
      mapRef.current = null;
      container.replaceChildren();
    };
  }, [sdk]);

  // 3) 마커 맞추기: 지역이 바뀌거나 선택이 바뀌면 달라진 것만 갱신한다.
  useEffect(() => {
    const refs = mapRef.current;
    if (!refs) return;
    const { maps, clusterer } = refs;
    const entries = markersRef.current;
    const generation = (syncGenerationRef.current += 1);

    const nextCodes = new Set(places.map((place) => place.code));
    const removed: KakaoMarker[] = [];
    for (const [code, entry] of entries) {
      if (!nextCodes.has(code)) {
        removed.push(entry.marker);
        entries.delete(code);
      }
    }
    if (removed.length > 0) clusterer.removeMarkers(removed);

    const isStale = () =>
      syncGenerationRef.current !== generation || mapRef.current !== refs;

    void (async () => {
      const added: KakaoMarker[] = [];
      await Promise.all(
        places.map(async (place) => {
          const model = getMarkerModel(place);
          const selected = place.code === selectedCode;
          const imageKey = getMarkerImageKey(model, selected);
          const existing = entries.get(place.code);
          if (existing && existing.imageKey === imageKey) {
            if (existing.lat !== place.lat || existing.lng !== place.lng) {
              existing.marker.setPosition(
                new maps.LatLng(place.lat, place.lng),
              );
              existing.lat = place.lat;
              existing.lng = place.lng;
            }
            return;
          }

          const rendered = await renderMarkerImage(model, selected);
          if (isStale()) return;

          const size = new maps.Size(rendered.width, rendered.height);
          const image = new maps.MarkerImage(rendered.dataUrl, size, {
            offset: new maps.Point(rendered.anchorX, rendered.anchorY),
            alt: model.title,
            // 이미지는 2배로 그렸으므로 화면 크기에 맞춰 줄여 보여 준다.
            spriteSize: size,
          });

          if (existing) {
            existing.marker.setImage(image);
            existing.marker.setPosition(new maps.LatLng(place.lat, place.lng));
            existing.marker.setZIndex(selected ? 10 : 1);
            existing.imageKey = imageKey;
            existing.lat = place.lat;
            existing.lng = place.lng;
            return;
          }

          const marker = new maps.Marker({
            position: new maps.LatLng(place.lat, place.lng),
            image,
            title: model.title,
            clickable: true,
            zIndex: selected ? 10 : 1,
          });
          maps.event.addListener(marker, "click", () =>
            onSelectRef.current?.(place.code),
          );
          entries.set(place.code, {
            marker,
            imageKey,
            lat: place.lat,
            lng: place.lng,
          });
          added.push(marker);
        }),
      );
      if (isStale()) return;
      if (added.length > 0) clusterer.addMarkers(added);
    })();
  }, [sdk, places, selectedCode]);

  // 4) 현재 위치 표시: 지도를 옮기지 않고 점만 찍는다.
  const userLat = userLocation?.lat;
  const userLng = userLocation?.lng;
  useEffect(() => {
    const refs = mapRef.current;
    if (!refs || userLat === undefined || userLng === undefined) return;
    const { maps, map } = refs;

    const dot = document.createElement("div");
    dot.setAttribute("role", "img");
    dot.setAttribute("aria-label", "현재 위치");
    dot.style.cssText = [
      "width:18px",
      "height:18px",
      "border-radius:50%",
      "background:#2f6fe0",
      "border:3px solid #ffffff",
      "box-shadow:0 0 0 6px rgba(47,111,224,0.25),0 1px 4px rgba(0,0,0,0.35)",
    ].join(";");

    const overlay: KakaoCustomOverlay = new maps.CustomOverlay({
      position: new maps.LatLng(userLat, userLng),
      content: dot,
      xAnchor: 0.5,
      yAnchor: 0.5,
      zIndex: 20,
    });
    overlay.setMap(map);
    return () => overlay.setMap(null);
  }, [sdk, userLat, userLng]);

  const retrySdk = () => {
    setSdk({ phase: "loading" });
    setAttempt((value) => value + 1);
  };

  const showMap = Boolean(appKey) && sdk.phase !== "error";

  return (
    <div className={cn("relative size-full min-h-64 overflow-hidden", className)}>
      {!appKey ? <MissingKeyNotice /> : null}
      {appKey && sdk.phase === "error" ? (
        <SdkErrorNotice onRetry={retrySdk} />
      ) : null}
      {showMap ? (
        <div
          ref={containerRef}
          className="absolute inset-0"
          aria-label="서울 혼잡도 지도"
        />
      ) : null}

      {showMap ? (
        <PlaceList
          places={places}
          selectedCode={selectedCode}
          onSelectPlace={onSelectPlace}
        />
      ) : null}

      {showMap ? (
        <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex flex-col items-start gap-2">
          {status === "loading" ? <LoadingNotice /> : null}
          {status === "error" ? (
            <div className="pointer-events-auto">
              <ErrorNotice onRetry={onRetry} />
            </div>
          ) : null}
          {status === "ready" && places.length === 0 ? <EmptyNotice /> : null}
          <div className="pointer-events-auto">
            <MapLegend updatedAt={updatedAt} />
          </div>
        </div>
      ) : null}
    </div>
  );
}
