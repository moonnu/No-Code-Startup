import { fetchKcisaById, fetchKcisaEvents } from './sources/kcisa';
import { isIndoorEvent, isOutdoorEvent } from './recommend';
import { fetchKopisById, fetchKopisEvents } from './sources/kopis';
import { fetchSeoulCultureById, fetchSeoulCultureEvents } from './sources/seoulCulture';
import {
  fetchSeoulReservationById,
  fetchSeoulReservationEvents,
} from './sources/seoulReservation';
import { Event, EventListResponse, EventQueryParams, EventSortType } from './types';
import { getKSTDateTime } from './utils/date';
import { calculateHaversineDistance, hasRealCoords, SEOUL_CITY_HALL } from './utils/geo';
import { isSupabaseConfigured } from './supabase/client';
import { createServerSupabaseClient } from './supabase/server';

// 인메모리 캐시 설정 (행사 데이터 TTL: 6시간)
const EVENTS_CACHE_TTL = 6 * 60 * 60 * 1000;
let cachedEvents: Event[] | null = null;
let cacheTimestamp = 0;

/**
 * 중복 제거용 제목 정규화 키 생성
 */
function normalizeTitleKey(title: string): string {
  return title
    .replace(/\[.*?\]|\(.*?\)|<.*?>/g, '') // 괄호 내용 제거
    .replace(/[^a-zA-Z0-9가-힣]/g, '') // 특수문자/공백 제거
    .toLowerCase()
    .trim();
}

/**
 * 여러 소스에서 수집된 행사 목록의 중복 제거 및 병합
 * (제목 정규화 키 + 시작일 또는 장소 유사도 기준)
 */
export function deduplicateEvents(events: Event[]): Event[] {
  const map = new Map<string, Event>();

  for (const event of events) {
    const titleKey = normalizeTitleKey(event.title);
    if (!titleKey) continue;

    const dedupeKey = `${titleKey}_${event.startDate || ''}`;

    if (!map.has(dedupeKey)) {
      map.set(dedupeKey, event);
    } else {
      // 이미 존재하는 행사와 병합 (더 풍부한 정보 우선)
      const existing = map.get(dedupeKey)!;

      // 1. 공공서비스예약 링크(reservationUrl)가 있는 것을 우선 채택
      const hasReservation = Boolean(event.reservationUrl);
      const existingHasReservation = Boolean(existing.reservationUrl);

      if (hasReservation && !existingHasReservation) {
        map.set(dedupeKey, {
          ...event,
          imageUrl: event.imageUrl || existing.imageUrl,
          description: event.description || existing.description,
          targetAge: event.targetAge || existing.targetAge,
        });
      } else {
        // 기존 것을 유지하되 비어있는 필드 보강
        map.set(dedupeKey, {
          ...existing,
          imageUrl: existing.imageUrl || event.imageUrl,
          reservationUrl: existing.reservationUrl || event.reservationUrl,
          originalUrl: existing.originalUrl || event.originalUrl,
          description: existing.description || event.description,
          targetAge: existing.targetAge || event.targetAge,
          priceText: existing.priceText || event.priceText,
        });
      }
    }
  }

  return Array.from(map.values());
}

/**
 * 모든 소스에서 행사를 수집하고 인메모리 캐시 갱신 (Fault Tolerance)
 * 한 소스가 실패해도 나머지 소스의 데이터로 정상 반환
 */
export async function fetchAllEvents(forceRefresh = false): Promise<Event[]> {
  const now = Date.now();
  if (!forceRefresh && cachedEvents && now - cacheTimestamp < EVENTS_CACHE_TTL) {
    return cachedEvents;
  }

  // 4개 소스 병렬 수집 (Promise.allSettled로 결함 격리)
  const results = await Promise.allSettled([
    fetchSeoulCultureEvents(1, 500),
    fetchSeoulReservationEvents(1, 500),
    fetchKcisaEvents(1, 200),
    fetchKopisEvents(50),
  ]);

  const rawEvents: Event[] = [];

  const sourceNames = ['Seoul Culture', 'Seoul Reservation', 'KCISA', 'KOPIS'];
  results.forEach((res, index) => {
    if (res.status === 'fulfilled') {
      rawEvents.push(...res.value);
    } else {
      // API 키 마스킹 후 에러 로깅
      const rawReason = String(res.reason?.message || res.reason || '');
      const maskedReason = rawReason.replace(/([?&]service(?:Key)?=)[^&]+/gi, '$1***MASKED***');
      console.warn(`[Event Fetch] ${sourceNames[index]} failed:`, maskedReason);
    }
  });

  const merged = deduplicateEvents(rawEvents);

  if (merged.length > 0 || !cachedEvents) {
    cachedEvents = merged;
    cacheTimestamp = now;
  }

  return cachedEvents || [];
}

