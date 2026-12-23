import { NextRequest, NextResponse } from 'next/server';
import { appUsage, readParams } from '@dashboards/sample';
import { PROFILE } from '../../../lib/profile';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  if (!sp.get('start') || !sp.get('end')) {
    return NextResponse.json({ error: 'start and end query params are required (YYYY-MM-DD)' }, { status: 400 });
  }
  return NextResponse.json(appUsage(PROFILE, readParams(request.url)), {
    headers: { 'Cache-Control': 's-maxage=1800, stale-while-revalidate=300' },
  });
}
