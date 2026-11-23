import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getKSTDateTime,
  getUltraSrtNcstBaseDateTime,
  getVilageFcstBaseDateTime,
  isPastEvent,
  normalizeDateString,
} from '../lib/utils/date';
import { dfs_xy_conv, SEOUL_CITY_HALL } from '../lib/utils/geo';

test('KST 날짜 변환: UTC 기준 Date 객체를 Asia/Seoul KST 시간대로 올바르게 변환한다', () => {
  // UTC 2026-11-23 00:00:00 -> KST 2026-11-23 09:00:00
  const utcDate = new Date('2026-11-23T00:00:00Z');
  const kst = getKSTDateTime(utcDate);

  assert.equal(kst.year, 2026);
  assert.equal(kst.month, 11);
  assert.equal(kst.day, 23);
  assert.equal(kst.hour, 9);
  assert.equal(kst.minute, 0);
  assert.equal(kst.dateString, '2026-11-23');
  assert.equal(kst.dateCompact, '20261123');
  assert.equal(kst.timeCompact, '0900');
});

test('기상청 초단기실황: 매시 10분 전/후 base_time 계산 검증', () => {
  // 1) 14시 05분인 경우 (10분 이전) -> 13시 00분 데이터 사용
  // UTC 05:05 -> KST 14:05
  const t1 = new Date('2026-11-23T05:05:00Z');
  const base1 = getUltraSrtNcstBaseDateTime(t1);
  assert.equal(base1.base_time, '1300');
  assert.equal(base1.base_date, '20261123');

  // 2) 14시 15분인 경우 (10분 이후) -> 14시 00분 데이터 사용
  // UTC 05:15 -> KST 14:15
  const t2 = new Date('2026-11-23T05:15:00Z');
  const base2 = getUltraSrtNcstBaseDateTime(t2);
  assert.equal(base2.base_time, '1400');
  assert.equal(base2.base_date, '20261123');

  // 3) 자정 직후 00시 05분인 경우 -> 전날 23시 00분 사용
  // UTC 2026-11-22T15:05:00Z -> KST 2026-11-23 00:05
  const t3 = new Date('2026-11-22T15:05:00Z');
  const base3 = getUltraSrtNcstBaseDateTime(t3);
  assert.equal(base3.base_time, '2300');
  assert.equal(base3.base_date, '20261122');
});

test('기상청 단기예보: 3시간 주기(02,05,08,11,14,17,20,23시) 10분 후 제공 기준 base_time 계산 검증', () => {
  // 1) KST 14:05 (14:10 이전) -> 직전 발표 시각은 11시 00분
  // UTC 05:05 -> KST 14:05
  const t1 = new Date('2026-11-23T05:05:00Z');
  const base1 = getVilageFcstBaseDateTime(t1);
  assert.equal(base1.base_time, '1100');
  assert.equal(base1.base_date, '20261123');

  // 2) KST 14:15 (14:10 이후) -> 14시 발표분 제공 시작됨 -> 14시 00분
  // UTC 05:15 -> KST 14:15
  const t2 = new Date('2026-11-23T05:15:00Z');
  const base2 = getVilageFcstBaseDateTime(t2);
  assert.equal(base2.base_time, '1400');
  assert.equal(base2.base_date, '20261123');

  // 3) KST 02:05 (02:10 이전) -> 전날 23시 발표분 사용
  // UTC 2026-11-22T17:05:00Z -> KST 2026-11-23 02:05
  const t3 = new Date('2026-11-22T17:05:00Z');
  const base3 = getVilageFcstBaseDateTime(t3);
  assert.equal(base3.base_time, '2300');
  assert.equal(base3.base_date, '20261122');

  // 4) KST 02:15 -> 02시 발표분 제공 시작 -> 02시 00분
  // UTC 2026-11-22T17:15:00Z -> KST 2026-11-23 02:15
  const t4 = new Date('2026-11-22T17:15:00Z');
  const base4 = getVilageFcstBaseDateTime(t4);
  assert.equal(base4.base_time, '0200');
  assert.equal(base4.base_date, '20261123');
});

test('LCC 좌표 변환: 서울시청 위경도 -> 기상청 격자 nx=60, ny=127 검증', () => {
  const grid = dfs_xy_conv('toXY', SEOUL_CITY_HALL.lat, SEOUL_CITY_HALL.lng) as {
    nx: number;
    ny: number;
  };
  assert.equal(grid.nx, 60);
  assert.equal(grid.ny, 127);
});

test('종료 행사 판별: normalizeDateString 및 isPastEvent 검증', () => {
  assert.equal(normalizeDateString('20261125'), '2026-11-25');
  assert.equal(normalizeDateString('2026.12.31'), '2026-12-31');
  assert.equal(normalizeDateString('2026-10-15 00:00:00.0'), '2026-10-15');

  const today = '2026-11-23';
  assert.equal(isPastEvent('2026-11-22', today), true);
  assert.equal(isPastEvent('2026-11-23', today), false); // 오늘은 진행 중
  assert.equal(isPastEvent('2026-11-24', today), false);
});

test('데이터 품질: tourApi 이미지 URL 및 http 이미지가 https로 정규화된다', async () => {
  const { normalizeKtoItem } = await import('../lib/sources/tourApi');
  const { normalizeImageUrl } = await import('../lib/utils/image');

  const rawItem = {
    contentid: '12345',
    title: '서울 맛집',
    addr1: '서울시 종로구',
    mapx: '126.98',
    mapy: '37.57',
    firstimage: 'http://tong.visitkorea.or.kr/cms/resource/12/345.jpg',
  };

  const item = normalizeKtoItem(rawItem);
  assert.equal(item?.imageUrl?.startsWith('https://'), true);
  assert.equal(item?.imageUrl, 'https://tong.visitkorea.or.kr/cms/resource/12/345.jpg');

  assert.equal(
    normalizeImageUrl('http://openapi.seoul.go.kr/img.jpg'),
    'https://openapi.seoul.go.kr/img.jpg'
  );
});
