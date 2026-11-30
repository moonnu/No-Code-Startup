import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateEventRecommendScore, recommendEvents } from '../lib/recommend';
import { Event, WeatherInfo } from '../lib/types';
import { SEOUL_CITY_HALL } from '../lib/utils/geo';

const mockIndoorEvent: Event = {
  id: 'seoul_101',
  source: 'seoul',
  title: '국립현대미술관 특별전',
  category: '전시',
  startDate: '2026-11-20',
  endDate: '2026-12-31',
  venue: '국립현대미술관 서울',
  district: '종로구',
  lat: 37.579,
  lng: 126.98,
  priceType: 'free',
  isFree: true,
};

const mockOutdoorEvent: Event = {
  id: 'seoul_102',
  source: 'seoul',
  title: '서울숲 야외 버스킹 페스티벌',
  category: '축제',
  startDate: '2026-11-20',
  endDate: '2026-12-31',
  venue: '서울숲 야외무대',
  district: '성동구',
  lat: 37.544,
  lng: 127.037,
  priceType: 'free',
  isFree: true,
};

const baseWeather: WeatherInfo = {
  condition: 'sunny',
  temp: 20,
  rainfall: 0,
  humidity: 45,
  pty: 0,
  skyText: '맑음',
  isRainOrSnow: false,
  isCold: false,
  isHot: false,
  nx: 60,
  ny: 127,
  baseDate: '20261123',
  baseTime: '1200',
};

test('추천 로직: 비 오는 날에는 실내 행사가 야외 행사보다 높은 가산점을 받는다', () => {
  const rainWeather: WeatherInfo = {
    ...baseWeather,
    condition: 'rain',
    pty: 1,
    rainfall: 5,
  };

  const indoorScore = calculateEventRecommendScore(mockIndoorEvent, {
    weatherCondition: rainWeather.condition,
    userLat: SEOUL_CITY_HALL.lat,
    userLng: SEOUL_CITY_HALL.lng,
    interests: [],
    isFallbackLocation: false,
  });

  const outdoorScore = calculateEventRecommendScore(mockOutdoorEvent, {
    weatherCondition: rainWeather.condition,
    userLat: SEOUL_CITY_HALL.lat,
    userLng: SEOUL_CITY_HALL.lng,
    interests: [],
    isFallbackLocation: false,
  });

  assert.ok(
    indoorScore.score > outdoorScore.score,
    `실내 점수(${indoorScore.score})가 야외 점수(${outdoorScore.score})보다 커야 합니다.`
  );
  assert.match(indoorScore.reason, /비 오는 날/);
});

test('추천 로직: 쌀쌀한 날씨(cold)에는 실내 전시가 가산점을 받는다', () => {
  const coldWeather: WeatherInfo = {
    ...baseWeather,
    condition: 'cold',
    temp: 2,
    isCold: true,
  };

  const indoorScore = calculateEventRecommendScore(mockIndoorEvent, {
    weatherCondition: coldWeather.condition,
    userLat: SEOUL_CITY_HALL.lat,
    userLng: SEOUL_CITY_HALL.lng,
    interests: [],
    isFallbackLocation: false,
  });

  const outdoorScore = calculateEventRecommendScore(mockOutdoorEvent, {
    weatherCondition: coldWeather.condition,
    userLat: SEOUL_CITY_HALL.lat,
    userLng: SEOUL_CITY_HALL.lng,
    interests: [],
    isFallbackLocation: false,
  });

  assert.ok(indoorScore.score > outdoorScore.score);
  assert.match(indoorScore.reason, /쌀쌀한 날씨/);
});

test('추천 로직: 맑은 날씨(sunny)에는 야외 축제에 가산점이 부여된다', () => {
  const sunnyScore = calculateEventRecommendScore(mockOutdoorEvent, {
    weatherCondition: 'sunny',
    userLat: SEOUL_CITY_HALL.lat,
    userLng: SEOUL_CITY_HALL.lng,
    interests: [],
    isFallbackLocation: false,
  });

  assert.match(sunnyScore.reason, /맑은 날씨/);
});

