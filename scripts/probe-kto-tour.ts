import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
import { saveSample, maskSensitive } from './utils';

interface ProbeResult {
  version: string;
  endpoint: string;
  httpStatus: number | null;
  resultCode?: string;
  resultMsg?: string;
  totalCount?: number;
  sampleItems?: any[];
  error?: string;
  rawSnippet?: string;
}

async function probeSingleVersion(
  version: 'KorService1' | 'KorService2',
  operationName: string,
  key: string
): Promise<ProbeResult> {
  const baseUrl = `https://apis.data.go.kr/B551011/${version}/${operationName}`;
  const params = new URLSearchParams({
    serviceKey: key,
    numOfRows: '5',
    pageNo: '1',
    MobileOS: 'ETC',
    MobileApp: 'oneulmwohae',
    _type: 'json',
    areaCode: '1', // 서울
  });

  const fullUrl = `${baseUrl}?${params.toString()}`;
  console.log(`[KTO Tour] Probing ${version} (${operationName}): ${maskSensitive(fullUrl, [key])}`);

  try {
    const res = await fetch(fullUrl);
    const text = await res.text();

    try {
      const json = JSON.parse(text);
      const header = json.response?.header;
      const body = json.response?.body;
      const items = body?.items?.item || [];

      return {
        version,
        endpoint: maskSensitive(fullUrl, [key]),
        httpStatus: res.status,
        resultCode: header?.resultCode || json.OpenAPI_ServiceResponse?.cmmMsgHeader?.returnReasonCode,
        resultMsg: header?.resultMsg || json.OpenAPI_ServiceResponse?.cmmMsgHeader?.returnAuthMsg || json.OpenAPI_ServiceResponse?.cmmMsgHeader?.errMsg,
        totalCount: body?.totalCount,
        sampleItems: Array.isArray(items) ? items.slice(0, 3) : [items],
        rawSnippet: text.slice(0, 300),
      };
    } catch {
      return {
        version,
        endpoint: maskSensitive(fullUrl, [key]),
        httpStatus: res.status,
        rawSnippet: text.slice(0, 300),
        error: 'Response was not valid JSON',
      };
    }
  } catch (err: any) {
    return {
      version,
      endpoint: maskSensitive(fullUrl, [key]),
      httpStatus: null,
      error: err.message,
    };
  }
}

async function probeKtoTour() {
  const rawKey = process.env.DATA_GO_KR_KEY?.trim();
  if (!rawKey) {
    console.error('Error: DATA_GO_KR_KEY is not set in .env.local');
    process.exit(1);
  }

  const results: Record<string, ProbeResult> = {};

  // 1. KorService1 테스트 (오퍼레이션: areaBasedList1)
  console.log('\n--- Probing KorService1 (areaBasedList1) ---');
  results['KorService1'] = await probeSingleVersion('KorService1', 'areaBasedList1', rawKey);
  console.log('KorService1 Result:', {
    httpStatus: results['KorService1'].httpStatus,
    resultCode: results['KorService1'].resultCode,
    resultMsg: results['KorService1'].resultMsg,
    totalCount: results['KorService1'].totalCount,
  });

  // 2. KorService2 테스트 (오퍼레이션: areaBasedList2)
  console.log('\n--- Probing KorService2 (areaBasedList2) ---');
  results['KorService2'] = await probeSingleVersion('KorService2', 'areaBasedList2', rawKey);
  console.log('KorService2 Result:', {
    httpStatus: results['KorService2'].httpStatus,
    resultCode: results['KorService2'].resultCode,
    resultMsg: results['KorService2'].resultMsg,
    totalCount: results['KorService2'].totalCount,
    sampleCount: results['KorService2'].sampleItems?.length,
  });

  // 비교 분석 데이터 저장
  saveSample('kto_tour_comparison.json', results, [rawKey]);

  // 채택 버전 결정
  let adoptedVersion: 'KorService1' | 'KorService2' | null = null;
  if (results['KorService2'].resultCode === '0000') {
    adoptedVersion = 'KorService2';
  } else if (results['KorService1'].resultCode === '0000') {
    adoptedVersion = 'KorService1';
  }

  console.log(`\n========================================`);
  console.log(`[KTO Tour] Adopted Version: ${adoptedVersion}`);
  console.log(`========================================\n`);

  if (adoptedVersion) {
    saveSample('kto_tour.json', {
      adoptedVersion,
      adoptedReason: 'KorService2는 resultCode 0000(정상) 응답을 반환한 반면, KorService1은 HTTP 400(서비스 없음/폐기됨) 에러를 반환함.',
      details: results[adoptedVersion],
    }, [rawKey]);
  }
}

probeKtoTour();
