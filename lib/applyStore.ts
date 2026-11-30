/**
 * 신청 내역 저장소.
 *
 * "신청하기"는 외부 예약 페이지(서울시 공공서비스예약 등)로 이동하는 것이라 실제 신청 완료 여부는 알 수 없다.
 * 그래서 "신청 페이지로 이동한 기록"을 이 기기에 남겨 내 활동에서 다시 찾아갈 수 있게 한다.
 *
 * TODO(integration): Supabase 연결 후 applications 테이블(user_id, event_id, url, event_snapshot, applied_at)에 저장한다.
 */
import type { EventSnapshot } from './demoStore';

export interface ApplicationRecord {
  id: string;
  event_id: string;
  url: string;
  event_snapshot: EventSnapshot;
  applied_at: string;
}

const KEY = 'oneulmwohae_applications';

export function listApplications(): ApplicationRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? (parsed as ApplicationRecord[]) : [];
  } catch {
    return [];
  }
}

function write(list: ApplicationRecord[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* 저장 공간 부족 등은 무시 */
  }
}

/** 같은 행사는 최신 기록 하나만 남기고 맨 앞으로 올린다 */
export function addApplication(eventId: string, url: string, snapshot: EventSnapshot) {
  const list = listApplications().filter((a) => a.event_id !== eventId);
  list.unshift({
    id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`,
    event_id: eventId,
    url,
    event_snapshot: snapshot,
    applied_at: new Date().toISOString(),
  });
  write(list);
}

export function removeApplication(eventId: string) {
  write(listApplications().filter((a) => a.event_id !== eventId));
}
