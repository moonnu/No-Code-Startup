import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');
  const next = requestUrl.searchParams.get('next') || '/';

  if (!code) {
    return NextResponse.redirect(new URL('/?error=missing_code', request.url));
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.redirect(new URL('/?error=supabase_not_configured', request.url));
  }

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) {
    console.error('Session exchange error:', error);
    return NextResponse.redirect(new URL('/?error=auth_failed', request.url));
  }

  const user = data.user;

  // profiles 테이블 확인
  const { data: profile } = await supabase
    .from('profiles')
    .select('id, nickname')
    .eq('id', user.id)
    .single();

  if (!profile) {
    // 신규 회원: 기본 프로필 생성 후 /onboarding 이동
    const defaultNickname =
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      user.email?.split('@')[0] ||
      '대학생';

    await supabase.from('profiles').insert({
      id: user.id,
      email: user.email,
      nickname: defaultNickname,
      student_verified: 'none',
    });

    return NextResponse.redirect(
      new URL(`/onboarding?returnTo=${encodeURIComponent(next)}`, request.url)
    );
  }

  // 기존 회원이면 returnTo로 복귀
  return NextResponse.redirect(new URL(next, request.url));
}
