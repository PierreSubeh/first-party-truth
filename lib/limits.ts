// Basic in memory rate limiting and result caching. Per serverless instance,
// which is acceptable here: it stops casual hammering and repeat checks of the
// same domain, while CDN Cache-Control handles the rest.

type Hits = { stamps: number[] };
const buckets = new Map<string, Hits>();

export function clientIp(headers: Headers): string {
  const fwd = headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return headers.get('x-real-ip') || 'unknown';
}

export function rateLimit(key: string, limit: number, windowMs: number): { ok: boolean; retryAfter: number } {
  const now = Date.now();
  const entry = buckets.get(key) ?? { stamps: [] };
  entry.stamps = entry.stamps.filter((t) => now - t < windowMs);
  if (entry.stamps.length >= limit) {
    buckets.set(key, entry);
    return { ok: false, retryAfter: Math.ceil((windowMs - (now - entry.stamps[0])) / 1000) };
  }
  entry.stamps.push(now);
  buckets.set(key, entry);
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) {
      if (!v.stamps.some((t) => now - t < windowMs)) buckets.delete(k);
    }
  }
  return { ok: true, retryAfter: 0 };
}

interface CacheEntry<T> {
  at: number;
  value: T;
}

export function createTtlCache<T>(ttlMs: number, maxEntries = 500) {
  const store = new Map<string, CacheEntry<T>>();
  const inflight = new Map<string, Promise<T>>();
  return {
    get(key: string): T | undefined {
      const hit = store.get(key);
      if (!hit) return undefined;
      if (Date.now() - hit.at > ttlMs) {
        store.delete(key);
        return undefined;
      }
      return hit.value;
    },
    has(key: string): boolean {
      return this.get(key) !== undefined;
    },
    /** Run `fn` once per key within the TTL; concurrent callers share one promise. */
    async run(key: string, fn: () => Promise<T>): Promise<{ value: T; cached: boolean }> {
      const hit = this.get(key);
      if (hit !== undefined) return { value: hit, cached: true };
      const pending = inflight.get(key);
      if (pending) return { value: await pending, cached: true };
      const p = fn();
      inflight.set(key, p);
      try {
        const value = await p;
        store.set(key, { at: Date.now(), value });
        if (store.size > maxEntries) {
          const oldest = store.keys().next().value;
          if (oldest !== undefined) store.delete(oldest);
        }
        return { value, cached: false };
      } finally {
        inflight.delete(key);
      }
    },
  };
}

export const TEN_MINUTES_MS = 10 * 60 * 1000;
