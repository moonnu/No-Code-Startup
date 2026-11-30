/**
 * 핵심 지표 기록 (린 캔버스: WAU/MAU, D7 리텐션, 추천 → 상세 전환율, 검색 후 상세 도달률, 찜·후기 수)
 *
 * - Supabase analytics_events 테이블에 insert만 한다 (읽기 불가, 요약은 metrics_summary() 함수로만)
 * - 이름·이메일·위치는 보내지 않는다. 기기별 무작위 anon_id, 방문(탭)별 session_id, 로그인했다면 회원 id만
 * - 실패해도 앱 동작에는 영향이 없다 (조용히 무시)
 */
import { createClient } from './supabase/client';

export type AnalyticsEventName =
  | 'app_open'
  | 'recommend_impression'
  | 'recommend_click'
  | 'search'
  | 'event_view'
  | 'favorite_add'
  | 'review_submit'
  | 'apply_click'
  | 'share'
  | 'signup'
  | 'login';

const ANON_KEY = 'oneulmwohae_anon_id';
const SESSION_KEY = 'oneulmwohae_session_id';
const OPENED_KEY = 'oneulmwohae_session_opened';

const randomId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;

function getOrCreate(storage: Storage, key: string): string {
  try {
    let v = storage.getItem(key);
    if (!v) {
      v = randomId();
      storage.setItem(key, v);
    }
    return v;
  } catch {
    return randomId();
  }
}

export function track(name: AnalyticsEventName, options: { eventId?: string; props?: Record<string, unknown> } = {}) {
  if (typeof window === 'undefined') return;
  const supabase = createClient();
  if (!supabase) return;
  const anonId = getOrCreate(localStorage, ANON_KEY);
  const sessionId = getOrCreate(sessionStorage, SESSION_KEY);

  void (async () => {
    try {
      const { data } = await supabase.auth.getSession();
      await supabase.from('analytics_events').insert({
        event_name: name,
        anon_id: anonId,
        session_id: sessionId,
        user_id: data.session?.user?.id ?? null,
        event_id: options.eventId ?? null,
        props: options.props ?? {},
      });
    } catch {
      /* 지표 기록 실패는 무시 */
    }
  })();
}

/** 방문(탭)마다 한 번만 app_open 기록 */
export function trackAppOpen() {
  if (typeof window === 'undefined') return;
  try {
    if (sessionStorage.getItem(OPENED_KEY)) return;
    sessionStorage.setItem(OPENED_KEY, '1');
  } catch {
    /* 저장소를 못 쓰면 매번 기록 */
  }
  track('app_open', { props: { path: window.location.pathname } });
}
