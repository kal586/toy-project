"use client";

import { MapPinIcon, WarningIcon } from "@phosphor-icons/react";
import { useMemo, useState } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useArrivals } from "@/lib/crowd/client/use-arrivals";
import type { GeolocationStatus } from "@/lib/crowd/client/use-geolocation";
import { findNearestStation, type LatLng } from "@/lib/crowd/client/nearest-station";
import { useStations } from "@/lib/crowd/client/use-stations";
import { ArrivalList } from "./arrival-list";
import { StationPicker } from "./station-picker";

type DeparturePanelProps = {
  /** 허락받은 현재 위치. 없으면 역 이름 검색으로 출발역을 고른다. */
  location: LatLng | null;
  /** 위치 상태. 안내 문구에만 쓴다. */
  locationStatus?: GeolocationStatus;
};

const LOCATION_HINT: Partial<Record<GeolocationStatus, string>> = {
  checking: "현재 위치를 확인하는 중입니다. 기다리지 않고 역을 직접 골라도 됩니다.",
  denied: "위치 권한이 없어 가까운 역을 찾을 수 없습니다. 출발역을 직접 골라 주세요.",
  unavailable: "현재 위치를 얻지 못했습니다. 출발역을 직접 골라 주세요.",
  unsupported: "이 브라우저는 위치 기능을 지원하지 않습니다. 출발역을 직접 골라 주세요.",
};

/** 출발역을 정하고(가까운 역 또는 검색) 그 역의 열차 도착 정보를 보여 준다. */
export function DeparturePanel({ location, locationStatus }: DeparturePanelProps) {
  const { stations, status: stationsStatus, retry: retryStations } = useStations();
  const [chosen, setChosen] = useState<string | null>(null);

  const nearest = useMemo(
    () => (location ? findNearestStation(location, stations) : null),
    [location, stations],
  );
  const departure = chosen ?? nearest?.name ?? null;
  const fromLocation = chosen === null && nearest !== null;

  const arrivals = useArrivals(departure);

  const hint =
    !location && locationStatus ? LOCATION_HINT[locationStatus] : undefined;

  return (
    <section className="flex flex-col gap-4" aria-labelledby="departure-heading">
      <div className="flex flex-col gap-1">
        <h2 id="departure-heading" className="text-base font-semibold">
          출발역
        </h2>
        {departure && (
          <p className="flex items-center gap-1 text-sm text-muted-foreground">
            {fromLocation && <MapPinIcon className="size-3.5" />}
            {fromLocation ? "현재 위치에서 가장 가까운 역입니다." : "직접 고른 역입니다."}
          </p>
        )}
        {!departure && hint && <p className="text-sm text-muted-foreground">{hint}</p>}
        {!departure && !hint && (
          <p className="text-sm text-muted-foreground">출발역을 고르면 열차 도착 정보가 나옵니다.</p>
        )}
      </div>

      {stationsStatus === "error" ? (
        <Alert variant="destructive">
          <WarningIcon />
          <AlertTitle>역 목록을 불러오지 못했습니다</AlertTitle>
          <AlertDescription className="flex flex-col items-start gap-2">
            <span>잠시 뒤에 다시 시도해 주세요.</span>
            <Button size="sm" variant="outline" onClick={retryStations}>
              다시 시도
            </Button>
          </AlertDescription>
        </Alert>
      ) : (
        <StationPicker
          stations={stations}
          value={departure}
          disabled={stationsStatus === "loading"}
          onSelect={(station) => setChosen(station.name)}
        />
      )}

      {departure && (
        <ArrivalList
          stationName={departure}
          status={arrivals.status}
          data={arrivals.data}
          onRefresh={arrivals.refresh}
        />
      )}
    </section>
  );
}
