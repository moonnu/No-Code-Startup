import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { ensureProfile } from '@/lib/supabase/authHelpers';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');
  // 다른 사이트로 보내는 것을 막기 위해 앱 내부 경로만 허용
  const nextRaw = requestUrl.searchParams.get('next') || '/';
  const next = nextRaw.startsWith('/') && !nextRaw.startsWith('//') ? nextRaw : '/';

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

  // 신규 회원(프로필 없음)이면 프로필 생성 후 대학생 인증(선택) 화면으로
  const isNew = await ensureProfile(supabase, data.user);
  if (isNew) {
    return NextResponse.redirect(
      new URL(`/onboarding?returnTo=${encodeURIComponent(next)}`, request.url)
    );
  }

  // 기존 회원이면 returnTo로 복귀
  return NextResponse.redirect(new URL(next, request.url));
}
