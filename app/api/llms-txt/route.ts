import { trackUse } from '@/lib/track';
import { NextRequest, NextResponse } from 'next/server';
import { normalizeDomain } from '@/lib/scan';
import { clientIp, rateLimit, createTtlCache, TEN_MINUTES_MS } from '@/lib/limits';
import { buildFromDomain, buildFromUrls, LlmsInputError, type LlmsResult } from '@/lib/llms-txt';
import { BlockedTargetError } from '@/lib/safe-fetch';

export const runtime = 'nodejs';
export const maxDuration = 60;
export const dynamic = 'force-dynamic';

const cache = createTtlCache<LlmsResult>(TEN_MINUTES_MS, 200);

function fail(message: string, status: number, retryAfter?: number) {
  return NextResponse.json(
    { error: message },
    { status, headers: { 'Cache-Control': 'no-store', ...(retryAfter ? { 'Retry-After': String(retryAfter) } : {}) } },
  );
}

function errorMessage(err: unknown): string {
  if (err instanceof BlockedTargetError) return 'That hostname resolves to a private or internal network address. Only public websites can be read.';
  const code = (err as NodeJS.ErrnoException)?.code;
  if (code === 'ENOTFOUND' || code === 'EAI_AGAIN') return 'The domain did not resolve in DNS.';
  return err instanceof Error ? err.message : 'The site could not be read.';
}

export async function GET(req: NextRequest) {
  const domain = normalizeDomain(req.nextUrl.searchParams.get('domain'));
  const asText = req.nextUrl.searchParams.get('format') === 'text';
  if (!domain) return fail('Provide a bare domain, like example.com.', 400);

  let result: LlmsResult | undefined = cache.get(domain);
  if (!result) {
    const rl = rateLimit(`llms:${clientIp(req.headers)}`, 6, 60_000);
    if (!rl.ok) return fail(`Too many requests. Try again in ${rl.retryAfter} seconds.`, 429, rl.retryAfter);
    try {
      result = (await cache.run(domain, () => buildFromDomain(domain))).value;
    } catch (err) {
      return fail(errorMessage(err), err instanceof BlockedTargetError ? 400 : 422);
    }
  }
  trackUse('tool_use', req, { tool: 'llms_txt', mode: 'domain' });
  const headers = { 'Cache-Control': 'public, max-age=0, s-maxage=600', 'X-Robots-Tag': 'noindex' };
  if (asText) {
    return new NextResponse(result.llms_txt, { headers: { ...headers, 'Content-Type': 'text/plain; charset=utf-8' } });
  }
  return NextResponse.json(result, { headers });
}

export async function POST(req: NextRequest) {
  const rl = rateLimit(`llms:${clientIp(req.headers)}`, 6, 60_000);
  if (!rl.ok) return fail(`Too many requests. Try again in ${rl.retryAfter} seconds.`, 429, rl.retryAfter);
  let urls: unknown;
  try {
    const body = await req.json();
    urls = body?.urls;
  } catch {
    return fail('Send JSON like {"urls": ["https://example.com/", "https://example.com/about"]}.', 400);
  }
  if (!Array.isArray(urls) || !urls.every((u) => typeof u === 'string')) {
    return fail('Send JSON like {"urls": ["https://example.com/", "https://example.com/about"]}.', 400);
  }
  try {
    const result = await buildFromUrls((urls as string[]).slice(0, 200));
    trackUse('tool_use', req, { tool: 'llms_txt', mode: 'urls' });
    return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
  } catch (err) {
    return fail(errorMessage(err), err instanceof BlockedTargetError || err instanceof LlmsInputError ? 400 : 422);
  }
}

export function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}
