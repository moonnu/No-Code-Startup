/**
 * 서울시 실시간 도시데이터 — 장소 혼잡도 (서버 전용)
 *
 * - 서비스: citydata_ppltn (실시간 인구), 1회 1개 장소, 장소코드(AREA_CD) 또는 장소명으로 호출
 *   http://openapi.seoul.go.kr:8088/{KEY}/json/citydata_ppltn/1/5/{AREA_CD}
 * - 응답 샘플: docs/samples/seoul_citydata_ppltn.json
 * - 혼잡도 4단계: 여유 · 보통 · 약간 붐빔 · 붐빔 (5분마다 갱신)
 * - 행사 좌표에서 가장 가까운 "주요 장소"(lib/data/citydataPlaces.json)가 MAX_DISTANCE_KM 안에 있을 때만 보여준다.
 */
import places from '../data/citydataPlaces.json';
import { calculateHaversineDistance } from '../utils/geo';

export type CongestionLevel = '여유' | '보통' | '약간 붐빔' | '붐빔';

export interface CongestionForecast {
  time: string; // "2026-11-30 19:00"
  level: CongestionLevel;
}

export interface CongestionInfo {
  placeCode: string;
  placeName: string;
  distanceKm: number;
  level: CongestionLevel;
  message: string;
  populationMin: number;
  populationMax: number;
  updatedAt: string; // PPLTN_TIME
  forecast: CongestionForecast[];
}

interface PlaceRow {
  code: string;
  name: string;
  lat: number;
  lng: number;
}

interface RawPpltn {
  AREA_NM?: string;
  AREA_CD?: string;
  AREA_CONGEST_LVL?: string;
  AREA_CONGEST_MSG?: string;
  AREA_PPLTN_MIN?: string | number;
  AREA_PPLTN_MAX?: string | number;
  PPLTN_TIME?: string;
  FCST_YN?: string;
  FCST_PPLTN?: { FCST_TIME?: string; FCST_CONGEST_LVL?: string }[];
}

const MAX_DISTANCE_KM = 1.2;
const CACHE_TTL = 5 * 60 * 1000; // 데이터가 5분마다 갱신된다
const LEVELS: CongestionLevel[] = ['여유', '보통', '약간 붐빔', '붐빔'];
const cache = new Map<string, { at: number; data: Omit<CongestionInfo, 'distanceKm'> | null }>();

/** 행사 좌표에서 가장 가까운 주요 장소 (반경 밖이면 null) */
export function findNearestPlace(lat: number, lng: number): (PlaceRow & { distanceKm: number }) | null {
  let best: (PlaceRow & { distanceKm: number }) | null = null;
  for (const p of places as PlaceRow[]) {
    const d = calculateHaversineDistance(lat, lng, p.lat, p.lng);
    if (!best || d < best.distanceKm) best = { ...p, distanceKm: d };
  }
  return best && best.distanceKm <= MAX_DISTANCE_KM ? best : null;
}

const toLevel = (v?: string): CongestionLevel | null =>
  LEVELS.includes(v as CongestionLevel) ? (v as CongestionLevel) : null;

async function fetchPlaceCongestion(code: string): Promise<Omit<CongestionInfo, 'distanceKm'> | null> {
  const hit = cache.get(code);
  if (hit && Date.now() - hit.at < CACHE_TTL) return hit.data;

  const key = process.env.SEOUL_OPEN_API_KEY_CITYDATA;
  if (!key) return null;

  let data: Omit<CongestionInfo, 'distanceKm'> | null = null;
  try {
    const res = await fetch(`http://openapi.seoul.go.kr:8088/${key}/json/citydata_ppltn/1/5/${encodeURIComponent(code)}`, {
      signal: AbortSignal.timeout(8000),
      cache: 'no-store',
    });
    const json = await res.json();
    const raw: RawPpltn | undefined = json?.['SeoulRtd.citydata_ppltn']?.[0];
    const level = toLevel(raw?.AREA_CONGEST_LVL);
    if (raw && level) {
      data = {
        placeCode: raw.AREA_CD || code,
        placeName: raw.AREA_NM || '',
        level,
        message: raw.AREA_CONGEST_MSG || '',
        populationMin: Number(raw.AREA_PPLTN_MIN) || 0,
        populationMax: Number(raw.AREA_PPLTN_MAX) || 0,
        updatedAt: raw.PPLTN_TIME || '',
        forecast:
          raw.FCST_YN === 'Y'
            ? (raw.FCST_PPLTN || [])
                .map((f) => ({ time: f.FCST_TIME || '', level: toLevel(f.FCST_CONGEST_LVL) }))
                .filter((f): f is CongestionForecast => Boolean(f.time && f.level))
            : [],
      };
    }
  } catch (err) {
    // 한도 초과·장애: 직전 캐시가 있으면 그걸 계속 쓴다
    console.warn('[citydata] 혼잡도 조회 실패:', err instanceof Error ? err.message : err);
    if (hit) return hit.data;
  }
  cache.set(code, { at: Date.now(), data });
  return data;
}

/** 행사 위치 근처 주요 장소의 실시간 혼잡도. 근처에 주요 장소가 없거나 실패하면 null */
export async function getCongestionNear(lat: number, lng: number): Promise<CongestionInfo | null> {
  const place = findNearestPlace(lat, lng);
  if (!place) return null;
  const data = await fetchPlaceCongestion(place.code);
  if (!data) return null;
  return { ...data, placeName: data.placeName || place.name, distanceKm: Math.round(place.distanceKm * 10) / 10 };
}
