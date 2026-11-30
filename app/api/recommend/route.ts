import { NextRequest, NextResponse } from 'next/server';
import { fetchAllEvents } from '@/lib/events';
import { recommendEvents } from '@/lib/recommend';
import { getWeather } from '@/lib/sources/kmaWeather';
import { SEOUL_CITY_HALL } from '@/lib/utils/geo';
import { getPopularityMap } from '@/lib/popularity';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const latParam = searchParams.get('lat');
    const lngParam = searchParams.get('lng');
    const interestsParam = searchParams.get('interests');

    const lat = latParam ? parseFloat(latParam) : undefined;
    const lng = lngParam ? parseFloat(lngParam) : undefined;
    const interests = interestsParam
      ? interestsParam.split(',').map((s) => s.trim()).filter(Boolean)
      : [];

    const weatherLat = lat !== undefined ? lat : SEOUL_CITY_HALL.lat;
    const weatherLng = lng !== undefined ? lng : SEOUL_CITY_HALL.lng;

    // 날씨 정보와 행사 목록을 병렬 조회
    const [weather, allEvents, popularity] = await Promise.all([
      getWeather(weatherLat, weatherLng),
      fetchAllEvents(),
      getPopularityMap(),
    ]);

    const result = recommendEvents(allEvents, {
      weather,
      lat,
      lng,
      interests,
      popularity,
    });

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('[/api/recommend] Error:', error);
    return NextResponse.json(
      { error: '추천 행사를 가져오는 중 오류가 발생했습니다.', details: error.message },
      { status: 500 }
    );
  }
}
