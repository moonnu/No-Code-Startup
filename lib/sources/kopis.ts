import { XMLParser } from 'fast-xml-parser';
import { Event, EventCategory, PriceType } from '../types';
import { getKSTDateTime, isPastEvent, normalizeDateString } from '../utils/date';
import { SEOUL_CITY_HALL } from '../utils/geo';
import { stripHtml } from '../utils/sanitize';

interface KopisListItem {
  mt20id: string; // 공연 ID
  prfnm?: string; // 공연명
  prfpdfrom?: string; // 시작일
  prfpdto?: string; // 종료일
  fcltynm?: string; // 시설명
  poster?: string; // 포스터
  area?: string; // 지역
  genrenm?: string; // 장르
  prfstate?: string; // 공연 상태 ('공연중', '공연예정')
}

interface KopisDetailItem {
  mt20id: string;
  prfnm?: string;
  prfpdfrom?: string;
  prfpdto?: string;
  fcltynm?: string;
  pcseguidance?: string; // 가격 정보
  poster?: string;
  sty?: string; // 줄거리/설명
  prfage?: string; // 관람 연령
  genrenm?: string;
  prfstate?: string;
}

// KOPIS 상세 결과 메모리 캐시 (TTL: 6시간)
interface KopisCacheEntry {
  isFree: boolean;
  priceText: string;
  targetAge?: string;
  description?: string;
  timestamp: number;
}

const DETAIL_CACHE_TTL = 6 * 60 * 60 * 1000; // 6시간
const kopisDetailCache = new Map<string, KopisCacheEntry>();

function mapKopisCategory(genre?: string): EventCategory {
  if (!genre) return '공연';
  const g = genre.trim();
  if (g.includes('전시')) return '전시';
  if (g.includes('축제')) return '축제';
  return '공연';
}

/**
 * 5개 이하의 동시성으로 작업을 실행하는 경량 concurrency runner
 */
async function runWithConcurrencyLimit<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let currentIndex = 0;

  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (currentIndex < items.length) {
      const idx = currentIndex++;
      try {
        results[idx] = await fn(items[idx]);
      } catch (err) {
        console.warn(`[KOPIS] Worker error for item ${idx}:`, err);
      }
    }
  });

  await Promise.all(workers);
  return results;
}

/**
 * KOPIS 단일 공연 상세 정보 조회 (캐시 적용)
 */
export async function fetchKopisDetail(
  mt20id: string,
  key: string,
  parser: XMLParser
): Promise<KopisCacheEntry | null> {
  const now = Date.now();
  const cached = kopisDetailCache.get(mt20id);
  if (cached && now - cached.timestamp < DETAIL_CACHE_TTL) {
    return cached;
  }

  const detailUrl = `https://www.kopis.or.kr/openApi/restful/pblprfr/${mt20id}?service=${key}`;

  try {
    const res = await fetch(detailUrl, {
      headers: { 'User-Agent': 'oneulmwohae/1.0' },
      next: { revalidate: 0 },
    });
    if (!res.ok) return null;

    const text = await res.text();
    const parsed = parser.parse(text);
    const db: KopisDetailItem = parsed.dbs?.db;
    if (!db) return null;

    const pcseguidance = stripHtml(db.pcseguidance) || '';
    const isFree = pcseguidance.includes('무료') || pcseguidance === '0원';

    const entry: KopisCacheEntry = {
      isFree,
      priceText: pcseguidance || (isFree ? '무료' : '유료'),
      targetAge: stripHtml(db.prfage) || undefined,
      description: stripHtml(db.sty) || undefined,
      timestamp: now,
    };

    kopisDetailCache.set(mt20id, entry);
    return entry;
  } catch (err: any) {
    console.warn(`[KOPIS] Detail fetch failed for ${mt20id}:`, err.message);
    return null;
  }
}

/**
 * KOPIS 공연 목록 및 무료 공연 판별 수집
 */
