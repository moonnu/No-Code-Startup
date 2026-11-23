import { NextRequest, NextResponse } from 'next/server';
import { getWeather } from '@/lib/sources/kmaWeather';
import { SEOUL_CITY_HALL } from '@/lib/utils/geo';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const latParam = searchParams.get('lat');
    const lngParam = searchParams.get('lng');

    const lat = latParam ? parseFloat(latParam) : SEOUL_CITY_HALL.lat;
    const lng = lngParam ? parseFloat(lngParam) : SEOUL_CITY_HALL.lng;

    const weather = await getWeather(lat, lng);
    return NextResponse.json(weather);
  } catch (error: any) {
    console.error('[/api/weather] Error:', error);
    return NextResponse.json(
      { error: '날씨 정보를 가져오는 중 오류가 발생했습니다.', details: error.message },
      { status: 500 }
    );
  }
}
