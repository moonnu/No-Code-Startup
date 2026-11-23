import { WeatherCondition, WeatherInfo } from '../types';
import {
  getUltraSrtNcstBaseDateTime,
  getVilageFcstBaseDateTime,
} from '../utils/date';
import { dfs_xy_conv, SEOUL_CITY_HALL } from '../utils/geo';

interface WeatherCacheEntry {
  weather: WeatherInfo;
  timestamp: number;
}

const WEATHER_CACHE_TTL = 30 * 60 * 1000; // 30분
const weatherCache = new Map<string, WeatherCacheEntry>();

function parseSkyText(skyCode: number, ptyCode: number): string {
  if (ptyCode === 1) return '비';
  if (ptyCode === 2) return '비/눈';
  if (ptyCode === 3) return '눈';
  if (ptyCode === 4) return '소나기';
  if (ptyCode === 5) return '빗방울';
  if (ptyCode === 6) return '빗방울/눈날림';
  if (ptyCode === 7) return '눈날림';

  if (skyCode === 1) return '맑음';
  if (skyCode === 3) return '구름많음';
  if (skyCode === 4) return '흐림';
  return '맑음';
}

function determineCondition(
  temp: number,
  pty: number
): WeatherCondition {
  // 1. 강수(비/눈) 우선
  if (pty !== 0) {
    return 'rain';
  }
  // 2. 추위 (5도 이하)
  if (temp <= 5) {
    return 'cold';
  }
  // 3. 더위 (30도 이상)
  if (temp >= 30) {
    return 'hot';
  }
  // 4. 맑음/보통
  return 'sunny';
}

/**
 * 기상청 초단기실황(getUltraSrtNcst) 조회
 */
async function fetchUltraSrtNcst(
  serviceKey: string,
  nx: number,
  ny: number,
  baseDate: string,
  baseTime: string
): Promise<Record<string, string> | null> {
  const url = `http://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/getUltraSrtNcst?serviceKey=${serviceKey}&numOfRows=20&pageNo=1&dataType=JSON&base_date=${baseDate}&base_time=${baseTime}&nx=${nx}&ny=${ny}`;

  try {
    const res = await fetch(url, { next: { revalidate: 0 } });
    if (!res.ok) return null;

    const data = await res.json();
    const resultCode = data.response?.header?.resultCode;
    if (resultCode !== '00') {
      return null;
    }

    const items = data.response?.body?.items?.item || [];
    const resultMap: Record<string, string> = {};
    for (const item of items) {
      if (item.category && item.obsrValue !== undefined) {
        resultMap[item.category] = String(item.obsrValue);
      }
    }
    return resultMap;
  } catch (err: any) {
    console.warn('[KMA Weather] Ncst fetch error:', err.message);
    return null;
  }
}

/**
 * 기상청 단기예보(getVilageFcst) 조회 (초단기실황 보강 또는 폴백용)
 */
async function fetchVilageFcst(
  serviceKey: string,
  nx: number,
  ny: number,
  baseDate: string,
  baseTime: string
): Promise<Record<string, string> | null> {
  const url = `http://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/getVilageFcst?serviceKey=${serviceKey}&numOfRows=50&pageNo=1&dataType=JSON&base_date=${baseDate}&base_time=${baseTime}&nx=${nx}&ny=${ny}`;

  try {
    const res = await fetch(url, { next: { revalidate: 0 } });
    if (!res.ok) return null;

    const data = await res.json();
    const resultCode = data.response?.header?.resultCode;
    if (resultCode !== '00') {
      return null;
    }

    const items = data.response?.body?.items?.item || [];
    // 가장 가까운 예보 시간대 값 취합
    const resultMap: Record<string, string> = {};
    for (const item of items) {
      if (!resultMap[item.category] && item.fcstValue !== undefined) {
        resultMap[item.category] = String(item.fcstValue);
      }
    }
    return resultMap;
  } catch (err: any) {
    console.warn('[KMA Weather] VilageFcst fetch error:', err.message);
    return null;
  }
}

/**
 * 위경도 기반 실시간 날씨 조회 (초단기실황 + 단기예보 보강, 30분 캐시 적용)
 */
export async function getWeather(
  lat = SEOUL_CITY_HALL.lat,
  lng = SEOUL_CITY_HALL.lng
): Promise<WeatherInfo> {
  // 1. LCC 격자 변환
  const grid = dfs_xy_conv('toXY', lat, lng) as { nx: number; ny: number };
  const nx = grid.nx || 60;
  const ny = grid.ny || 127;
  const cacheKey = `${nx}_${ny}`;

  // 2. 캐시 확인
  const now = Date.now();
  const cached = weatherCache.get(cacheKey);
  if (cached && now - cached.timestamp < WEATHER_CACHE_TTL) {
    return cached.weather;
  }

  const rawKey = process.env.DATA_GO_KR_KEY?.trim();
  const ncstTime = getUltraSrtNcstBaseDateTime();
  const vilageTime = getVilageFcstBaseDateTime();

  let temp = 18;
  let rainfall = 0;
  let humidity = 50;
  let pty = 0;
  let skyCode = 1;

  if (rawKey) {
    const candidateKeys = [rawKey, decodeURIComponent(rawKey)];

    for (const key of candidateKeys) {
      // 1) 초단기실황 먼저 시도
      const ncstData = await fetchUltraSrtNcst(
        key,
        nx,
        ny,
        ncstTime.base_date,
        ncstTime.base_time
      );

      if (ncstData) {
        if (ncstData.T1H !== undefined) temp = Number(ncstData.T1H);
        if (ncstData.RN1 !== undefined) rainfall = Number(ncstData.RN1);
        if (ncstData.REH !== undefined) humidity = Number(ncstData.REH);
        if (ncstData.PTY !== undefined) pty = parseInt(ncstData.PTY, 10);
        break;
      }

      // 2) 초단기실황 실패 시 단기예보 시도
      const fcstData = await fetchVilageFcst(
        key,
        nx,
        ny,
        vilageTime.base_date,
        vilageTime.base_time
      );

      if (fcstData) {
        if (fcstData.TMP !== undefined) temp = Number(fcstData.TMP);
        if (fcstData.PCP !== undefined) {
          const pcpNum = parseFloat(fcstData.PCP.replace(/[^0-9.]/g, ''));
          rainfall = isNaN(pcpNum) ? 0 : pcpNum;
        }
        if (fcstData.REH !== undefined) humidity = Number(fcstData.REH);
        if (fcstData.PTY !== undefined) pty = parseInt(fcstData.PTY, 10);
        if (fcstData.SKY !== undefined) skyCode = parseInt(fcstData.SKY, 10);
        break;
      }
    }
  }

  const condition = determineCondition(temp, pty);
  const skyText = parseSkyText(skyCode, pty);

  const weatherInfo: WeatherInfo = {
    condition,
    temp,
    rainfall,
    humidity,
    pty,
    skyText,
    isRainOrSnow: pty !== 0,
    isCold: temp <= 5,
    isHot: temp >= 30,
    nx,
    ny,
    baseDate: ncstTime.base_date,
    baseTime: ncstTime.base_time,
  };

  // 캐시 저장
  weatherCache.set(cacheKey, {
    weather: weatherInfo,
    timestamp: now,
  });

  return weatherInfo;
}

/**
 * 테스트 및 디버깅용: 캐시 초기화 함수
 */
export function clearWeatherCache(): void {
  weatherCache.clear();
}