export async function fetchKopisEvents(maxListRows = 30): Promise<Event[]> {
  const key = process.env.KOPIS_API_KEY?.trim();
  if (!key) {
    console.warn('[KOPIS] KOPIS_API_KEY is not set');
    return [];
  }

  const kst = getKSTDateTime();
  const stdate = kst.dateCompact;
  const futureDate = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000);
  const eddate = getKSTDateTime(futureDate).dateCompact;

  const parser = new XMLParser({
    ignoreAttributes: false,
    parseTagValue: true,
  });

  // 서울(11) 지역 진행/예정 공연 목록 조회 (HTTPS 필수)
  const listUrl = `https://www.kopis.or.kr/openApi/restful/pblprfr?service=${key}&stdate=${stdate}&eddate=${eddate}&cpage=1&rows=${maxListRows}&signgucode=11`;

  try {
    const res = await fetch(listUrl, {
      headers: { 'User-Agent': 'oneulmwohae/1.0' },
      next: { revalidate: 0 },
    });
    if (!res.ok) {
      throw new Error(`HTTP error ${res.status}: ${res.statusText}`);
    }

    const text = await res.text();
    const parsed = parser.parse(text);
    const dbs = parsed.dbs?.db || [];
    const items: KopisListItem[] = Array.isArray(dbs) ? dbs : dbs ? [dbs] : [];

    // 현재 진행/예정 공연으로 제한 (종료 공연 제외)
    const validItems = items.filter((item) => {
      const state = (item.prfstate || '').trim();
      const isOngoingOrUpcoming =
        state === '공연중' || state === '공연예정' || !state;
      const endDate = normalizeDateString(item.prfpdto);
      return isOngoingOrUpcoming && !isPastEvent(endDate);
    });

    // 동시 요청 수를 5개 이하로 제한하여 상세 정보(무료 여부) 확인
    const detailResults = await runWithConcurrencyLimit(
      validItems,
      5,
      async (item) => {
        const detail = await fetchKopisDetail(item.mt20id, key, parser);
        return { item, detail };
      }
    );

    const events: Event[] = [];

    for (const { item, detail } of detailResults) {
      if (!item) continue;

      const title = stripHtml(item.prfnm);
      if (!title || !item.mt20id) continue;

      const startDate = normalizeDateString(item.prfpdfrom);
      const endDate = normalizeDateString(item.prfpdto);

      const isFree = detail?.isFree ?? false;
      const priceType: PriceType = isFree ? 'free' : detail ? 'paid' : 'unknown';

      events.push({
        id: `kopis_${item.mt20id}`,
        source: 'kopis',
        title,
        category: mapKopisCategory(item.genrenm),
        startDate: startDate || endDate,
        endDate,
        venue: stripHtml(item.fcltynm) || '서울 공연장',
        district: '서울시', // KOPIS는 서울 전체 11로 필터링됨
        lat: SEOUL_CITY_HALL.lat,
        lng: SEOUL_CITY_HALL.lng,
        targetAge: detail?.targetAge,
        priceType,
        priceText: detail?.priceText || (isFree ? '무료' : '유료'),
        isFree,
        originalUrl: `https://www.kopis.or.kr/por/cs/pblprfr/pblprfrView.do?menuId=MNU_00019&mt20Id=${item.mt20id}`,
        imageUrl: item.poster || undefined,
        description: detail?.description,
      });
    }

    return events;
  } catch (err: any) {
    console.error('[KOPIS] Fetch failed:', err.message);
    return [];
  }
}

/**
 * 단일 KOPIS 공연 조회 (mt20id 기반)
 */
export async function fetchKopisById(originId: string): Promise<Event | null> {
  const key = process.env.KOPIS_API_KEY?.trim();
  if (!key) return null;

  const parser = new XMLParser({
    ignoreAttributes: false,
    parseTagValue: true,
  });

  const detailUrl = `https://www.kopis.or.kr/openApi/restful/pblprfr/${originId}?service=${key}`;

  try {
    const res = await fetch(detailUrl, {
      headers: { 'User-Agent': 'oneulmwohae/1.0' },
      next: { revalidate: 0 },
    });
    if (!res.ok) return null;

    const text = await res.text();
    const parsed = parser.parse(text);
    const db: KopisDetailItem = parsed.dbs?.db;
    if (!db) return null;

    const pcseguidance = stripHtml(db.pcseguidance) || '';
    const isFree = pcseguidance.includes('무료') || pcseguidance === '0원';
    const startDate = normalizeDateString(db.prfpdfrom);
    const endDate = normalizeDateString(db.prfpdto);

    return {
      id: `kopis_${originId}`,
      source: 'kopis',
      title: stripHtml(db.prfnm) || originId,
      category: mapKopisCategory(db.genrenm),
      startDate: startDate || endDate,
      endDate,
      venue: stripHtml(db.fcltynm) || '서울 공연장',
      district: '서울시',
      lat: SEOUL_CITY_HALL.lat,
      lng: SEOUL_CITY_HALL.lng,
      targetAge: stripHtml(db.prfage) || undefined,
      priceType: isFree ? 'free' : 'paid',
      priceText: pcseguidance || (isFree ? '무료' : '유료'),
      isFree,
      originalUrl: `https://www.kopis.or.kr/por/cs/pblprfr/pblprfrView.do?menuId=MNU_00019&mt20Id=${originId}`,
      imageUrl: db.poster || undefined,
      description: stripHtml(db.sty) || undefined,
    };
  } catch (err: any) {
    console.error(`[KOPIS] fetchById failed for ${originId}:`, err.message);
    return null;
  }
}
