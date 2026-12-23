import { NextRequest, NextResponse } from 'next/server';
import { districtSchools, pefData, readParams } from '@dashboards/sample';
import { PROFILE } from '../../../lib/profile';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const drill = sp.get('drill_district');
  if (drill) return NextResponse.json(districtSchools(PROFILE, drill));
  if (!sp.get('start_date') || !sp.get('end_date')) {
    return NextResponse.json({ error: 'start_date and end_date required' }, { status: 400 });
  }
  return NextResponse.json(pefData(PROFILE, readParams(request.url)), {
    headers: { 'Cache-Control': 's-maxage=1800, stale-while-revalidate=300' },
  });
}
