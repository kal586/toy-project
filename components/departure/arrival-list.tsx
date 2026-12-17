import { ArrowClockwiseIcon, TrainIcon, WarningIcon } from "@phosphor-icons/react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { stationLabel } from "@/lib/crowd/client/station-label";
import { groupArrivals } from "@/lib/crowd/client/group-arrivals";
import type { UseArrivalsResult } from "@/lib/crowd/client/use-arrivals";

/** "2026-12-17 10:35:12" 같은 문자열에서 시각 부분만 꺼낸다. 형식이 다르면 원문. */
export function formatReceivedTime(value: string): string {
  const match = /(\d{1,2}:\d{2}(?::\d{2})?)/.exec(value);
  return match ? match[1] : value;
}

const seoulTime = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  hour12: false,
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

/** 서버가 받은 시각(ISO 8601)을 서울 시각 HH:mm:ss로 바꾼다. 읽지 못하면 원문. */
export function formatFetchedTime(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : seoulTime.format(date);
}

type ArrivalListProps = {
  stationName: string;
  status: UseArrivalsResult["status"];
  data: UseArrivalsResult["data"];
  onRefresh: () => void;
};

export function ArrivalList({ stationName, status, data, onRefresh }: ArrivalListProps) {
  if (status === "loading" || status === "idle") {
    return (
      <div className="flex flex-col gap-3" role="status" aria-label="열차 도착 정보를 불러오는 중">
        <Skeleton className="h-5 w-1/2" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    );
  }

  if (status === "error") {
    return (
      <Alert variant="destructive">
        <WarningIcon />
        <AlertTitle>열차 도착 정보를 불러오지 못했습니다</AlertTitle>
        <AlertDescription className="flex flex-col items-start gap-2">
          <span>잠시 뒤에 다시 시도해 주세요.</span>
          <Button size="sm" variant="outline" onClick={onRefresh}>
            <ArrowClockwiseIcon data-icon="inline-start" />
            다시 시도
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  const groups = groupArrivals(data?.arrivals ?? []);

  if (groups.length === 0) {
    return (
      <Empty className="border p-6">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <TrainIcon />
          </EmptyMedia>
          <EmptyTitle>들어오는 열차가 없습니다</EmptyTitle>
          <EmptyDescription>{stationLabel(stationName)}에 곧 도착하는 열차가 없어요.</EmptyDescription>
        </EmptyHeader>
        <Button size="sm" variant="outline" onClick={onRefresh}>
          <ArrowClockwiseIcon data-icon="inline-start" />
          새로 고침
        </Button>
      </Empty>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          {data && `받은 시각 ${formatFetchedTime(data.fetchedAt)}`}
        </p>
        <Button size="sm" variant="outline" onClick={onRefresh}>
          <ArrowClockwiseIcon data-icon="inline-start" />
          새로 고침
        </Button>
      </div>
      <ul className="flex flex-col gap-3">
        {groups.map((group) => (
          <li key={`${group.line}|${group.direction}`} className="border bg-card p-3">
            <p className="text-sm font-semibold">{group.line}</p>
            <p className="mb-2 text-xs text-muted-foreground">{group.direction}</p>
            <ul className="flex flex-col gap-1">
              {group.arrivals.map((arrival, i) => (
                <li key={i} className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="font-medium">{arrival.message}</span>
                  <span className="text-xs text-muted-foreground">
                    {formatReceivedTime(arrival.receivedAt)}
                  </span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}
