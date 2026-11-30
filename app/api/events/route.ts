import { NextRequest, NextResponse } from 'next/server';
import { getEvents } from '@/lib/events';
import { EventCategory, EventSortType } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;

    const keyword = searchParams.get('keyword') || undefined;
    const category = (searchParams.get('category') as EventCategory | 'all') || undefined;
    const district = searchParams.get('district') || undefined;
    const free = (searchParams.get('free') as 'true' | 'false' | 'all') || undefined;
    const startDate = searchParams.get('startDate') || undefined;
    const endDate = searchParams.get('endDate') || undefined;
    const age = searchParams.get('age') || undefined;
    const placeParam = searchParams.get('place');
    const place = placeParam === 'indoor' || placeParam === 'outdoor' ? placeParam : undefined;
    const sort = (searchParams.get('sort') as EventSortType) || 'popular';

    const latParam = searchParams.get('lat');
    const lngParam = searchParams.get('lng');
    const lat = latParam ? parseFloat(latParam) : undefined;
    const lng = lngParam ? parseFloat(lngParam) : undefined;

    const pageParam = searchParams.get('page');
    const limitParam = searchParams.get('limit');
    const page = pageParam ? parseInt(pageParam, 10) : 1;
    const limit = limitParam ? parseInt(limitParam, 10) : 20;

    const response = await getEvents({
      keyword,
      category,
      district,
      free,
      startDate,
      endDate,
      age,
      place,
      sort,
      lat,
      lng,
      page,
      limit,
    });

    return NextResponse.json(response);
  } catch (error: any) {
    console.error('[/api/events] Error:', error);
    return NextResponse.json(
      { error: '행사 데이터를 가져오는 중 오류가 발생했습니다.', details: error.message },
      { status: 500 }
    );
  }
}
