import { describe, expect, it, vi } from "vitest";
import { createKeyedTtlCache, createTtlCache } from "./ttl-cache";

describe("createTtlCache", () => {
  it("TTL 안에서는 로더를 다시 부르지 않고, 지나면 새로 부른다", async () => {
    let calls = 0;
    let clock = 0;
    const load = vi.fn(async () => ++calls);
    const cache = createTtlCache(load, { ttlMs: 1000, now: () => clock });
    expect(await cache.get()).toBe(1);
    clock = 999;
    expect(await cache.get()).toBe(1);
    clock = 1000;
    expect(await cache.get()).toBe(2);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("동시에 들어온 요청은 로더 하나를 같이 기다린다", async () => {
    let resolve!: (v: string) => void;
    const load = vi.fn(() => new Promise<string>((r) => (resolve = r)));
    const cache = createTtlCache(load, { ttlMs: 1000 });
    const a = cache.get();
    const b = cache.get();
    resolve("ok");
    expect(await Promise.all([a, b])).toEqual(["ok", "ok"]);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("실패는 캐시하지 않는다", async () => {
    const load = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new Error("boom"))
      .mockResolvedValueOnce("ok");
    const cache = createTtlCache(load, { ttlMs: 1000 });
    await expect(cache.get()).rejects.toThrow("boom");
    expect(await cache.get()).toBe("ok");
  });

  it("staleOnError면 실패했을 때 만료된 이전 값을 돌려준다", async () => {
    let clock = 0;
    const load = vi
      .fn<() => Promise<string>>()
      .mockResolvedValueOnce("old")
      .mockRejectedValueOnce(new Error("boom"));
    const cache = createTtlCache(load, { ttlMs: 10, staleOnError: true, now: () => clock });
    expect(await cache.get()).toBe("old");
    clock = 20;
    expect(await cache.get()).toBe("old");
  });
});

describe("createKeyedTtlCache", () => {
  it("키마다 따로 캐시한다", async () => {
    const load = vi.fn(async (key: string) => key.toUpperCase());
    const cache = createKeyedTtlCache(load, { ttlMs: 1000 });
    expect(await cache.get("a")).toBe("A");
    expect(await cache.get("a")).toBe("A");
    expect(await cache.get("b")).toBe("B");
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("staleOnError면 실패했을 때 키별 이전 값을 돌려준다", async () => {
    let clock = 0;
    let fail = false;
    const load = vi.fn(async (key: string) => {
      if (fail) throw new Error("boom");
      return key;
    });
    const cache = createKeyedTtlCache(load, { ttlMs: 10, staleOnError: true, now: () => clock });
    expect(await cache.get("a")).toBe("a");
    clock = 20;
    fail = true;
    expect(await cache.get("a")).toBe("a");
    await expect(cache.get("b")).rejects.toThrow("boom");
  });
});
