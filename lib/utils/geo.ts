/**
 * 좌표 변환 및 지리 계산 유틸리티
 */

export interface LatLng {
  lat: number;
  lng: number;
}

export interface GridCoord {
  nx: number;
  ny: number;
}

/**
 * 기상청 격자 좌표 변환 (Lambert Conformal Conic 투영, DFS 좌표변환)
 * 서울시청 기준 (lat: 37.5665, lng: 126.9780) -> nx: 60, ny: 127
 */
export function dfs_xy_conv(code: 'toXY' | 'toLL', v1: number, v2: number): GridCoord | LatLng {
  const RE = 6371.00877; // 지구 반경(km)
  const GRID = 5.0; // 격자 간격(km)
  const SLAT1 = 30.0; // 투영 위도1(degree)
  const SLAT2 = 60.0; // 투영 위도2(degree)
  const OLON = 126.0; // 기준점 경도(degree)
  const OLAT = 38.0; // 기준점 위도(degree)
  const XO = 43; // 기준점 X좌표(GRID)
  const YO = 136; // 기준점 Y좌표(GRID)

  const DEGRAD = Math.PI / 180.0;
  const RADDEG = 180.0 / Math.PI;

  const re = RE / GRID;
  const slat1 = SLAT1 * DEGRAD;
  const slat2 = SLAT2 * DEGRAD;
  const olon = OLON * DEGRAD;
  const olat = OLAT * DEGRAD;

  let sn = Math.tan(Math.PI * 0.25 + slat2 * 0.5) / Math.tan(Math.PI * 0.25 + slat1 * 0.5);
  sn = Math.log(Math.cos(slat1) / Math.cos(slat2)) / Math.log(sn);
  let sf = Math.tan(Math.PI * 0.25 + slat1 * 0.5);
  sf = (Math.pow(sf, sn) * Math.cos(slat1)) / sn;
  let ro = Math.tan(Math.PI * 0.25 + olat * 0.5);
  ro = (re * sf) / Math.pow(ro, sn);

  if (code === 'toXY') {
    const ra = Math.tan(Math.PI * 0.25 + v1 * DEGRAD * 0.5);
    const r = (re * sf) / Math.pow(ra, sn);
    let theta = v2 * DEGRAD - olon;
    if (theta > Math.PI) theta -= 2.0 * Math.PI;
    if (theta < -Math.PI) theta += 2.0 * Math.PI;
    theta *= sn;
    const nx = Math.floor(r * Math.sin(theta) + XO + 0.5);
    const ny = Math.floor(ro - r * Math.cos(theta) + YO + 0.5);
    return { nx, ny };
  } else {
    const xn = v1 - XO;
    const yn = ro - v2 + YO;
    let r = Math.sqrt(xn * xn + yn * yn);
    if (sn < 0.0) r = -r;
    let a = Math.pow((re * sf) / r, 1.0 / sn);
    let lat = 2.0 * Math.atan(a) - Math.PI * 0.5;

    let theta = 0.0;
    if (Math.abs(xn) <= 0.0) {
      theta = 0.0;
    } else {
      if (Math.abs(yn) <= 0.0) {
        theta = Math.PI * 0.5;
        if (xn < 0.0) theta = -theta;
      } else {
        theta = Math.atan2(xn, yn);
      }
    }
    let lng = theta / sn + olon;
    lat = lat * RADDEG;
    lng = lng * RADDEG;
    return { lat, lng };
  }
}

/**
 * 하버사인 공식(Haversine formula)을 이용한 두 위경도 좌표 간 직선 거리(km) 계산
 */
export function calculateHaversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  if (lat1 === lat2 && lon1 === lon2) return 0;

  const R = 6371; // 지구 반지름 (km)
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100; // 소수점 둘째자리 (km)
}

/**
 * 서울 지역 위경도 유효 범위 판별 (위도 약 37.4~37.7, 경도 약 126.7~127.2)
 */
export function isInSeoulArea(lat: number, lng: number): boolean {
  return lat >= 37.35 && lat <= 37.75 && lng >= 126.65 && lng <= 127.25;
}

// 기본 서울 시청 중심 좌표
export const SEOUL_CITY_HALL: LatLng = {
  lat: 37.5665,
  lng: 126.978,
};

/**
 * 실제 행사 좌표인지 판별.
 * 원본 데이터에 좌표가 없으면 수집 단계에서 서울시청 좌표로 채우므로(lib/sources/*),
 * 정확히 시청 좌표이거나 0인 경우는 "위치 미확인"으로 본다.
 */
export function hasRealCoords(e: { lat?: number; lng?: number }): boolean {
  if (!e.lat || !e.lng) return false;
  return !(e.lat === SEOUL_CITY_HALL.lat && e.lng === SEOUL_CITY_HALL.lng);
}

/** 거리 표시: 1km 미만은 m 단위 ("350m"), 이상은 소수점 한 자리 ("2.4km") */
export function formatDistance(km: number): string {
  if (km < 1) return `${Math.max(10, Math.round((km * 1000) / 10) * 10)}m`;
  return `${km.toFixed(1)}km`;
}
