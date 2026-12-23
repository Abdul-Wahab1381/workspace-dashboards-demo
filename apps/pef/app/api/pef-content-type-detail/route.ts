import { NextRequest, NextResponse } from 'next/server';
import { detail, readParams } from '@dashboards/sample';
import { PROFILE } from '../../../lib/profile';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  return NextResponse.json(detail(PROFILE, 'content_type', readParams(request.url)), {
    headers: { 'Cache-Control': 's-maxage=1800, stale-while-revalidate=300' },
  });
}
