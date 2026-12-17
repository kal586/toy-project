import { describe, expect, it } from "vitest";
import { getApiMode } from "./api-mode";

describe("getApiMode", () => {
  it("기본값은 운영에서만 live", () => {
    expect(getApiMode({ NODE_ENV: "production" })).toBe("live");
    expect(getApiMode({ NODE_ENV: "development" })).toBe("mock");
    expect(getApiMode({ NODE_ENV: "test" })).toBe("mock");
    expect(getApiMode({})).toBe("mock");
  });

  it("SEOUL_API_MODE가 기본값을 이긴다", () => {
    expect(getApiMode({ NODE_ENV: "development", SEOUL_API_MODE: "live" })).toBe("live");
    expect(getApiMode({ NODE_ENV: "production", SEOUL_API_MODE: "mock" })).toBe("mock");
    expect(getApiMode({ NODE_ENV: "production", SEOUL_API_MODE: "아무거나" })).toBe("live");
  });
});
