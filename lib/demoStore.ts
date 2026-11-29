/**
 * 임시 로그인(체험 모드) 저장소.
 *
 * 소셜 로그인(Supabase) 연동 전까지 찜·후기·프로필 흐름을 체험할 수 있도록
 * 이 기기의 localStorage에만 데이터를 저장한다. 서버로는 아무것도 보내지 않는다.
 *
 * TODO(integration): Supabase 소셜 로그인이 연결되면 체험 모드 버튼을 숨기고
 * (AuthContext의 showDemoLogin 조건) 이 저장소는 사용하지 않는다.
 */

export interface DemoUser {
  id: string;
  nickname: string;
  createdAt: string;
}

export interface DemoProfile {
  nickname: string;
  student_verified: 'none' | 'pending' | 'verified';
  school_email?: string;
}

/** 찜/후기에 함께 저장하는 행사 요약 (기존 API의 event_snapshot과 같은 모양) */
export interface EventSnapshot {
  title?: string;
  imageUrl?: string;
  startDate?: string;
  endDate?: string;
  venue?: string;
  district?: string;
  category?: string;
  isFree?: boolean;
  priceType?: string;
}

export interface DemoFavorite {
  id: string;
  event_id: string;
  event_snapshot: EventSnapshot;
  created_at: string;
}

export interface DemoReview {
  id: string;
  event_id: string;
  user_id: string;
  user_name: string;
  rating: number;
  content: string;
  event_snapshot: EventSnapshot;
  created_at: string;
  updated_at: string;
}

const KEYS = {
  user: 'oneulmwohae_demo_user',
  profile: 'oneulmwohae_demo_profile',
  favorites: 'oneulmwohae_demo_favorites',
  reviews: 'oneulmwohae_demo_reviews',
};

export const DEMO_USER_ID = 'demo-user';

function read<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* 저장 공간 부족 등은 무시 */
  }
}

const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

// ── 세션 ──
export function getDemoUser(): DemoUser | null {
  return read<DemoUser | null>(KEYS.user, null);
}

/** 지금 체험 모드로 로그인돼 있는지 (React 상태가 아니라 저장소 기준으로 즉시 판별) */
export function isDemoSession(): boolean {
  return getDemoUser() !== null;
}

export function startDemoSession(): DemoUser {
  const existing = getDemoUser();
  if (existing) return existing;
  const profile = getDemoProfile();
  const user: DemoUser = { id: DEMO_USER_ID, nickname: profile.nickname, createdAt: new Date().toISOString() };
  write(KEYS.user, user);
  return user;
}

/** 로그아웃: 세션만 지우고 찜·후기는 남겨 다시 로그인하면 이어서 볼 수 있게 한다 */
export function endDemoSession() {
  try {
    localStorage.removeItem(KEYS.user);
  } catch {
    /* noop */
  }
}

// ── 프로필 ──
export function getDemoProfile(): DemoProfile {
  return read<DemoProfile>(KEYS.profile, { nickname: '체험 사용자', student_verified: 'none' });
}

export function saveDemoProfile(profile: DemoProfile) {
  write(KEYS.profile, profile);
}

// ── 찜 ──
export function listDemoFavorites(): DemoFavorite[] {
  return read<DemoFavorite[]>(KEYS.favorites, []);
}

export function isDemoFavorite(eventId: string): boolean {
  return listDemoFavorites().some((f) => f.event_id === eventId);
}

export function addDemoFavorite(eventId: string, snapshot: EventSnapshot) {
  const list = listDemoFavorites().filter((f) => f.event_id !== eventId);
  list.unshift({ id: uid(), event_id: eventId, event_snapshot: snapshot, created_at: new Date().toISOString() });
  write(KEYS.favorites, list);
}

export function removeDemoFavorite(eventId: string) {
  write(
    KEYS.favorites,
    listDemoFavorites().filter((f) => f.event_id !== eventId)
  );
}

// ── 후기 ──
export function listDemoReviews(eventId?: string): DemoReview[] {
  const all = read<DemoReview[]>(KEYS.reviews, []);
  return eventId ? all.filter((r) => r.event_id === eventId) : all;
}

/** 행사당 후기 1개: 있으면 수정, 없으면 추가 */
export function upsertDemoReview(eventId: string, rating: number, content: string, snapshot: EventSnapshot) {
  const all = listDemoReviews();
  const now = new Date().toISOString();
  const idx = all.findIndex((r) => r.event_id === eventId);
  if (idx >= 0) {
    all[idx] = { ...all[idx], rating, content, event_snapshot: snapshot ?? all[idx].event_snapshot, updated_at: now };
  } else {
    all.unshift({
      id: uid(),
      event_id: eventId,
      user_id: DEMO_USER_ID,
      user_name: getDemoProfile().nickname,
      rating,
      content,
      event_snapshot: snapshot,
      created_at: now,
      updated_at: now,
    });
  }
  write(KEYS.reviews, all);
}

export function deleteDemoReview(reviewId: string) {
  write(
    KEYS.reviews,
    listDemoReviews().filter((r) => r.id !== reviewId)
  );
}
