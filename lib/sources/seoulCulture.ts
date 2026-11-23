import { Event, EventCategory, PriceType } from '../types';
import { isPastEvent, normalizeDateString } from '../utils/date';
import { isInSeoulArea, SEOUL_CITY_HALL } from '../utils/geo';
import { stripHtml } from '../utils/sanitize';

interface SeoulCultureRawItem {
  CODENAME?: string;
  GUNAME?: string;
  TITLE?: string;
  DATE?: string;
  PLACE?: string;
  ORG_NAME?: string;
  USE_TRGT?: string;
  USE_FEE?: string;
  INQUIRY?: string;
  ORG_LINK?: string;
  MAIN_IMG?: string;
  RGSTDATE?: string;
  STRTDATE?: string;
  END_DATE?: string;
  LOT?: string | number; // 경도
  LAT?: string | number; // 위도
  IS_FREE?: string; // '무료' | '유료'
  HMPG_ADDR?: string;
}

function mapSeoulCategory(codename?: string): EventCategory {
  if (!codename) return '기타';
  const name = codename.trim();
  if (name.includes('전시') || name.includes('미술')) return '전시';
  if (
    name.includes('연극') ||
    name.includes('뮤지컬') ||
    name.includes('무용') ||
    name.includes('클래식') ||
    name.includes('국악') ||
    name.includes('콘서트')
  ) {
    return '공연';
  }
  if (name.includes('축제')) return '축제';
  if (name.includes('교육')) return '교육';
  if (name.includes('체험')) return '체험';
  return '기타';
}

function extractOriginId(item: SeoulCultureRawItem): string {
  const match = item.HMPG_ADDR?.match(/cultcode=(\d+)/);
  if (match && match[1]) {
    return match[1];
  }
  const dateKey = item.RGSTDATE ? item.RGSTDATE.replace(/-/g, '') : '';
  const titleKey = (item.TITLE || 'unknown').replace(/[^a-zA-Z0-9가-힣]/g, '').slice(0, 30);
  return `${dateKey}_${titleKey}`;
}

export function normalizeSeoulCultureItem(item: SeoulCultureRawItem): Event | null {
  const title = stripHtml(item.TITLE);
  if (!title) return null;

  // 종료된 행사 제외
  const endDate = normalizeDateString(item.END_DATE);
  if (isPastEvent(endDate)) {
    return null;
  }
  const startDate = normalizeDateString(item.STRTDATE) || endDate;

  // 주의: 서울시 문화행사 API는 LOT=경도, LAT=위도 (이름과 반대)
  let lng = Number(item.LOT);
  let lat = Number(item.LAT);

  // 혹시 뒤바뀐 경우 또는 서울 영역을 벗어난 경우 보정
  if (!isInSeoulArea(lat, lng)) {
    if (isInSeoulArea(lng, lat)) {
      // 거꾸로 들어간 경우 스왑
      const temp = lat;
      lat = lng;
      lng = temp;
    } else {
      // 좌표가 유효하지 않은 경우 서울시청 좌표로 폴백
      lat = SEOUL_CITY_HALL.lat;
      lng = SEOUL_CITY_HALL.lng;
    }
  }

  const isFree = (item.IS_FREE || '').trim() === '무료';
  // 제목에 '할인'이 포함된 경우: 무료 행사로 분류하기 어려우므로 unknown 처리
  const hasDiscount = title.includes('할인');
  const priceType: PriceType = hasDiscount ? 'unknown' : isFree ? 'free' : 'paid';
  const effectiveIsFree = !hasDiscount && isFree;

  const originId = extractOriginId(item);
  const id = `seoul_${originId}`;

  return {
    id,
    source: 'seoul',
    title,
    category: mapSeoulCategory(item.CODENAME),
    startDate,
    endDate,
    venue: stripHtml(item.PLACE) || '장소 미정',
    district: stripHtml(item.GUNAME) || '서울시',
    lat,
    lng,
    targetAge: stripHtml(item.USE_TRGT) || undefined,
    priceType,
    priceText: stripHtml(item.USE_FEE) || (effectiveIsFree ? '무료' : '유료'),
    isFree: effectiveIsFree,
    originalUrl: item.ORG_LINK || item.HMPG_ADDR || undefined,
    imageUrl: item.MAIN_IMG || undefined,
    description: stripHtml(item.DATE) || undefined,
  };
}

export async function fetchSeoulCultureEvents(start = 1, end = 500): Promise<Event[]> {
  const key = process.env.SEOUL_OPEN_API_KEY_CULTURE?.trim();
  if (!key) {
    console.warn('[Seoul Culture] SEOUL_OPEN_API_KEY_CULTURE is not set');
    return [];
  }

  const url = `http://openapi.seoul.go.kr:8088/${key}/json/culturalEventInfo/${start}/${end}/`;

  try {
    const res = await fetch(url, { next: { revalidate: 0 } });
    if (!res.ok) {
      throw new Error(`HTTP error ${res.status}: ${res.statusText}`);
    }
    const data = await res.json();
    if (data.RESULT && data.RESULT.CODE !== 'INFO-000') {
      console.warn('[Seoul Culture] API code not INFO-000:', data.RESULT);
      return [];
    }

    const rows: SeoulCultureRawItem[] = data.culturalEventInfo?.row || [];
    const events: Event[] = [];

    for (const row of rows) {
      const normalized = normalizeSeoulCultureItem(row);
      if (normalized) {
        events.push(normalized);
      }
    }

    return events;
  } catch (err: any) {
    console.error('[Seoul Culture] Fetch failed:', err.message);
    return [];
  }
}

/**
 * 단일 이벤트 조회 (원본 ID 기반)
 */
export async function fetchSeoulCultureById(originId: string): Promise<Event | null> {
  const events = await fetchSeoulCultureEvents(1, 500);
  return events.find((e) => e.id === `seoul_${originId}`) || null;
}
