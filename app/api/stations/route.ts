import type { StationsResponse } from "@/lib/crowd/types";
import { STATIONS } from "@/lib/crowd/data/stations";

export function GET(): Response {
  return Response.json({ stations: STATIONS } satisfies StationsResponse);
}
