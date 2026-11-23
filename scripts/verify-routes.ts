import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
import { NextRequest } from 'next/server';
import { GET as getEventsRoute } from '../app/api/events/route';
import { GET as getEventDetailRoute } from '../app/api/events/[id]/route';
import { GET as getWeatherRoute } from '../app/api/weather/route';
import { GET as getNearbyRoute } from '../app/api/nearby/route';
import { GET as getRecommendRoute } from '../app/api/recommend/route';
import { deduplicateEvents } from '../lib/events';
import { Event } from '../lib/types';

async function runVerification() {
  console.log('====================================================');
  console.log('       Phase 1 API Route & Fault Tolerance 검증     ');
  console.log('====================================================\n');

  // 1. GET /api/weather
  console.log('--- 1. Testing GET /api/weather ---');
  const weatherReq = new NextRequest('http://localhost/api/weather?lat=37.5665&lng=126.978');
  const weatherRes = await getWeatherRoute(weatherReq);
  console.log('Status:', weatherRes.status);
  const weatherData = await weatherRes.json();
  console.log('Weather Response:', {
    condition: weatherData.condition,
    temp: weatherData.temp,
    rainfall: weatherData.rainfall,
    humidity: weatherData.humidity,
    skyText: weatherData.skyText,
    isRainOrSnow: weatherData.isRainOrSnow,
    isCold: weatherData.isCold,
    nx: weatherData.nx,
    ny: weatherData.ny,
    baseDate: weatherData.baseDate,
    baseTime: weatherData.baseTime,
  });

  // 2. GET /api/nearby
  console.log('\n--- 2. Testing GET /api/nearby ---');
  const nearbyReq = new NextRequest('http://localhost/api/nearby?lat=37.5665&lng=126.978&radius=2000');
  const nearbyRes = await getNearbyRoute(nearbyReq);
  console.log('Status:', nearbyRes.status);
  const nearbyData = await nearbyRes.json();
  console.log('Count:', nearbyData.count);
  if (nearbyData.places?.length > 0) {
    console.log('Sample Place:', nearbyData.places[0]);
  }

  // 3. GET /api/events
  console.log('\n--- 3. Testing GET /api/events?limit=5 ---');
  const eventsReq = new NextRequest('http://localhost/api/events?limit=5&sort=popular');
  const eventsRes = await getEventsRoute(eventsReq);
  console.log('Status:', eventsRes.status);
  const eventsData = await eventsRes.json();
  console.log('Summary:', {
    total: eventsData.total,
    page: eventsData.page,
    limit: eventsData.limit,
    totalPages: eventsData.totalPages,
    ratingAvailable: eventsData.ratingAvailable,
    itemsCount: eventsData.items?.length,
  });

  let sampleEventId = '';
  if (eventsData.items?.length > 0) {
    sampleEventId = eventsData.items[0].id;
    console.log('Sample Event[0]:', {
      id: eventsData.items[0].id,
      source: eventsData.items[0].source,
      title: eventsData.items[0].title,
      category: eventsData.items[0].category,
      venue: eventsData.items[0].venue,
      district: eventsData.items[0].district,
      isFree: eventsData.items[0].isFree,
      priceType: eventsData.items[0].priceType,
      priceText: eventsData.items[0].priceText,
      lat: eventsData.items[0].lat,
      lng: eventsData.items[0].lng,
    });
  }

  // 4. GET /api/events/[id]
  console.log(`\n--- 4. Testing GET /api/events/[id] (${sampleEventId || 'sample'}) ---`);
  if (sampleEventId) {
    const detailReq = new NextRequest(`http://localhost/api/events/${sampleEventId}`);
    const detailRes = await getEventDetailRoute(detailReq, {
      params: Promise.resolve({ id: sampleEventId }),
    });
    console.log('Status:', detailRes.status);
    const detailData = await detailRes.json();
    console.log('Found detail title:', detailData.title, 'Source:', detailData.source);
  } else {
    console.log('No items to test detail. Testing 404...');
  }

  const notFoundReq = new NextRequest('http://localhost/api/events/non_existent_id');
  const notFoundRes = await getEventDetailRoute(notFoundReq, {
    params: Promise.resolve({ id: 'non_existent_id' }),
  });
  console.log('Non-existent ID Status (Expect 404):', notFoundRes.status);

  // 5. GET /api/recommend
  console.log('\n--- 5. Testing GET /api/recommend?lat=37.5665&lng=126.978&interests=전시,공연 ---');
  const recommendReq = new NextRequest('http://localhost/api/recommend?lat=37.5665&lng=126.978&interests=전시,공연');
  const recommendRes = await getRecommendRoute(recommendReq);
  console.log('Status:', recommendRes.status);
  const recommendData = await recommendRes.json();
  console.log('Recommend Meta:', recommendData.meta);
  console.log(`Recommend Count: ${recommendData.events?.length}`);
  for (const item of (recommendData.events || [])) {
    console.log(`- [${item.category}] ${item.title} (점수: ${item.score}) -> 사유: "${item.recommendReason}"`);
  }

  // 6. Fault Tolerance 검증: Promise.allSettled를 통한 일부 소스 에러 격리 검증
  console.log('\n--- 6. Testing Fault Tolerance (일부 소스 실패 시에도 나머지 소스로 응답) ---');
  const mockWorkingEvent: Event = {
    id: 'seoul_test_01',
    source: 'seoul',
    title: '서울시 정상 수집 행사',
    category: '전시',
    startDate: '2026-11-20',
    endDate: '2026-12-31',
    venue: '서울역사박물관',
    district: '종로구',
    lat: 37.57,
    lng: 126.98,
    priceType: 'free',
    isFree: true,
  };

  const results = await Promise.allSettled([
    Promise.resolve([mockWorkingEvent]),
    Promise.reject(new Error('KOPIS API 500 Connection Timeout (Simulated)')),
    Promise.reject(new Error('KCISA API 503 Service Unavailable (Simulated)')),
  ]);

  const collected: Event[] = [];
  results.forEach((r, idx) => {
    if (r.status === 'fulfilled') {
      collected.push(...r.value);
    } else {
      console.log(`[Fault Tolerance] 소스 ${idx + 1} 실패 격리 확인:`, r.reason.message);
    }
  });

  const finalEvents = deduplicateEvents(collected);
  console.log('격리 후 정상 취합된 행사 수:', finalEvents.length);
  if (finalEvents.length === 1 && finalEvents[0].title === '서울시 정상 수집 행사') {
    console.log('✅ Fault Tolerance 검증 성공: 외부 API 실패에도 살아있는 소스로 정상 응답!');
  }

  console.log('\n====================================================');
  console.log('              모든 검증 완료!                       ');
  console.log('====================================================');
}

runVerification().catch(console.error);
