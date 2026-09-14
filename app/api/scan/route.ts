import { NextRequest, NextResponse } from 'next/server';
import { normalizeDomain, scanDomain } from '@/lib/scan';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const domain = normalizeDomain(req.nextUrl.searchParams.get('domain'));
  if (!domain) {
    return NextResponse.json({ error: 'Provide a bare domain, like example.com.' }, { status: 400 });
  }
  return NextResponse.json(await scanDomain(domain));
}

export function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}
