/**
 * 값 하나를 TTL 동안 메모리에 두는 캐시.
 *
 * - TTL 안에서는 로더를 다시 부르지 않는다.
 * - 같은 순간에 들어온 요청은 진행 중인 로더 하나를 같이 기다린다(stampede 방지).
 * - 로더가 실패하면 캐시하지 않고 오류를 그대로 전달한다. 단, 이전에 성공한 값이
 *   있고 `staleOnError`가 켜져 있으면 그 값을 돌려준다.
 *
 * 서버 프로세스(또는 서버리스 인스턴스) 하나 안에서만 공유된다.
 */
export type TtlCacheOptions = {
  ttlMs: number;
  /** 로더가 실패했을 때 만료된 이전 값을 대신 돌려줄지 여부. 기본 false. */
  staleOnError?: boolean;
  now?: () => number;
};

export function createTtlCache<T>(
  load: () => Promise<T>,
  { ttlMs, staleOnError = false, now = Date.now }: TtlCacheOptions,
) {
  let entry: { value: T; expiresAt: number } | null = null;
  let inflight: Promise<T> | null = null;

  const get = async (): Promise<T> => {
    if (entry && now() < entry.expiresAt) return entry.value;
    if (inflight) return inflight;

    inflight = (async () => {
      try {
        const value = await load();
        entry = { value, expiresAt: now() + ttlMs };
        return value;
      } catch (error) {
        if (staleOnError && entry) return entry.value;
        throw error;
      } finally {
        inflight = null;
      }
    })();
    return inflight;
  };

  const clear = () => {
    entry = null;
  };

  return { get, clear };
}

/** 키별로 TTL 캐시를 따로 두는 버전. 키 수가 한없이 늘지 않도록 만료된 항목을 정리한다. */
export function createKeyedTtlCache<T>(
  load: (key: string) => Promise<T>,
  { ttlMs, staleOnError = false, now = Date.now, maxEntries = 500 }: TtlCacheOptions & { maxEntries?: number },
) {
  const caches = new Map<string, ReturnType<typeof createTtlCache<T>>>();
  const expiries = new Map<string, number>();

  const get = (key: string): Promise<T> => {
    if (caches.size >= maxEntries && !caches.has(key)) {
      for (const [k, expiresAt] of expiries) {
        if (expiresAt <= now()) {
          caches.delete(k);
          expiries.delete(k);
        }
      }
      if (caches.size >= maxEntries) {
        const oldest = caches.keys().next().value;
        if (oldest !== undefined) {
          caches.delete(oldest);
          expiries.delete(oldest);
        }
      }
    }
    let cache = caches.get(key);
    if (!cache) {
      cache = createTtlCache(() => load(key), { ttlMs, staleOnError, now });
      caches.set(key, cache);
    }
    expiries.set(key, now() + ttlMs);
    return cache.get();
  };

  return { get };
}
