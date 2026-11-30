import type { SupabaseClient, User } from '@supabase/supabase-js';

/**
 * 로그인한 사용자의 profiles 행이 없으면 만든다. (찜·후기는 profiles.id를 참조하므로 반드시 필요)
 * @returns 새로 만들었으면 true (= 신규 회원)
 */
export async function ensureProfile(supabase: SupabaseClient, user: User, nickname?: string): Promise<boolean> {
  const { data: existing } = await supabase.from('profiles').select('id').eq('id', user.id).maybeSingle();
  if (existing) return false;

  const defaultNickname =
    nickname?.trim() ||
    user.user_metadata?.nickname ||
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    user.email?.split('@')[0] ||
    '대학생';

  const { error } = await supabase.from('profiles').insert({
    id: user.id,
    email: user.email,
    nickname: defaultNickname,
    student_verified: 'none',
  });
  if (error && error.code !== '23505') {
    // 23505 = 이미 있음(동시에 두 번 호출된 경우) → 무시
    console.warn('Profile create error:', error.message);
  }
  return true;
}

/** Supabase 인증 오류를 사용자에게 보여줄 한국어 문구로 바꾼다 */
export function authErrorMessage(message?: string): string {
  const m = (message || '').toLowerCase();
  if (m.includes('invalid login credentials')) return '이메일 또는 비밀번호가 맞지 않아요';
  if (m.includes('already registered') || m.includes('already been registered')) return '이미 가입된 이메일이에요. 로그인해 주세요';
  if (m.includes('password should be at least') || m.includes('weak password')) return '비밀번호는 6자 이상이어야 해요';
  if (m.includes('email not confirmed')) return '메일함에서 인증 링크를 먼저 눌러 주세요';
  if (m.includes('rate limit') || m.includes('too many')) return '요청이 너무 많아요. 잠시 후 다시 시도해 주세요';
  if (m.includes('invalid email') || m.includes('unable to validate email')) return '이메일 형식을 확인해 주세요';
  if (m.includes('same password') || m.includes('different from the old')) return '이전과 다른 비밀번호를 입력해 주세요';
  return '인증에 실패했어요. 다시 시도해 주세요';
}
