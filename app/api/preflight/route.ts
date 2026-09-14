import { NextRequest, NextResponse } from 'next/server';
import { normalizeDomain } from '@/lib/scan';
import { runPreflight } from '@/lib/preflight';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const domain = normalizeDomain(req.nextUrl.searchParams.get('domain'));
  if (!domain) {
    return NextResponse.json({ error: 'Provide a bare domain, like example.com.' }, { status: 400 });
  }
  return NextResponse.json(await runPreflight(domain));
}

export function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}