test('추천 로직: 위치 미제공/거부 시 서울시청 기준 폴백 및 안내 문구 반환', () => {
  const result = recommendEvents([mockIndoorEvent, mockOutdoorEvent], {
    weather: baseWeather,
    // lat, lng 생략
  });

  assert.equal(result.meta.baseLocation.isFallback, true);
  assert.ok(result.meta.baseLocation.fallbackReason?.includes('위치를 켜면'));
  assert.equal(result.meta.baseLocation.lat, SEOUL_CITY_HALL.lat);
  assert.equal(result.meta.baseLocation.lng, SEOUL_CITY_HALL.lng);
  assert.ok(result.events.length <= 3);
});

test('추천 로직: 사용자 관심사 일치 시 가산점이 반영된다', () => {
  const noInterest = calculateEventRecommendScore(mockIndoorEvent, {
    weatherCondition: 'sunny',
    userLat: SEOUL_CITY_HALL.lat,
    userLng: SEOUL_CITY_HALL.lng,
    interests: [],
    isFallbackLocation: false,
  });

  const withInterest = calculateEventRecommendScore(mockIndoorEvent, {
    weatherCondition: 'sunny',
    userLat: SEOUL_CITY_HALL.lat,
    userLng: SEOUL_CITY_HALL.lng,
    interests: ['전시'],
    isFallbackLocation: false,
  });

  assert.ok(
    withInterest.score > noInterest.score,
    `관심사 반영 점수(${withInterest.score})가 미반영 점수(${noInterest.score})보다 커야 합니다.`
  );
  assert.match(withInterest.reason, /관심사\(전시\)/);
});

test('추천 로직: 맑은 날씨에 전시는 야외로 단정하지 않고 중립 문구를 사용한다', () => {
  const sunnyIndoor = calculateEventRecommendScore(mockIndoorEvent, {
    weatherCondition: 'sunny',
    userLat: SEOUL_CITY_HALL.lat,
    userLng: SEOUL_CITY_HALL.lng,
    interests: [],
    isFallbackLocation: false,
  });

  // '야외'라는 단어가 포함되지 않아야 함
  assert.equal(sunnyIndoor.reason.includes('야외'), false);
  // '가볍게 다녀오기 좋은' 문구 포함 확인
  assert.match(sunnyIndoor.reason, /맑은 날 가볍게 다녀오기 좋은/);
});

test('추천 로직: 맑은 날씨에 야외 축제만 야외 문구를 사용한다', () => {
  const sunnyOutdoor = calculateEventRecommendScore(mockOutdoorEvent, {
    weatherCondition: 'sunny',
    userLat: SEOUL_CITY_HALL.lat,
    userLng: SEOUL_CITY_HALL.lng,
    interests: [],
    isFallbackLocation: false,
  });

  assert.match(sunnyOutdoor.reason, /맑은 날씨에 가기 좋은 야외/);
});

test('인기도(찜·조회)가 높으면 점수가 오르고, 찜 2명 이상이면 이유에 표시된다', () => {
  const base = {
    weatherCondition: 'sunny' as const,
    userLat: SEOUL_CITY_HALL.lat,
    userLng: SEOUL_CITY_HALL.lng,
    interests: [],
    isFallbackLocation: false,
    todayStr: '2026-11-30',
  };
  const plain = calculateEventRecommendScore(mockIndoorEvent, base);
  const popular = calculateEventRecommendScore(mockIndoorEvent, { ...base, popularity: { favorites: 4, views: 10 } });
  assert.ok(popular.score > plain.score);
  assert.ok(popular.score - plain.score <= 15, '인기도 가산점은 최대 15점');
  assert.match(popular.reason, /찜 4명/);
  assert.doesNotMatch(plain.reason, /찜/);
});
