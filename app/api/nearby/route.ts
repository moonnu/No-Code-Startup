import { NextRequest, NextResponse } from 'next/server';
import { fetchNearbyPlaces } from '@/lib/sources/tourApi';
import { SEOUL_CITY_HALL } from '@/lib/utils/geo';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const latParam = searchParams.get('lat');
    const lngParam = searchParams.get('lng');
    const radiusParam = searchParams.get('radius');

    const lat = latParam ? parseFloat(latParam) : SEOUL_CITY_HALL.lat;
    const lng = lngParam ? parseFloat(lngParam) : SEOUL_CITY_HALL.lng;
    const radius = radiusParam ? parseInt(radiusParam, 10) : 2000;

    const places = await fetchNearbyPlaces(lat, lng, radius);
    return NextResponse.json({ places, count: places.length });
  } catch (error: any) {
    console.error('[/api/nearby] Error:', error);
    return NextResponse.json(
      { error: '주변 정보를 가져오는 중 오류가 발생했습니다.', details: error.message },
      { status: 500 }
    );
  }
}
