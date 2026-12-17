"use client";

import { useState } from "react";

import { CrowdMap } from "@/components/crowd-map/crowd-map";
import { DeparturePanel } from "@/components/departure/departure-panel";
import { PlaceDetailSheet } from "@/components/place-detail/place-detail";
import { useCrowd } from "@/lib/crowd/client/use-crowd";
import { useGeolocation } from "@/lib/crowd/client/use-geolocation";
import type { PlaceCode } from "@/lib/crowd/types";

/** 지도, 지역 상세, 출발역 패널을 한 화면에 잇는다. */
export function HomeScreen() {
  const crowd = useCrowd();
  const geo = useGeolocation();
  const [selectedCode, setSelectedCode] = useState<PlaceCode | null>(null);
  const selectedPlace = crowd.places.find((place) => place.code === selectedCode) ?? null;

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex shrink-0 items-baseline gap-2 border-b px-4 py-3">
        <h1 className="text-lg font-semibold">숨통</h1>
        <p className="text-sm text-muted-foreground">지금 덜 붐비는 서울 데이트 장소</p>
      </header>
      <main className="flex min-h-0 flex-1 flex-col md:flex-row">
        <CrowdMap
          className="h-[60dvh] shrink-0 md:h-auto md:flex-1"
          places={crowd.places}
          updatedAt={crowd.updatedAt}
          status={crowd.status}
          onRetry={crowd.retry}
          selectedCode={selectedCode}
          onSelectPlace={setSelectedCode}
          userLocation={geo.location}
        />
        <aside
          aria-label="출발역과 열차 도착"
          className="min-h-0 flex-1 overflow-y-auto border-t p-4 md:w-96 md:flex-none md:border-t-0 md:border-l"
        >
          <DeparturePanel location={geo.location} locationStatus={geo.status} />
        </aside>
      </main>
      <PlaceDetailSheet place={selectedPlace} onClose={() => setSelectedCode(null)} />
    </div>
  );
}
