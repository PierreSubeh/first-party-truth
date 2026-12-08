import { trackUse } from '@/lib/track';
import { NextRequest, NextResponse } from 'next/server';
import { normalizeDomain, scanDomain } from '@/lib/scan';
import { clientIp, rateLimit } from '@/lib/limits';
import { BlockedTargetError } from '@/lib/safe-fetch';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const domain = normalizeDomain(req.nextUrl.searchParams.get('domain'));
  if (!domain) {
    return NextResponse.json({ error: 'Provide a bare domain, like example.com.' }, { status: 400 });
  }
  const rl = rateLimit(`scan:${clientIp(req.headers)}`, 10, 60_000);
  if (!rl.ok) {
    return NextResponse.json(
      { error: `Too many scans from your network. Try again in ${rl.retryAfter} seconds.` },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfter), 'Cache-Control': 'no-store' } },
    );
  }
  try {
    const result = await scanDomain(domain);
    trackUse('tool_use', req, { tool: 'scan' });
    return NextResponse.json(result, { headers: { 'X-Robots-Tag': 'noindex' } });
  } catch (err) {
    if (err instanceof BlockedTargetError) {
      return NextResponse.json(
        { error: 'That hostname resolves to a private or internal network address. Only public websites can be scanned.' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } },
      );
    }
    return NextResponse.json({ error: 'The scan failed.' }, { status: 502, headers: { 'Cache-Control': 'no-store' } });
  }
}

export function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}
