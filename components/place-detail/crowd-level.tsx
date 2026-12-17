import { UserIcon } from "@phosphor-icons/react";
import { cn } from "cn";

import { CROWD_LEVEL_PEOPLE, type CrowdLevel } from "@/lib/crowd/types";

/** 단계별 글자·아이콘 색. 색만으로 구별하지 않도록 단계 이름과 사람 아이콘 수를 함께 쓴다. */
const LEVEL_TONE: Record<CrowdLevel, string> = {
  여유: "text-primary",
  보통: "text-chart-3",
  "약간 붐빔": "text-destructive/70",
  붐빔: "text-destructive",
};

type CrowdLevelProps = {
  level: CrowdLevel;
  /** 단계 이름 글자를 숨기고 아이콘만 보일 때 false. 접근성 이름은 유지한다. */
  showLabel?: boolean;
  className?: string;
};

export function CrowdLevelIndicator({ level, showLabel = true, className }: CrowdLevelProps) {
  const people = CROWD_LEVEL_PEOPLE[level];
  return (
    <span
      data-slot="crowd-level"
      data-level={level}
      className={cn("inline-flex items-center gap-1.5 font-semibold", LEVEL_TONE[level], className)}
    >
      <span aria-hidden className="inline-flex" data-testid="crowd-people">
        {Array.from({ length: people }, (_, i) => (
          <UserIcon key={i} weight="fill" className="size-4" />
        ))}
      </span>
      <span className={showLabel ? undefined : "sr-only"}>{level}</span>
    </span>
  );
}
