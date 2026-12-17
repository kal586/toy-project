import type { NextRequest } from "next/server";
import type { ApiError, ArrivalsResponse } from "@/lib/crowd/types";
import { getApiMode, DATA_SOURCE_HEADER } from "@/lib/crowd/server/api-mode";
import { isKnownStation } from "@/lib/crowd/data/stations";
import { getArrivals } from "@/lib/crowd/server/subway-arrivals";

const error = (message: string, status: number) =>
  Response.json({ error: message } satisfies ApiError, { status });

export async function GET(request: NextRequest): Promise<Response> {
  const station = request.nextUrl.searchParams.get("station")?.trim();
  if (!station) return error("station 파라미터가 필요합니다.", 400);
  if (!isKnownStation(station)) return error("알 수 없는 역 이름입니다.", 400);

  try {
    return Response.json((await getArrivals(station)) satisfies ArrivalsResponse, {
      headers: { [DATA_SOURCE_HEADER]: getApiMode() },
    });
  } catch {
    return error("열차 도착 정보를 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요.", 502);
  }
}
