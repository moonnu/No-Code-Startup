/**
 * 서울시 실시간 도시데이터 "주요 장소" 목록과 중심 좌표를 만든다. (한 번만 실행, 장소가 바뀌면 다시 실행)
 *
 *   node scripts/build-citydata-places.mjs
 *
 * - .env.local 의 SEOUL_OPEN_API_KEY_CITYDATA 로 POI001부터 차례로 citydata(전체)를 호출한다.
 * - 각 장소의 중심 = 그 장소 응답에 포함된 지하철역·주차장 좌표의 중앙값.
 * - 결과: lib/data/citydataPlaces.json  ({ code, name, lat, lng }[])  — 키는 들어가지 않는다.
 */
import fs from 'node:fs';

const env = Object.fromEntries(
  fs.readFileSync('.env.local', 'utf8').split('\n')
    .filter((l) => l.includes('=') && !l.startsWith('#'))
    .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()])
);
const KEY = env.SEOUL_OPEN_API_KEY_CITYDATA;
if (!KEY) {
  console.error('.env.local 에 SEOUL_OPEN_API_KEY_CITYDATA 가 없습니다.');
  process.exit(1);
}

const median = (arr) => {
  const s = [...arr].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const inSeoul = (lat, lng) => lat > 37.4 && lat < 37.72 && lng > 126.75 && lng < 127.2;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const places = [];
let misses = 0;
for (let i = 1; i <= 200 && misses < 15; i++) {
  const code = `POI${String(i).padStart(3, '0')}`;
  let d;
  try {
    const res = await fetch(`http://openapi.seoul.go.kr:8088/${KEY}/json/citydata/1/5/${code}`);
    d = await res.json();
  } catch (e) {
    console.warn(code, '요청 실패', e.message);
    misses++;
    continue;
  }
  const c = d.CITYDATA;
  if (!c || !c.AREA_NM) {
    misses++;
    continue;
  }
  misses = 0;
  const pts = [];
  for (const s of c.SUB_STTS || []) pts.push([Number(s.SUB_STN_Y), Number(s.SUB_STN_X)]);
  for (const p of c.PRK_STTS || []) pts.push([Number(p.LAT), Number(p.LNG)]);
  const ok = pts.filter(([la, ln]) => inSeoul(la, ln));
  if (ok.length === 0) {
    console.warn(code, c.AREA_NM, '좌표 없음 → 제외');
    continue;
  }
  const lat = Math.round(median(ok.map((p) => p[0])) * 1e6) / 1e6;
  const lng = Math.round(median(ok.map((p) => p[1])) * 1e6) / 1e6;
  places.push({ code, name: c.AREA_NM, lat, lng });
  console.log(code, c.AREA_NM, lat, lng, `(좌표 ${ok.length}개)`);
  await sleep(150);
}

fs.writeFileSync('lib/data/citydataPlaces.json', JSON.stringify(places, null, 2) + '\n');
console.log(`\n${places.length}개 장소 → lib/data/citydataPlaces.json`);
