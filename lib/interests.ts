/**
 * 관심사 저장소.
 *
 * 로그인 없이도 추천을 맞춤으로 받을 수 있도록 이 기기의 localStorage에 저장한다.
 * 추천 API(/api/recommend?interests=...)는 분야 이름을 행사 분류와, 주제 키워드를 제목·장소와 비교한다.
 *
 * TODO(integration): Supabase 로그인이 연결되면 profiles.interests 컬럼에도 저장해 기기 간 동기화한다.
 */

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

/** 관심사를 저장하고, 같은 화면의 다른 useInterests 인스턴스에도 바로 알린다 */
export function saveInterests(interests: string[]) {
  const clean = interests.filter((v) => ALL_OPTIONS.has(v));
  try {
    if (clean.length > 0) localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* 저장 실패해도 이번 화면에서는 이벤트로 반영 */
  }
  window.dispatchEvent(new CustomEvent(INTERESTS_CHANGE_EVENT));
}
