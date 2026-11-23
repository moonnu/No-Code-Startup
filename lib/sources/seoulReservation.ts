import { Event, EventCategory, PriceType } from '../types';
import { isPastEvent, normalizeDateString } from '../utils/date';
import { isInSeoulArea, SEOUL_CITY_HALL } from '../utils/geo';
import { stripHtml } from '../utils/sanitize';

interface SeoulReservationRawItem {
  GUBUN?: string;
  SVCID?: string; // 서비스 ID
  MAXCLASSNM?: string;
  MINCLASSNM?: string;
  SVCSTATNM?: string;
  SVCNM?: string;
  PAYATNM?: string; // '무료' | '유료'
  PLACENM?: string;
  USETGTINFO?: string;
  SVCURL?: string;
  X?: string | number; // 경도
  Y?: string | number; // 위도
  SVCOPNBGNDT?: string;
  SVCOPNENDDT?: string;
  RCPTBGNDT?: string;
  RCPTENDDT?: string;
  AREANM?: string;
  IMGURL?: string;
  DTLCONT?: string;
  TELNO?: string;
}

function mapReservationCategory(minClass?: string, maxClass?: string): EventCategory {
  const combined = `${maxClass || ''} ${minClass || ''}`;
  if (combined.includes('전시') || combined.includes('관람')) return '전시';
  if (combined.includes('공연') || combined.includes('콘서트')) return '공연';
  if (combined.includes('축제')) return '축제';
  if (combined.includes('교육')) return '교육';
  if (combined.includes('체험')) return '체험';
  return '기타';
}

export function normalizeSeoulReservationItem(item: SeoulReservationRawItem): Event | null {
  const title = stripHtml(item.SVCNM);
  if (!title || !item.SVCID) return null;

  // 종료된 행사 제외: SVCOPNENDDT 우선, 없으면 RCPTENDDT
  const endDateRaw = item.SVCOPNENDDT || item.RCPTENDDT;
  const endDate = normalizeDateString(endDateRaw);
  if (isPastEvent(endDate)) {
    return null;
  }
  const startDate =
    normalizeDateString(item.SVCOPNBGNDT || item.RCPTBGNDT) || endDate;

  // X = 경도(lng), Y = 위도(lat)
  let lng = Number(item.X);
  let lat = Number(item.Y);

  if (!isInSeoulArea(lat, lng)) {
    if (isInSeoulArea(lng, lat)) {
      const temp = lat;
      lat = lng;
      lng = temp;
    } else {
      lat = SEOUL_CITY_HALL.lat;
      lng = SEOUL_CITY_HALL.lng;
    }
  }

  const isFree = (item.PAYATNM || '').trim() === '무료';
  // 제목에 '할인'이 포함된 경우: 무료 문화행사로 분류하기 어려우므로 unknown 처리
  const hasDiscount = title.includes('할인');
  const priceType: PriceType = hasDiscount ? 'unknown' : isFree ? 'free' : 'paid';
  const effectiveIsFree = !hasDiscount && isFree;

  // DTLCONT: HTML 정제 후 공통 안내문 블록 제거, 200자로 제한
  const rawDesc = stripHtml(item.DTLCONT);
  const boilerplateMarker = '공공시설 예약서비스 이용시 필수 준수사항';
  let cleanDesc = '';
  if (rawDesc) {
    const markerIdx = rawDesc.indexOf(boilerplateMarker);
    // 공통 안내문 이후 실제 내용 추출 (마커가 있으면 그 뒤의 번호부터 시작하는 항목들을 제거)
    // 보통 "1. 공공시설 예약서비스..." 이후가 모두 공통문이므로, 그 앞 내용만 사용
    // 단, 마커가 맨 앞에 있으면(≤10자 위치) 공통 안내문이 전체이므로 빈 문자열 처리
    if (markerIdx === -1) {
      cleanDesc = rawDesc;
    } else if (markerIdx <= 10) {
      // 공통 안내문으로만 이루어진 경우
      cleanDesc = '';
    } else {
      // 마커 앞 내용만 사용
      cleanDesc = rawDesc.slice(0, markerIdx).trim();
    }
    // 200자로 제한
    if (cleanDesc.length > 200) {
      cleanDesc = cleanDesc.slice(0, 200) + '...';
    }
  }

  return {
    id: `seoul_reservation_${item.SVCID}`,
    source: 'seoul_reservation',
    title,
    category: mapReservationCategory(item.MINCLASSNM, item.MAXCLASSNM),
    startDate,
    endDate,
    venue: stripHtml(item.PLACENM) || '장소 미정',
    district: stripHtml(item.AREANM) || '서울시',
    lat,
    lng,
    targetAge: stripHtml(item.USETGTINFO) || undefined,
    priceType,
    priceText: effectiveIsFree ? '무료 (예약 필요)' : (item.PAYATNM || '유료'),
    isFree: effectiveIsFree,
    originalUrl: item.SVCURL || undefined,
    reservationUrl: item.SVCURL || undefined,
    imageUrl: item.IMGURL || undefined,
    description: cleanDesc || undefined,
  };
}

export async function fetchSeoulReservationEvents(start = 1, end = 500): Promise<Event[]> {
  const key = process.env.SEOUL_OPEN_API_KEY_RESERVATION?.trim();
  if (!key) {
    console.warn('[Seoul Reservation] SEOUL_OPEN_API_KEY_RESERVATION is not set');
    return [];
  }

  const url = `http://openapi.seoul.go.kr:8088/${key}/json/ListPublicReservationCulture/${start}/${end}/`;

  try {
    const res = await fetch(url, { next: { revalidate: 0 } });
    if (!res.ok) {
      throw new Error(`HTTP error ${res.status}: ${res.statusText}`);
    }
    const data = await res.json();
    if (data.RESULT && data.RESULT.CODE !== 'INFO-000') {
      console.warn('[Seoul Reservation] API code not INFO-000:', data.RESULT);
      return [];
    }

    const rows: SeoulReservationRawItem[] =
      data.ListPublicReservationCulture?.row || [];
    const events: Event[] = [];

    for (const row of rows) {
      const normalized = normalizeSeoulReservationItem(row);
      if (normalized) {
        events.push(normalized);
      }
    }

    return events;
  } catch (err: any) {
    console.error('[Seoul Reservation] Fetch failed:', err.message);
    return [];
  }
}

/**
 * 단일 예약 이벤트 조회 (SVCID 기반)
 */
export async function fetchSeoulReservationById(originId: string): Promise<Event | null> {
  const events = await fetchSeoulReservationEvents(1, 500);
  return events.find((e) => e.id === `seoul_reservation_${originId}`) || null;
}
