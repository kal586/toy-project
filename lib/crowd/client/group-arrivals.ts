import type { TrainArrival } from "@/lib/crowd/types";

export type ArrivalGroup = {
  line: string;
  direction: string;
  arrivals: TrainArrival[];
};

/** 노선과 방면이 같은 열차끼리 묶는다. 처음 나온 순서를 유지한다. */
export function groupArrivals(arrivals: readonly TrainArrival[]): ArrivalGroup[] {
  const groups = new Map<string, ArrivalGroup>();
  for (const arrival of arrivals) {
    const key = `${arrival.line}\u0000${arrival.direction}`;
    const group = groups.get(key);
    if (group) {
      group.arrivals.push(arrival);
    } else {
      groups.set(key, {
        line: arrival.line,
        direction: arrival.direction,
        arrivals: [arrival],
      });
    }
  }
  return [...groups.values()];
}
