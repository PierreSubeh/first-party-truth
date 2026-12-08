import { trackUse } from '@/lib/track';
import { NextRequest, NextResponse } from 'next/server';
import { normalizeDomain } from '@/lib/scan';
import { clientIp } from '@/lib/limits';
import { preflightFor } from '@/lib/preflight-service';

export const runtime = 'nodejs';
export const maxDuration = 60;
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const domain = normalizeDomain(req.nextUrl.searchParams.get('domain') ?? req.nextUrl.searchParams.get('url'));
  if (!domain) {
    return NextResponse.json({ error: 'Provide a bare domain, like example.com.' }, { status: 400 });
  }
  const outcome = await preflightFor(domain, clientIp(req.headers));
  if (!outcome.ok) {
    return NextResponse.json(
      { error: outcome.error },
      {
        status: outcome.status,
        headers: outcome.status === 429 ? { 'Retry-After': String(outcome.retryAfter), 'Cache-Control': 'no-store' } : { 'Cache-Control': 'no-store' },
      },
    );
  }
  trackUse('tool_use', req, { tool: 'preflight', verdict: String((outcome.report as { verdict?: unknown }).verdict ?? 'unknown'), cached: outcome.cached });
  return NextResponse.json(outcome.report, {
    headers: {
      // Repeat checks of the same domain within 10 minutes are served from cache.
      'Cache-Control': 'public, max-age=0, s-maxage=600, stale-while-revalidate=60',
      'X-Preflight-Cache': outcome.cached ? 'hit' : 'miss',
      'X-Robots-Tag': 'noindex',
    },
  });
}

export function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}
