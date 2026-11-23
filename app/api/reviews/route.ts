import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({
      reviews: [],
      stats: { count: 0, average: 0 },
      message: 'Supabase unconfigured',
    });
  }

  const { searchParams } = new URL(request.url);
  const eventId = searchParams.get('eventId');
  const isMy = searchParams.get('my') === 'true';

  if (isMy) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ reviews: [] });
    }

    const { data: myReviews, error } = await supabase
      .from('reviews')
      .select('id, event_id, rating, content, event_snapshot, created_at, updated_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ reviews: myReviews || [] });
  }

  if (eventId) {
    const { data: reviews, error } = await supabase
      .from('reviews')
      .select('id, user_id, rating, content, created_at, updated_at')
      .eq('event_id', eventId)
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const list = reviews || [];
    const count = list.length;
    const average = count > 0 ? list.reduce((acc, r) => acc + r.rating, 0) / count : 0;

    return NextResponse.json({
      reviews: list,
      stats: {
        count,
        average: Math.round(average * 10) / 10,
      },
    });
  }

  return NextResponse.json({ error: 'eventId or my=true is required' }, { status: 400 });
}

export async function POST(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase unconfigured' }, { status: 400 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { eventId, rating, content, snapshot } = body;

    if (!eventId || !rating || !content) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const { error } = await supabase.from('reviews').upsert(
      {
        user_id: user.id,
        event_id: eventId,
        rating: Number(rating),
        content: String(content).trim(),
        event_snapshot: snapshot || {},
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,event_id' }
    );

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase unconfigured' }, { status: 400 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Review id is required' }, { status: 400 });
    }

    const { error } = await supabase
      .from('reviews')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
