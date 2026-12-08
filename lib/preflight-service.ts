// Shared entry point for the preflight engine: cache (10 minutes per domain)
// and per IP rate limiting, used by the API route, the checker page and MCP.
import { runPreflight, type PreflightReport } from './preflight';
import { createTtlCache, rateLimit, TEN_MINUTES_MS } from './limits';
import { assertPublicHost, BlockedTargetError } from './safe-fetch';

const cache = createTtlCache<PreflightReport>(TEN_MINUTES_MS, 300);

export const PREFLIGHT_RATE = { limit: 8, windowMs: 60_000 };

export type PreflightOutcome =
  | { ok: true; report: PreflightReport; cached: boolean }
  | { ok: false; error: string; retryAfter: number; status: 400 | 429 };

export async function preflightFor(domain: string, ip: string): Promise<PreflightOutcome> {
  const key = domain.toLowerCase();
  const hit = cache.get(key);
  if (hit) return { ok: true, report: hit, cached: true };
  const rl = rateLimit(`preflight:${ip}`, PREFLIGHT_RATE.limit, PREFLIGHT_RATE.windowMs);
  if (!rl.ok) {
    return {
      ok: false,
      status: 429,
      error: `Too many checks from your network. Try again in ${rl.retryAfter} seconds.`,
      retryAfter: rl.retryAfter,
    };
  }
  try {
    await assertPublicHost(key);
  } catch (err) {
    if (err instanceof BlockedTargetError) {
      return { ok: false, status: 400, retryAfter: 0, error: 'That hostname resolves to a private or internal network address. Only public websites can be checked.' };
    }
    // DNS failures fall through: the report explains them.
  }
  const { value, cached } = await cache.run(key, () => runPreflight(key));
  return { ok: true, report: value, cached };
}
