import { NextRequest, NextResponse } from 'next/server';
import { getCongestionNear } from '@/lib/sources/seoulCitydata';
import { isInSeoulArea } from '@/lib/utils/geo';

export const dynamic = 'force-dynamic';

/** GET /api/congestion?lat=..&lng=..  → { congestion: CongestionInfo | null } */
export async function GET(request: NextRequest) {
  const lat = Number(request.nextUrl.searchParams.get('lat'));
  const lng = Number(request.nextUrl.searchParams.get('lng'));
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || !isInSeoulArea(lat, lng)) {
    return NextResponse.json({ congestion: null });
  }
  const congestion = await getCongestionNear(lat, lng);
  return NextResponse.json({ congestion });
}
