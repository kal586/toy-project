import type { ApiError, CrowdResponse } from "@/lib/crowd/types";
import { getApiMode, DATA_SOURCE_HEADER } from "@/lib/crowd/server/api-mode";
import { getCrowd } from "@/lib/crowd/server/seoul-crowd";

export async function GET(): Promise<Response> {
  try {
    return Response.json((await getCrowd()) satisfies CrowdResponse, {
      headers: { [DATA_SOURCE_HEADER]: getApiMode() },
    });
  } catch {
    return Response.json(
      { error: "혼잡도 데이터를 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요." } satisfies ApiError,
      { status: 502 },
    );
  }
}
