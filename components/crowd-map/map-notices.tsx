import { SpinnerGapIcon, WarningCircleIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";

const NOTICE_CLASS =
  "flex items-center gap-2 rounded-lg border bg-card/90 px-3 py-2 text-sm text-card-foreground shadow-sm backdrop-blur-sm";

/** 혼잡도를 불러오는 중. 지도 조작은 막지 않으므로 클릭을 가로채지 않는다. */
export function LoadingNotice() {
  return (
    <div role="status" className={`${NOTICE_CLASS} pointer-events-none`}>
      <SpinnerGapIcon aria-hidden="true" className="size-4 animate-spin" />
      혼잡도를 불러오는 중입니다
    </div>
  );
}

export function EmptyNotice() {
  return (
    <div role="status" className={`${NOTICE_CLASS} pointer-events-none`}>
      지도에 보여 줄 지역이 아직 없습니다
    </div>
  );
}

/** 혼잡도 전체를 불러오지 못했을 때. 지도는 그대로 쓸 수 있다. */
export function ErrorNotice({ onRetry }: { onRetry?: () => void }) {
  return (
    <div role="alert" className={`${NOTICE_CLASS} border-destructive/40`}>
      <WarningCircleIcon
        aria-hidden="true"
        className="size-4 shrink-0 text-destructive"
      />
      <span>혼잡도를 불러오지 못했습니다</span>
      {onRetry ? (
        <Button type="button" size="sm" variant="outline" onClick={onRetry}>
          다시 시도
        </Button>
      ) : null}
    </div>
  );
}

/** 카카오맵 앱 키가 없을 때 지도 자리에 보여 주는 설정 안내. */
export function MissingKeyNotice() {
  return (
    <div
      role="status"
      className="flex size-full flex-col items-center justify-center gap-3 bg-muted p-6 text-center"
    >
      <WarningCircleIcon aria-hidden="true" className="size-8 text-muted-foreground" />
      <h2 className="text-base font-semibold">카카오맵 앱 키가 필요합니다</h2>
      <ol className="flex max-w-sm list-decimal flex-col gap-1 pl-5 text-left text-sm text-muted-foreground">
        <li>카카오 개발자 콘솔에서 앱을 만들고 JavaScript 키를 확인합니다.</li>
        <li>
          JavaScript SDK 도메인에{" "}
          <code className="rounded bg-background px-1 font-mono text-xs">
            http://localhost:3000
          </code>
          을 등록합니다.
        </li>
        <li>
          <code className="rounded bg-background px-1 font-mono text-xs">
            .env.local
          </code>
          에{" "}
          <code className="rounded bg-background px-1 font-mono text-xs">
            NEXT_PUBLIC_KAKAO_MAP_APP_KEY
          </code>
          를 추가하고 개발 서버를 다시 시작합니다.
        </li>
      </ol>
    </div>
  );
}

/** SDK 스크립트를 불러오지 못했을 때(네트워크, 잘못된 키, 미등록 도메인 등). */
export function SdkErrorNotice({ onRetry }: { onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="flex size-full flex-col items-center justify-center gap-3 bg-muted p-6 text-center"
    >
      <WarningCircleIcon aria-hidden="true" className="size-8 text-destructive" />
      <h2 className="text-base font-semibold">지도를 불러오지 못했습니다</h2>
      <p className="max-w-sm text-sm text-muted-foreground">
        네트워크 연결, 앱 키, 카카오 콘솔에 등록한 사이트 도메인을 확인한 뒤 다시
        시도해 주세요.
      </p>
      <Button type="button" variant="outline" onClick={onRetry}>
        다시 시도
      </Button>
    </div>
  );
}
