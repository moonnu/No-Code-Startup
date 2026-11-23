import { NearbyCategory, NearbyPlace } from '../types';
import { calculateHaversineDistance } from '../utils/geo';
import { stripHtml } from '../utils/sanitize';

interface KtoRawItem {
  contentid?: string;
  contenttypeid?: string;
  title?: string;
  addr1?: string;
  addr2?: string;
  mapx?: string | number; // 경도
  mapy?: string | number; // 위도
  firstimage?: string;
  firstimage2?: string;
  tel?: string;
  dist?: string | number; // 거리(미터)
  cat3?: string;
}

function mapKtoCategory(contentTypeId?: string, title = ''): NearbyCategory {
  if (contentTypeId === '39') {
    if (
      title.includes('카페') ||
      title.includes('커피') ||
      title.includes('디저트') ||
      title.includes('베이커리')
    ) {
      return 'cafe';
    }
    return 'restaurant';
  }
  if (contentTypeId === '14') return 'culture';
  if (contentTypeId === '12') return 'attraction';
  return 'other';
}

export function normalizeKtoItem(
  item: KtoRawItem,
  baseLat?: number,
  baseLng?: number
): NearbyPlace | null {
  const title = stripHtml(item.title);
  if (!title || !item.contentid) return null;

  const lng = Number(item.mapx);
  const lat = Number(item.mapy);
  if (!lat || !lng) return null;

  let distance: number | undefined;
  if (item.dist) {
    distance = Math.round((Number(item.dist) / 1000) * 100) / 100;
  } else if (baseLat && baseLng) {
    distance = calculateHaversineDistance(baseLat, baseLng, lat, lng);
  }

  let rawImage = item.firstimage || item.firstimage2 || undefined;
  if (rawImage) {
    // tong.visitkorea.or.kr 및 일반 http 주소를 https로 정규화
    if (rawImage.startsWith('http://')) {
      rawImage = `https://${rawImage.slice(7)}`;
    }
  }

  return {
    id: `kto_${item.contentid}`,
    title,
    category: mapKtoCategory(item.contenttypeid, title),
    address: stripHtml(item.addr1) || '서울시',
    lat,
    lng,
    imageUrl: rawImage,
    tel: stripHtml(item.tel) || undefined,
    distance,
  };
}

/**
 * 한국관광공사 KorService2를 통한 위치기반 주변 관광·식당 정보 조회
 * @param lat 위도
 * @param lng 경도
 * @param radius 반경 (미터 단위, 기본 2000m = 2km)
 */
export async function fetchNearbyPlaces(
  lat: number,
  lng: number,
  radius = 2000
): Promise<NearbyPlace[]> {
  const rawKey = process.env.DATA_GO_KR_KEY?.trim();
  if (!rawKey) {
    console.warn('[TourAPI] DATA_GO_KR_KEY is not set');
    return [];
  }

  // KorService2 필수 사용 (KorService1은 서비스 폐기/에러 12)
  const baseUrl = 'https://apis.data.go.kr/B551011/KorService2/locationBasedList2';
  const candidateKeys = [rawKey, decodeURIComponent(rawKey)];

  for (const key of candidateKeys) {
    const params = new URLSearchParams({
      serviceKey: key,
      numOfRows: '30',
      pageNo: '1',
      MobileOS: 'ETC',
      MobileApp: 'oneulmwohae',
      _type: 'json',
      mapX: String(lng),
      mapY: String(lat),
      radius: String(radius),
      arrange: 'E', // 거리순 정렬
    });

    const url = `${baseUrl}?${params.toString()}`;

    try {
      const res = await fetch(url, { next: { revalidate: 0 } });
      if (!res.ok) continue;

      const data = await res.json();
      const header = data.response?.header;
      if (header?.resultCode !== '0000') {
        continue;
      }

      const rawItems = data.response?.body?.items?.item || [];
      const items: KtoRawItem[] = Array.isArray(rawItems)
        ? rawItems
        : rawItems
        ? [rawItems]
        : [];

      const places: NearbyPlace[] = [];
      for (const item of items) {
        const place = normalizeKtoItem(item, lat, lng);
        if (place) {
          places.push(place);
        }
      }

      return places;
    } catch {
      continue;
    }
  }

  return [];
}
