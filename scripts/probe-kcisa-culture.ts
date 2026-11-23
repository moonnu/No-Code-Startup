import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
import { XMLParser } from 'fast-xml-parser';
import { saveSample, maskSensitive } from './utils';

async function probeKcisaCulture() {
  const rawKey = process.env.DATA_GO_KR_KEY?.trim();
  if (!rawKey) {
    console.error('Error: DATA_GO_KR_KEY is not set in .env.local');
    process.exit(1);
  }

  // 날짜 범위: 오늘부터 30일 뒤
  const today = new Date();
  const nextMonth = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);

  const formatDate = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}${m}${day}`;
  };

  const from = formatDate(today);
  const to = formatDate(nextMonth);

  const baseUrl = 'http://apis.data.go.kr/B553457/cultureinfo/period2';
  const candidateKeys = [rawKey, decodeURIComponent(rawKey)];

  const parser = new XMLParser({
    ignoreAttributes: false,
    parseTagValue: true,
  });

  let success = false;
  let lastError = null;

  for (const key of candidateKeys) {
    const params = new URLSearchParams({
      serviceKey: key,
      from,
      to,
      cPage: '1',
      rows: '5',
      // _type=json 또는 기본 XML
    });

    const fullUrl = `${baseUrl}?${params.toString()}`;
    console.log(`[KCISA Culture] Testing: ${maskSensitive(fullUrl, [rawKey, key])}`);

    try {
      const res = await fetch(fullUrl);
      const text = await res.text();

      // JSON 또는 XML 파싱
      let parsedData: any = null;
      if (text.trim().startsWith('{')) {
        parsedData = JSON.parse(text);
      } else if (text.trim().startsWith('<')) {
        parsedData = parser.parse(text);
      } else {
        console.warn('[KCISA Culture] Unknown response format:', text.slice(0, 200));
        lastError = text.slice(0, 200);
        continue;
      }

      // XML 파싱 결과 구조 점검 (response -> header -> resultCode 또는 msgBody)
      const header = parsedData.response?.header || parsedData.header;
      const resultCode = header?.resultCode;
      const resultMsg = header?.resultMsg;

      console.log('[KCISA Culture] Parsed Response structure keys:', Object.keys(parsedData));
      console.log(`[KCISA Culture] Result: Code=${resultCode}, Msg=${resultMsg}`);

      if (resultCode === 0 || resultCode === '0' || resultCode === '00' || resultMsg === '정상입니다.') {
        console.log('[KCISA Culture] Success!');
        const body = parsedData.response?.body;
        console.log(`[KCISA Culture] Total count: ${body?.totalCount}, items found:`, body?.items?.item ? (Array.isArray(body.items.item) ? body.items.item.length : 1) : 0);
        saveSample('kcisa_culture.json', parsedData, [rawKey, key]);
        success = true;
        break;
      } else {
        console.warn('[KCISA Culture] API error in body:', parsedData);
        lastError = parsedData;
      }
    } catch (err: any) {
      console.error('[KCISA Culture] Fetch error:', err.message);
      lastError = err.message;
    }
  }

  if (!success) {
    console.error('[KCISA Culture] Failed. Details:', lastError);
    // 실패하더라도 어떤 결과가 왔는지 샘플로 저장하여 api-notes.md에 원인 분석 가능하도록 함
    if (lastError) {
      saveSample('kcisa_culture_error.json', lastError, [rawKey]);
    }
    process.exit(1);
  }
}

probeKcisaCulture();
