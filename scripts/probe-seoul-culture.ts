import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
import { saveSample, maskSensitive } from './utils';

async function probeSeoulCulture() {
  const key = process.env.SEOUL_OPEN_API_KEY_CULTURE?.trim();
  if (!key) {
    console.error('Error: SEOUL_OPEN_API_KEY_CULTURE is not set in .env.local');
    process.exit(1);
  }

  // 서울시 열린데이터광장 엔드포인트
  const url = `http://openapi.seoul.go.kr:8088/${key}/json/culturalEventInfo/1/3/`;
  console.log(`[Seoul Culture] Requesting: ${maskSensitive(url, [key])}`);

  try {
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`HTTP Error: ${res.status} ${res.statusText}`);
    }
    const data = await res.json();

    if (data.RESULT && data.RESULT.CODE !== 'INFO-000') {
      console.error('[Seoul Culture] API Result Error:', data.RESULT);
      process.exit(1);
    }

    const events = data.culturalEventInfo?.row || [];
    console.log(`[Seoul Culture] Successfully fetched ${events.length} items`);
    if (events.length > 0) {
      console.log('Sample item title:', events[0].TITLE);
      console.log('Sample coordinates: LOT =', events[0].LOT, ', LAT =', events[0].LAT);
      console.log('Sample fee info: IS_FREE =', events[0].IS_FREE, ', USE_FEE =', events[0].USE_FEE);
    }

    saveSample('seoul_culture.json', data, [key]);
    return { success: true, count: events.length, sample: events.slice(0, 3) };
  } catch (err: any) {
    console.error('[Seoul Culture] Error:', err.message);
    process.exit(1);
  }
}

probeSeoulCulture();
