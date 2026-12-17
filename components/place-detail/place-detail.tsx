"use client";

import Image from "next/image";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useMediaQuery } from "@/lib/crowd/client/use-media-query";
import {
  PLACE_IMAGE_FALLBACK,
  placeImagePath,
  type CrowdForecast,
  type PlaceCrowd,
} from "@/lib/crowd/types";
import { CrowdLevelIndicator } from "./crowd-level";

const numberFormat = new Intl.NumberFormat("ko-KR");

export function formatPopulation(min: number, max: number): string {
  return `${numberFormat.format(min)}～${numberFormat.format(max)}명`;
}

/** "2026-12-17 13:00" → "13시". 형식이 다르면 원문을 그대로 돌려준다. */
export function formatForecastHour(time: string): string {
  const match = /(\d{1,2}):\d{2}/.exec(time);
  return match ? `${Number(match[1])}시` : time;
}

function PlaceImage({ place }: { place: PlaceCrowd }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="relative aspect-square w-full max-w-72 self-center overflow-hidden bg-muted">
      <Image
        src={failed ? PLACE_IMAGE_FALLBACK : placeImagePath(place.code)}
        alt={`${place.name} 대표 이미지`}
        fill
        sizes="(min-width: 768px) 24rem, 18rem"
        unoptimized
        className="object-cover"
        onError={() => setFailed(true)}
      />
    </div>
  );
}

function ForecastItem({ forecast }: { forecast: CrowdForecast }) {
  return (
    <li className="flex flex-col items-center gap-1 border bg-card px-2 py-2 text-center">
      <span className="text-xs text-muted-foreground">{formatForecastHour(forecast.time)}</span>
      <CrowdLevelIndicator level={forecast.level} className="flex-col gap-0.5 text-xs" />
    </li>
  );
}

/** 지역 상세 본문. 시트 안이든 다른 컨테이너든 그대로 놓을 수 있다. */
export function PlaceDetail({ place }: { place: PlaceCrowd }) {
  return (
    <div className="flex flex-col gap-5">
      <PlaceImage key={place.code} place={place} />

      <section className="flex flex-col gap-2" aria-label="현재 혼잡도">
        <CrowdLevelIndicator level={place.level} className="text-base" />
        <p className="text-sm leading-relaxed">{place.message}</p>
        <p className="text-sm text-muted-foreground">
          추정 인구{" "}
          <Badge variant="secondary">
            {formatPopulation(place.populationMin, place.populationMax)}
          </Badge>
        </p>
        <p className="text-xs text-muted-foreground">서울시 기준 시각 {place.updatedAt}</p>
      </section>

      <section className="flex flex-col gap-2" aria-labelledby={`forecast-${place.code}`}>
        <h3 id={`forecast-${place.code}`} className="text-sm font-semibold">
          시간대별 예측
        </h3>
        {place.forecasts.length === 0 ? (
          <p className="text-sm text-muted-foreground">이 지역은 시간대별 예측이 없습니다.</p>
        ) : (
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {place.forecasts.map((forecast) => (
              <ForecastItem key={forecast.time} forecast={forecast} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

type PlaceDetailSheetProps = {
  /** 열 지역. null이면 닫혀 있다. */
  place: PlaceCrowd | null;
  onClose: () => void;
};

/** 넓은 화면은 오른쪽 패널, 폰 너비는 아래에서 올라오는 시트로 지역 상세를 보여 준다. */
export function PlaceDetailSheet({ place, onClose }: PlaceDetailSheetProps) {
  const wide = useMediaQuery("(min-width: 768px)");
  return (
    <Sheet open={place !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side={wide ? "right" : "bottom"}
        className="max-h-[85dvh] md:max-h-none md:sm:max-w-md"
      >
        {place && (
          <>
            <SheetHeader>
              <SheetTitle className="normal-case tracking-normal">{place.name}</SheetTitle>
              <SheetDescription>지역 상세</SheetDescription>
            </SheetHeader>
            <ScrollArea className="min-h-0 flex-1">
              <div className="px-8 pb-8">
                <PlaceDetail place={place} />
              </div>
            </ScrollArea>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
