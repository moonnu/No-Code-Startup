/**
 * 신청 내역 저장소.
 *
 * "신청하기"는 외부 예약 페이지(서울시 공공서비스예약 등)로 이동하는 것이라 실제 신청 완료 여부는 알 수 없다.
 * 그래서 "신청 페이지로 이동한 기록"을 남겨 내 활동에서 다시 찾아갈 수 있게 한다.
 * - Supabase로 로그인: applications 테이블에 저장 (기기가 바뀌어도 유지)
 * - 그 외(임시 로그인 등): 이 기기의 localStorage에 저장
 */
import type { EventSnapshot } from './demoStore';
import { getSupabaseSession } from './supabase/currentUser';

export interface ApplicationRecord {
  id: string;
  event_id: string;
  url: string;
  event_snapshot: EventSnapshot;
  applied_at: string;
}

const KEY = 'oneulmwohae_applications';

function readLocal(): ApplicationRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? (parsed as ApplicationRecord[]) : [];
  } catch {
    return [];
  }
}

function writeLocal(list: ApplicationRecord[]) {
  try {
    if (list.length > 0) localStorage.setItem(KEY, JSON.stringify(list));
    else localStorage.removeItem(KEY);
  } catch {
    /* 저장 공간 부족 등은 무시 */
  }
}

function addLocal(eventId: string, url: string, snapshot: EventSnapshot) {
  const list = readLocal().filter((a) => a.event_id !== eventId);
  list.unshift({
    id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`,
    event_id: eventId,
    url,
    event_snapshot: snapshot,
    applied_at: new Date().toISOString(),
  });
  writeLocal(list);
}

/** 신청 기록 저장 (같은 행사는 최신 기록 하나만) */
export async function saveApplication(eventId: string, url: string, snapshot: EventSnapshot) {
  const session = await getSupabaseSession();
  if (session) {
    const { error } = await session.supabase.from('applications').upsert(
      { user_id: session.userId, event_id: eventId, url, event_snapshot: snapshot, applied_at: new Date().toISOString() },
      { onConflict: 'user_id,event_id' }
    );
    if (!error) return;
    console.warn('신청 내역 저장 실패, 기기에 저장:', error.message);
  }
  addLocal(eventId, url, snapshot);
}

/** 신청 기록 목록 (최근 순). 로그인 후 처음 불러올 때 이 기기에 남아 있던 기록은 계정으로 옮긴다 */
export async function fetchApplications(): Promise<ApplicationRecord[]> {
  const session = await getSupabaseSession();
  if (!session) return readLocal();

  const local = readLocal();
  if (local.length > 0) {
    const { error } = await session.supabase.from('applications').upsert(
      local.map((a) => ({
        user_id: session.userId,
        event_id: a.event_id,
        url: a.url,
        event_snapshot: a.event_snapshot,
        applied_at: a.applied_at,
      })),
      { onConflict: 'user_id,event_id' }
    );
    if (!error) writeLocal([]);
  }

  const { data, error } = await session.supabase
    .from('applications')
    .select('id, event_id, url, event_snapshot, applied_at')
    .order('applied_at', { ascending: false });
  if (error) return readLocal(); // 테이블이 아직 없으면 기기 기록이라도 보여준다
  return (data || []) as ApplicationRecord[];
}

export async function deleteApplication(eventId: string) {
  const session = await getSupabaseSession();
  if (session) {
    await session.supabase.from('applications').delete().eq('event_id', eventId);
  }
  writeLocal(readLocal().filter((a) => a.event_id !== eventId));
}
