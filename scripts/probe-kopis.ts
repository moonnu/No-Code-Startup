import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
import { XMLParser } from 'fast-xml-parser';
import { saveSample, maskSensitive } from './utils';

async function probeKopis() {
  const key = process.env.KOPIS_API_KEY?.trim();
  if (!key) {
    console.error('Error: KOPIS_API_KEY is not set in .env.local');
    process.exit(1);
  }

  const today = new Date();
  const nextMonth = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);

  const formatDate = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}${m}${day}`;
  };

  const stdate = formatDate(today);
  const eddate = formatDate(nextMonth);

  const parser = new XMLParser({
    ignoreAttributes: false,
    parseTagValue: true,
  });

  // 1. 공연 목록 조회 (https 사용)
  const listUrl = `https://www.kopis.or.kr/openApi/restful/pblprfr?service=${key}&stdate=${stdate}&eddate=${eddate}&cpage=1&rows=5&signgucode=11`;
  console.log(`[KOPIS] Fetching list: ${maskSensitive(listUrl, [key])}`);

  try {
    const res = await fetch(listUrl, {
      headers: { 'User-Agent': 'oneulmwohae-probe/1.0' },
    });
    if (!res.ok) {
      throw new Error(`HTTP Error: ${res.status} ${res.statusText}`);
    }
    const text = await res.text();
    const parsed = parser.parse(text);

    // KOPIS XML 구조: <dbs><db>...</db><db>...</db></dbs>
    const dbs = parsed.dbs?.db || [];
    const items = Array.isArray(dbs) ? dbs : (dbs ? [dbs] : []);

    console.log(`[KOPIS] Fetched ${items.length} performance items in Seoul`);

    let detailSample = null;
    if (items.length > 0) {
      const first = items[0];
      console.log('Sample item:', {
        mt20id: first.mt20id,
        prfnm: first.prfnm,
        genrenm: first.genrenm,
        fcltynm: first.fcltynm,
        prfpdfrom: first.prfpdfrom,
        prfpdto: first.prfpdto,
        poster: first.poster,
      });

      // 2. 첫 번째 공연 상세 조회 (무료 여부 확인 테스트)
      const detailUrl = `https://www.kopis.or.kr/openApi/restful/pblprfr/${first.mt20id}?service=${key}`;
      console.log(`[KOPIS] Fetching detail for ${first.mt20id}: ${maskSensitive(detailUrl, [key])}`);

      const detailRes = await fetch(detailUrl, {
        headers: { 'User-Agent': 'oneulmwohae-probe/1.0' },
      });
      if (detailRes.ok) {
        const detailText = await detailRes.text();
        const parsedDetail = parser.parse(detailText);
        const detailDb = parsedDetail.dbs?.db;
        console.log('[KOPIS] Detail info:', {
          prfnm: detailDb?.prfnm,
          pcseguidance: detailDb?.pcseguidance,
          isFreeCheck: String(detailDb?.pcseguidance || '').includes('무료'),
          entrpsnm: detailDb?.entrpsnm,
          sty: detailDb?.sty ? String(detailDb.sty).slice(0, 50) + '...' : '',
        });
        detailSample = detailDb;
      }
    }

    const fullResult = {
      list: items.slice(0, 3),
      sampleDetail: detailSample,
    };

    saveSample('kopis.json', fullResult, [key]);
    return { success: true, count: items.length };
  } catch (err: any) {
    console.error('[KOPIS] Error:', err.message);
    process.exit(1);
  }
}

probeKopis();
