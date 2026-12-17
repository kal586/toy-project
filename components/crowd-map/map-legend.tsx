import { formatUpdatedAt } from "./format";
import { CROWD_LEGEND } from "./marker-model";
import { PersonGlyph } from "./person-glyph";

/** 단계별 범례와 서울시 기준 시각. 색, 사람 아이콘 수, 글자를 함께 보여 준다. */
export function MapLegend({ updatedAt }: { updatedAt: string | null }) {
  return (
    <section
      aria-label="혼잡도 범례"
      className="flex flex-col gap-1.5 rounded-lg border bg-card/90 px-3 py-2 text-xs text-card-foreground shadow-sm backdrop-blur-sm"
    >
      <p className="text-muted-foreground">
        {updatedAt ? (
          <>
            서울시 기준 <time>{formatUpdatedAt(updatedAt)}</time>
          </>
        ) : (
          "기준 시각을 아직 받지 못했습니다"
        )}
      </p>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-1">
        {CROWD_LEGEND.map(({ level, color, people }) => (
          <li key={level} className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-3.5 shrink-0 rounded-full border-[3px] bg-background"
              style={{ borderColor: color }}
            />
            <span aria-hidden="true" className="flex gap-px text-foreground">
              {Array.from({ length: people }, (_, index) => (
                <PersonGlyph key={index} className="h-2.5 w-2" />
              ))}
            </span>
            <span className="font-medium">{level}</span>
            <span className="sr-only">, 사람 아이콘 {people}개</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
