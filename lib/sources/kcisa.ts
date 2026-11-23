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

const SEOUL_DISTRICTS = [
  '강남구', '강동구', '강북구', '강서구', '관악구', '광진구', '구로구', '금천구',
  '노원구', '도봉구', '동대문구', '동작구', '마포구', '서대문구', '서초구', '성동구',
  '성북구', '송파구', '양천구', '영등포구', '용산구', '은평구', '종로구', '중구', '중랑구'
];

/**
 * 서울 지역 행사 여부 판별 (area, sigungu, place, 위경도 종합 판별)
 */
export function isSeoulItem(item: KcisaRawItem): boolean {
  const area = String(item.area || '').trim();
  const sigungu = String(item.sigungu || '').trim();
  const place = String(item.place || '').trim();

  // 1. area에 서울/서울특별시 포함
  if (area.includes('서울')) return true;

  // 2. sigungu에 서울 25개 자치구명 포함
  if (SEOUL_DISTRICTS.some((d) => sigungu.includes(d))) return true;

  // 3. area가 비어있거나 '기타'/'전국'인 경우 place나 sigungu에서 서울 식별
  if (!area || area === '기타' || area === '전국') {
    if (SEOUL_DISTRICTS.some((d) => place.includes(d))) return true;
    if (place.includes('서울')) return true;
  }

  // 4. 유효한 위경도가 서울 범위 내인 경우
  const lat = Number(item.gpsY);
  const lng = Number(item.gpsX);
  if (lat && lng && isInSeoulArea(lat, lng)) return true;
  if (lat && lng && isInSeoulArea(lng, lat)) return true;

  return false;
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
  // 서울 지역 판별
  if (!isSeoulItem(item)) {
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

  // 자치구 보정 (sigungu가 비어있거나 부정확하면 place나 title에서 추출)
  let district = stripHtml(item.sigungu) || '';
  if (!district || district === '서울시' || !district.endsWith('구')) {
    const foundDist = SEOUL_DISTRICTS.find((d) => (item.place || '').includes(d) || title.includes(d));
    district = foundDist || (district ? district : '서울시');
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
    district,
    lat,
    lng,
    priceType,
    priceText: isFree ? '무료' : '요금 미확인',
    isFree,
    imageUrl: item.thumbnail || undefined,
  };
}

/**
 * 한눈에보는문화정보(KCISA) 행사 다중 페이지 수집
 * 서울 행사가 최소 30건 모일 때까지 최대 5페이지(rows=100)를 조회
 */
export async function fetchKcisaEvents(startPage = 1, rows = 100): Promise<Event[]> {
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

  const events: Event[] = [];
  let totalRaw = 0;
  let totalSeoul = 0;
  const maxPages = 5;
  const targetCount = 30;

  let workingKey: string | null = null;

  for (let p = startPage; p < startPage + maxPages; p++) {
    const keysToTry: string[] = workingKey ? [workingKey] : candidateKeys;
    let pageFetched = false;

    for (const serviceKey of keysToTry) {
      const params = new URLSearchParams({
        serviceKey,
        from,
        to,
        cPage: String(p),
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

        workingKey = serviceKey;
        pageFetched = true;

        if (items.length === 0) break;

        for (const item of items) {
          totalRaw++;
          if (!isSeoulItem(item)) continue;
          totalSeoul++;

          const normalized = normalizeKcisaItem(item);
          if (normalized) {
            events.push(normalized);
          }
        }

        break;
      } catch {
        continue;
      }
    }

    if (!pageFetched || events.length >= targetCount) {
      break;
    }
  }

  // 단계별 건수(원시 건수 → 서울 필터 후 → 종료 제외 후) 한 줄 로그 출력
  console.log(`[KCISA] 수집 결과: 원시 ${totalRaw}건 → 서울 필터 후 ${totalSeoul}건 → 종료 제외 후 ${events.length}건`);

  return events;
}

/**
 * 단일 KCISA 이벤트 조회
 */
export async function fetchKcisaById(originId: string): Promise<Event | null> {
  const events = await fetchKcisaEvents(1, 100);
  return events.find((e) => e.id === `kcisa_${originId}`) || null;
}
