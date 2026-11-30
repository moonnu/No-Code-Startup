/**
 * 관심사 저장소.
 *
 * 로그인 없이도 추천을 맞춤으로 받을 수 있도록 이 기기의 localStorage에 저장한다.
 * 추천 API(/api/recommend?interests=...)는 분야 이름을 행사 분류와, 주제 키워드를 제목·장소와 비교한다.
 *
 * 로그인하면 profiles.interests에도 저장해 다른 기기에서도 같은 관심사를 쓴다.
 */
import { getSupabaseSession } from './supabase/currentUser';

export interface InterestGroup {
  title: string;
  options: string[];
}

export const INTEREST_GROUPS: InterestGroup[] = [
  { title: '분야', options: ['전시', '공연', '축제', '교육', '체험'] },
  {
    title: '주제',
    options: ['미술', '사진', '음악', '클래식', '국악', '연극', '뮤지컬', '영화', '역사', '독서', '공예', '과학'],
  },
];

const ALL_OPTIONS = new Set(INTEREST_GROUPS.flatMap((g) => g.options));

const STORAGE_KEY = 'oneulmwohae_interests';
export const INTERESTS_CHANGE_EVENT = 'oneulmwohae:interests-change';

export function readInterests(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string' && ALL_OPTIONS.has(v)) : [];
  } catch {
    return [];
  }
}

function writeLocal(clean: string[]) {
  try {
    if (clean.length > 0) localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* 저장 실패해도 이번 화면에서는 이벤트로 반영 */
  }
  window.dispatchEvent(new CustomEvent(INTERESTS_CHANGE_EVENT));
}

/** 관심사를 저장하고(로그인했으면 계정에도), 같은 화면의 다른 useInterests 인스턴스에도 바로 알린다 */
export function saveInterests(interests: string[]) {
  const clean = interests.filter((v) => ALL_OPTIONS.has(v));
  writeLocal(clean);
  void (async () => {
    const session = await getSupabaseSession();
    if (!session) return;
    const { error } = await session.supabase
      .from('profiles')
      .update({ interests: clean, updated_at: new Date().toISOString() })
      .eq('id', session.userId);
    if (error) console.warn('관심사 저장 실패:', error.message);
  })();
}

/**
 * 로그인 상태면 계정의 관심사를 가져와 이 기기에 반영한다.
 * 계정에 아직 관심사가 없고 이 기기에 골라 둔 게 있으면, 그걸 계정으로 올린다.
 */
export async function syncInterestsWithAccount() {
  const session = await getSupabaseSession();
  if (!session) return;
  const { data, error } = await session.supabase
    .from('profiles')
    .select('interests')
    .eq('id', session.userId)
    .maybeSingle();
  if (error || !data) return;
  const remote = (Array.isArray(data.interests) ? data.interests : []).filter((v: unknown): v is string =>
    typeof v === 'string' && ALL_OPTIONS.has(v)
  );
  const local = readInterests();
  if (remote.length > 0) {
    if (remote.join(',') !== local.join(',')) writeLocal(remote);
  } else if (local.length > 0) {
    await session.supabase
      .from('profiles')
      .update({ interests: local, updated_at: new Date().toISOString() })
      .eq('id', session.userId);
  }
}
