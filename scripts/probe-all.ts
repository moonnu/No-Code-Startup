import { execSync } from 'child_process';

const probes = [
  { name: '1. 서울시 문화행사 정보', script: 'scripts/probe-seoul-culture.ts' },
  { name: '2. 서울시 공공서비스예약 정보', script: 'scripts/probe-seoul-reservation.ts' },
  { name: '3. 기상청 단기예보(초단기실황)', script: 'scripts/probe-weather.ts' },
  { name: '4. 한국문화정보원 한눈에보는문화정보', script: 'scripts/probe-kcisa-culture.ts' },
  { name: '5. 한국관광공사 국문관광정보(KorService1/2 비교)', script: 'scripts/probe-kto-tour.ts' },
  { name: '6. KOPIS 공연예술통합전산망', script: 'scripts/probe-kopis.ts' },
];

console.log('================================================================');
console.log('       [오늘뭐해] 6개 외부 API 전체 프로브 실행');
console.log('================================================================\n');

const results: { name: string; status: 'SUCCESS' | 'FAILED'; error?: string }[] = [];

for (const p of probes) {
  console.log(`>>> 실행 중: ${p.name}`);
  try {
    execSync(`npx tsx ${p.script}`, { stdio: 'inherit' });
    results.push({ name: p.name, status: 'SUCCESS' });
  } catch (err: any) {
    results.push({ name: p.name, status: 'FAILED', error: err.message });
  }
  console.log('----------------------------------------------------------------\n');
}

console.log('================================================================');
console.log('                         프로브 요약 보고');
console.log('================================================================');
results.forEach(r => {
  const icon = r.status === 'SUCCESS' ? '✅' : '❌';
  console.log(`${icon} ${r.name}: ${r.status}`);
});
console.log('================================================================\n');
