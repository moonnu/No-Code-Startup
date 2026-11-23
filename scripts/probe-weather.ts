import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
import { saveSample, maskSensitive } from './utils';

// 기상청 격자 좌표 변환 (Lambert Conformal Conic 투영, DFS 좌표변환)
interface LatLng {
  lat: number;
  lng: number;
}

interface GridCoord {
  nx: number;
  ny: number;
}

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

// 1. 초단기실황 기준 발표 시각 계산 (매시 40분 기준)
function getNcstBaseDateTime(now: Date = new Date()) {
  const d = new Date(now.getTime());
  // 45분 전 데이터를 사용하면 항상 안전하게 발표된 실황 데이터를 조회할 수 있음
  d.setMinutes(d.getMinutes() - 45);

  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');

  return {
    base_date: `${year}${month}${day}`,
    base_time: `${hours}00`,
  };
}

// 2. 단기예보 기준 발표 시각 계산 (0200, 0500, 0800, 1100, 1400, 1700, 2000, 2300, 발표시점+10분 후 제공)
function getVilageFcstBaseDateTime(now: Date = new Date()) {
  const d = new Date(now.getTime());
  // API 발표 지연 고려: 10분 차감
  d.setMinutes(d.getMinutes() - 10);

  const hours = d.getHours();
  const fcstTimes = [2, 5, 8, 11, 14, 17, 20, 23];
  let targetHour = -1;

  for (let i = fcstTimes.length - 1; i >= 0; i--) {
    if (hours >= fcstTimes[i]) {
      targetHour = fcstTimes[i];
      break;
    }
  }

  if (targetHour === -1) {
    // 02:10 이전인 경우 어제 23:00 기준 조회
    d.setDate(d.getDate() - 1);
    targetHour = 23;
  }

  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');

  return {
    base_date: `${year}${month}${day}`,
    base_time: `${String(targetHour).padStart(2, '0')}00`,
  };
}

async function probeWeather() {
  const rawKey = process.env.DATA_GO_KR_KEY?.trim();
  if (!rawKey) {
    console.error('Error: DATA_GO_KR_KEY is not set in .env.local');
    process.exit(1);
  }

  // 서울 시청 좌표: 37.5665, 126.9780
  const grid = dfs_xy_conv('toXY', 37.5665, 126.9780) as GridCoord;
  console.log(`[Weather] Seoul City Hall Grid: nx=${grid.nx}, ny=${grid.ny}`);

  const candidateKeys = [rawKey, decodeURIComponent(rawKey)];

  // ==========================================
  // [A] 초단기실황 (getUltraSrtNcst) 프로브
  // ==========================================
  console.log('\n--- 1. Probing 초단기실황 (getUltraSrtNcst) ---');
  const ncstTime = getNcstBaseDateTime();
  console.log(`[Weather Ncst] Requesting base_date=${ncstTime.base_date}, base_time=${ncstTime.base_time}`);

  const ncstBaseUrl = 'http://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/getUltraSrtNcst';
  let ncstData: any = null;

  for (const key of candidateKeys) {
    const params = new URLSearchParams({
      serviceKey: key,
      numOfRows: '10',
      pageNo: '1',
      dataType: 'JSON',
      base_date: ncstTime.base_date,
      base_time: ncstTime.base_time,
      nx: String(grid.nx),
      ny: String(grid.ny),
    });

    const fullUrl = `${ncstBaseUrl}?${params.toString()}`;
    try {
      const res = await fetch(fullUrl);
      const text = await res.text();
      const json = JSON.parse(text);
      if (json.response?.header?.resultCode === '00') {
        ncstData = json;
        const items = json.response.body?.items?.item || [];
        console.log(`[Weather Ncst] Success! Received ${items.length} observation items:`);
        for (const it of items) {
          console.log(` - ${it.category}: ${it.obsrValue}`);
        }
        break;
      }
    } catch (err: any) {
      console.warn('[Weather Ncst] Retry with key variant...');
    }
  }

  // ==========================================
  // [B] 단기예보 (getVilageFcst) 프로브
  // ==========================================
  console.log('\n--- 2. Probing 단기예보 (getVilageFcst) ---');
  const fcstTime = getVilageFcstBaseDateTime();
  console.log(`[Weather VilageFcst] Requesting base_date=${fcstTime.base_date}, base_time=${fcstTime.base_time}`);

  const fcstBaseUrl = 'http://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/getVilageFcst';
  let fcstData: any = null;

  for (const key of candidateKeys) {
    const params = new URLSearchParams({
      serviceKey: key,
      numOfRows: '60', // 오늘 이후 여러 시간대의 예보를 수집
      pageNo: '1',
      dataType: 'JSON',
      base_date: fcstTime.base_date,
      base_time: fcstTime.base_time,
      nx: String(grid.nx),
      ny: String(grid.ny),
    });

    const fullUrl = `${fcstBaseUrl}?${params.toString()}`;
    console.log(`[Weather VilageFcst] Requesting URL: ${maskSensitive(fullUrl, [rawKey, key])}`);

    try {
      const res = await fetch(fullUrl);
      const text = await res.text();
      const json = JSON.parse(text);

      if (json.response?.header?.resultCode === '00') {
        fcstData = json;
        const items = json.response.body?.items?.item || [];
        console.log(`[Weather VilageFcst] Success! Header:`, json.response.header);
        console.log(`[Weather VilageFcst] Total forecast items received: ${items.length}`);

        // 오늘 이후 시간대 예보 샘플 요약 출력
        const futureSlots = new Map<string, Record<string, string>>();
        for (const it of items) {
          const slotKey = `${it.fcstDate} ${it.fcstTime}`;
          if (!futureSlots.has(slotKey)) {
            futureSlots.set(slotKey, {});
          }
          futureSlots.get(slotKey)![it.category] = it.fcstValue;
        }

        console.log(`[Weather VilageFcst] Future time slots covered: ${futureSlots.size} slots`);
        let count = 0;
        for (const [slot, vals] of futureSlots.entries()) {
          if (count++ < 4) {
            console.log(` - Slot [${slot}]: 기온(TMP)=${vals['TMP']}℃, 강수형태(PTY)=${vals['PTY']}, 하늘상태(SKY)=${vals['SKY']}, 강수확률(POP)=${vals['POP']}%`);
          }
        }
        break;
      } else {
        console.warn('[Weather VilageFcst] Response Error:', json.response?.header);
      }
    } catch (err: any) {
      console.warn('[Weather VilageFcst] Fetch error:', err.message);
    }
  }

  if (!ncstData && !fcstData) {
    console.error('[Weather] Both ncst and fcst failed.');
    process.exit(1);
  }

  // 샘플 저장
  if (fcstData) {
    saveSample('weather_forecast.json', fcstData, [rawKey]);
  }

  const combinedWeather = {
    seoulGrid: grid,
    ncst: ncstData?.response?.body?.items?.item || null,
    forecast: fcstData?.response?.body?.items?.item || null,
  };
  saveSample('weather.json', combinedWeather, [rawKey]);
  console.log('\n[Weather] All probes finished successfully!');
}

probeWeather();