/**
 * 단일 행사 상세 조회
 * 1. 캐시에서 검색
 * 2. 캐시에 없으면 ID의 source prefix를 파싱하여 해당 소스에서 직접 조회
 * 3. 그래도 없으면 null 반환
 */
export async function getEventById(id: string): Promise<Event | null> {
  const events = await fetchAllEvents();
  const cachedMatch = events.find((e) => e.id === id);
  if (cachedMatch) {
    return cachedMatch;
  }

  // 캐시에 없을 경우 소스에서 다시 조회 (요구사항 2)
  if (id.startsWith('seoul_reservation_')) {
    const originId = id.replace('seoul_reservation_', '');
    return fetchSeoulReservationById(originId);
  }

  if (id.startsWith('seoul_')) {
    const originId = id.replace('seoul_', '');
    return fetchSeoulCultureById(originId);
  }

  if (id.startsWith('kcisa_')) {
    const originId = id.replace('kcisa_', '');
    return fetchKcisaById(originId);
  }

  if (id.startsWith('kopis_')) {
    const originId = id.replace('kopis_', '');
    return fetchKopisById(originId);
  }

  return null;
}

/**
 * 행사 검색, 필터링, 정렬, 페이지네이션
 */
export async function getEvents(params: EventQueryParams = {}): Promise<EventListResponse> {
  let list = await fetchAllEvents();

  const {
    keyword,
    category,
    district,
    free = 'all',
    startDate,
    endDate,
    age,
    place,
    sort = 'popular',
    lat = SEOUL_CITY_HALL.lat,
    lng = SEOUL_CITY_HALL.lng,
    page = 1,
    limit = 20,
  } = params;

  // 1. 키워드 검색 (제목, 장소, 자치구, 설명)
  if (keyword && keyword.trim()) {
    const kw = keyword.trim().toLowerCase();
    list = list.filter((e) => {
      return (
        e.title.toLowerCase().includes(kw) ||
        e.venue.toLowerCase().includes(kw) ||
        e.district.toLowerCase().includes(kw) ||
        (e.description && e.description.toLowerCase().includes(kw))
      );
    });
  }

  // 2. 카테고리 필터
  if (category && category !== 'all') {
    list = list.filter((e) => e.category === category);
  }

  // 3. 자치구 필터
  if (district && district.trim() && district !== '전체') {
    const dist = district.trim();
    list = list.filter((e) => e.district.includes(dist));
  }

  // 4. 유무료 필터 (free)
  if (free === 'true') {
    list = list.filter((e) => e.isFree || e.priceType === 'free');
  } else if (free === 'false') {
    list = list.filter((e) => !e.isFree && e.priceType === 'paid');
  }

  // 5. 기간 필터
  if (startDate) {
    list = list.filter((e) => e.endDate >= startDate);
  }
  if (endDate) {
    list = list.filter((e) => e.startDate <= endDate);
  }

  // 6. 대상 연령 필터
  if (age && age.trim()) {
    const ageKw = age.trim().toLowerCase();
    list = list.filter((e) => e.targetAge && e.targetAge.toLowerCase().includes(ageKw));
  }

  // 6-1. 날씨 맞춤 (실내/야외) — 추천과 같은 판별 기준 사용
  if (place === 'indoor') {
    list = list.filter((e) => isIndoorEvent(e) && !isOutdoorEvent(e));
  } else if (place === 'outdoor') {
    list = list.filter((e) => isOutdoorEvent(e));
  }

  // 7. 정렬
  // - distance: 현재 위치와의 거리순
  // - popular: TODO(phase5) - 행사 시작일이 가까운 순 + 출처 우선순위로 임시 대체
  // - rating: TODO(phase5) - 후기/별점 연결 전까지 비활성 (ratingAvailable: false)
  const sourcePriority: Record<string, number> = {
    seoul_reservation: 4,
    seoul: 3,
    kopis: 2,
    kcisa: 1,
  };

  const today = getKSTDateTime().dateString;
  const supabaseAvailable = isSupabaseConfigured();

  if (sort === 'distance') {
    // 좌표가 없어 시청 좌표로 채워진 행사는 거리를 알 수 없으므로 맨 뒤로 보낸다
    list = [...list].sort((a, b) => {
      const distA = hasRealCoords(a) ? calculateHaversineDistance(lat, lng, a.lat, a.lng) : Infinity;
      const distB = hasRealCoords(b) ? calculateHaversineDistance(lat, lng, b.lat, b.lng) : Infinity;
      return distA - distB;
    });
  } else if (sort === 'popular') {
    if (supabaseAvailable) {
      try {
        const supabase = await createServerSupabaseClient();
        if (supabase) {
          const { data: favCounts } = await supabase
            .from('favorites')
            .select('event_id');
          if (favCounts && favCounts.length > 0) {
            const countMap = new Map<string, number>();
            favCounts.forEach((f: { event_id: string }) => {
              countMap.set(f.event_id, (countMap.get(f.event_id) || 0) + 1);
            });
            list = [...list].sort((a, b) => {
              const cA = countMap.get(a.id) || 0;
              const cB = countMap.get(b.id) || 0;
              if (cA !== cB) return cB - cA;
              return a.startDate.localeCompare(b.startDate);
            });
          }
        }
      } catch {
        // fallback to default popular sort
      }
    }

    if (!supabaseAvailable) {
      list = [...list].sort((a, b) => {
        // 1) 시작일이 오늘과 가까운 순
        const diffA = Math.abs(new Date(a.startDate).getTime() - new Date(today).getTime());
        const diffB = Math.abs(new Date(b.startDate).getTime() - new Date(today).getTime());
        if (diffA !== diffB) {
          return diffA - diffB;
        }
        // 2) 출처 우선순위
        const prioA = sourcePriority[a.source] || 0;
        const prioB = sourcePriority[b.source] || 0;
        return prioB - prioA;
      });
    }
  } else if (sort === 'rating') {
    if (supabaseAvailable) {
      try {
        const supabase = await createServerSupabaseClient();
        if (supabase) {
          const { data: revData } = await supabase
            .from('reviews')
            .select('event_id, rating');
          if (revData && revData.length > 0) {
            const sumMap = new Map<string, { sum: number; count: number }>();
            revData.forEach((r: { event_id: string; rating: number }) => {
              const curr = sumMap.get(r.event_id) || { sum: 0, count: 0 };
              sumMap.set(r.event_id, { sum: curr.sum + r.rating, count: curr.count + 1 });
            });
            list = [...list].sort((a, b) => {
              const statA = sumMap.get(a.id);
              const statB = sumMap.get(b.id);
              const avgA = statA ? statA.sum / statA.count : 0;
              const avgB = statB ? statB.sum / statB.count : 0;
              if (avgA !== avgB) return avgB - avgA;
              return a.startDate.localeCompare(b.startDate);
            });
          }
        }
      } catch {
        // fallback
      }
    }
  }

  // 8. 페이지네이션
  const total = list.length;
  const safePage = Math.max(1, page);
  const safeLimit = Math.max(1, Math.min(100, limit));
  const totalPages = Math.ceil(total / safeLimit) || 1;
  const offset = (safePage - 1) * safeLimit;
  const items = list.slice(offset, offset + safeLimit);

  return {
    items,
    total,
    page: safePage,
    limit: safeLimit,
    totalPages,
    ratingAvailable: supabaseAvailable,
  };
}

/**
 * 테스트 및 관리용: 메모리 캐시 초기화
 */
export function clearEventsCache(): void {
  cachedEvents = null;
  cacheTimestamp = 0;
}
