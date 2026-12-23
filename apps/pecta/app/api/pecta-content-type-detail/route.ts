import { NextRequest, NextResponse } from 'next/server';
import { detail, readParams } from '@dashboards/sample';
import { PROFILE } from '../../../lib/profile';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const params = readParams(request.url);
  return NextResponse.json(detail(PROFILE, 'content_type', params), {
    headers: { 'Cache-Control': 's-maxage=1800, stale-while-revalidate=300' },
  });
}
