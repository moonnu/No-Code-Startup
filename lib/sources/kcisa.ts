import { XMLParser } from 'fast-xml-parser';
import { Event, EventCategory, PriceType } from '../types';
import { getKSTDateTime, isPastEvent, normalizeDateString } from '../utils/date';
import { isInSeoulArea, SEOUL_CITY_HALL } from '../utils/geo';
import { stripHtml } from '../utils/sanitize';

interface KcisaRawItem {
  seq?: string | number;
  title?: string;
  startDate?: string | number;
  endDate?: string | number;
  place?: string;
  realmName?: string;
  area?: string;
  sigungu?: string;
  thumbnail?: string;
  gpsX?: string | number; // 경도
  gpsY?: string | number; // 위도
}

function mapKcisaCategory(realmName?: string): EventCategory {
  if (!realmName) return '기타';
  const name = realmName.trim();
  if (name.includes('전시') || name.includes('미술')) return '전시';
  if (name.includes('공연') || name.includes('음악') || name.includes('연극') || name.includes('국악')) {
    return '공연';
  }
  if (name.includes('축제')) return '축제';
  if (name.includes('교육')) return '교육';
  if (name.includes('체험')) return '체험';
  return '기타';
}

export function normalizeKcisaItem(item: KcisaRawItem): Event | null {
  // 서울 지역 데이터만 채택 (전국 데이터가 섞여서 들어옴)
  const area = (item.area || '').trim();
  if (area && !area.includes('서울')) {
    return null;
  }

  const title = stripHtml(item.title);
  if (!title || !item.seq) return null;

  const endDate = normalizeDateString(item.endDate);
  if (isPastEvent(endDate)) {
    return null;
  }
  const startDate = normalizeDateString(item.startDate) || endDate;

  // 좌표 보정: gpsX = 경도, gpsY = 위도
  let lng = Number(item.gpsX);
  let lat = Number(item.gpsY);

  if (!lat || !lng || !isInSeoulArea(lat, lng)) {
    if (lat && lng && isInSeoulArea(lng, lat)) {
      const temp = lat;
      lat = lng;
      lng = temp;
    } else {
      lat = SEOUL_CITY_HALL.lat;
      lng = SEOUL_CITY_HALL.lng;
    }
  }

  // 가격 정보 판별: 제목 등에 '무료'가 포함되어 있으면 무료로 표시
  // 단, '할인'이 포함된 경우는 무료 행사로 분류하기 어려우므로 unknown 처리
  const hasDiscount = title.includes('할인');
  const isFreeSignal = title.includes('무료') || (stripHtml(item.place) || '').includes('무료');
  const isFree = !hasDiscount && isFreeSignal;
  const priceType: PriceType = hasDiscount ? 'unknown' : isFree ? 'free' : 'unknown';

  return {
    id: `kcisa_${item.seq}`,
    source: 'kcisa',
    title,
    category: mapKcisaCategory(item.realmName),
    startDate,
    endDate,
    venue: stripHtml(item.place) || '장소 미정',
    district: stripHtml(item.sigungu) || '서울시',
    lat,
    lng,
    priceType,
    priceText: isFree ? '무료' : '요금 미확인',
    isFree,
    imageUrl: item.thumbnail || undefined,
  };
}

export async function fetchKcisaEvents(page = 1, rows = 100): Promise<Event[]> {
  const key = process.env.DATA_GO_KR_KEY?.trim();
  if (!key) {
    console.warn('[KCISA] DATA_GO_KR_KEY is not set');
    return [];
  }

  const kst = getKSTDateTime();
  const from = kst.dateCompact;
  // 향후 60일간의 데이터
  const futureDate = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000);
  const futureKst = getKSTDateTime(futureDate);
  const to = futureKst.dateCompact;

  const candidateKeys = [key, decodeURIComponent(key)];
  const parser = new XMLParser({
    ignoreAttributes: false,
    parseTagValue: true,
  });

  for (const serviceKey of candidateKeys) {
    const params = new URLSearchParams({
      serviceKey,
      from,
      to,
      cPage: String(page),
      rows: String(rows),
    });

    const url = `http://apis.data.go.kr/B553457/cultureinfo/period2?${params.toString()}`;

    try {
      const res = await fetch(url, { next: { revalidate: 0 } });
      if (!res.ok) continue;

      const text = await res.text();
      let parsed: any;
      if (text.trim().startsWith('{')) {
        parsed = JSON.parse(text);
      } else {
        parsed = parser.parse(text);
      }

      const rawItems = parsed.response?.body?.items?.item || [];
      const items: KcisaRawItem[] = Array.isArray(rawItems)
        ? rawItems
        : rawItems
        ? [rawItems]
        : [];

      if (items.length === 0) continue;

      const events: Event[] = [];
      for (const item of items) {
        const normalized = normalizeKcisaItem(item);
        if (normalized) {
          events.push(normalized);
        }
      }
      return events;
    } catch {
      // 다음 키 시도
      continue;
    }
  }

  return [];
}

/**
 * 단일 KCISA 이벤트 조회
 */
export async function fetchKcisaById(originId: string): Promise<Event | null> {
  const events = await fetchKcisaEvents(1, 200);
  return events.find((e) => e.id === `kcisa_${originId}`) || null;
}
