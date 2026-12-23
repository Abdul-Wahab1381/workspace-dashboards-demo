import { NextRequest, NextResponse } from 'next/server';
import { dashboardData, readParams } from '@dashboards/sample';
import { PROFILE } from '../../../lib/profile';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  if (!sp.get('start_date') || !sp.get('end_date')) {
    return NextResponse.json({ error: 'start_date and end_date required' }, { status: 400 });
  }
  return NextResponse.json(dashboardData(PROFILE, readParams(request.url)), {
    headers: { 'Cache-Control': 's-maxage=1800, stale-while-revalidate=300' },
  });
}
