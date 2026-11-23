import { NextRequest, NextResponse } from 'next/server';
import { getEventById } from '@/lib/events';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!id) {
      return NextResponse.json({ error: '이벤트 ID가 필요합니다.' }, { status: 400 });
    }

    const event = await getEventById(decodeURIComponent(id));
    if (!event) {
      return NextResponse.json(
        { error: '요청하신 행사를 찾을 수 없습니다.', id },
        { status: 404 }
      );
    }

    return NextResponse.json(event);
  } catch (error: any) {
    console.error('[/api/events/[id]] Error:', error);
    return NextResponse.json(
      { error: '행사 상세 정보를 가져오는 중 오류가 발생했습니다.', details: error.message },
      { status: 500 }
    );
  }
}
