import { Event, RecommendEvent, RecommendResult, WeatherCondition, WeatherInfo } from './types';
import { calculateHaversineDistance, formatDistance, hasRealCoords, SEOUL_CITY_HALL } from './utils/geo';
import { getKSTDateTime } from './utils/date';

export interface RecommendOptions {
  weather: WeatherInfo;
  lat?: number;
  lng?: number;
  interests?: string[]; // 예: ['전시', '공연', '미술', '축제']
  /** 행사별 찜·조회 수 (lib/popularity.ts) */
  popularity?: Map<string, { favorites: number; views: number }>;
}

/** 실내 행사 여부 판별 */
export function isIndoorEvent(event: Event): boolean {
  if (event.category === '전시' || event.category === '공연' || event.category === '교육') {
    return true;
  }
  const text = `${event.title} ${event.venue} ${event.description || ''}`;
  return /미술관|박물관|가옥|갤러리|실내|극장|홀|아트센터|센터|회관/.test(text);
}

/** 야외 행사 여부 판별 */
export function isOutdoorEvent(event: Event): boolean {
  if (event.category === '축제') return true;
  const text = `${event.title} ${event.venue} ${event.description || ''}`;
  return /야외|공원|광장|마당|거리|숲|천변|강변/.test(text);
}

/** 행사가 현재 진행 중인지 판별 */
export function isOngoing(event: Event, todayStr: string): boolean {
  return event.startDate <= todayStr && event.endDate >= todayStr;
}

/**
 * 행사 시작일까지 남은 일수
 * 음수면 이미 시작됨 (진행 중)
 */
export function daysUntilStart(event: Event, todayStr: string): number {
  const startMs = new Date(event.startDate).getTime();
  const todayMs = new Date(todayStr).getTime();
  return Math.ceil((startMs - todayMs) / (1000 * 60 * 60 * 24));
}

/**
 * 단일 행사의 추천 점수 및 추천 사유 산출 (순수 함수)
 */
export function calculateEventRecommendScore(
  event: Event,
  options: {
    weatherCondition: WeatherCondition;
    userLat: number;
    userLng: number;
    interests: string[];
    isFallbackLocation: boolean;
    todayStr?: string;
    popularity?: { favorites: number; views: number };
  }
): { score: number; reason: string } {
  let score = 50;
  const reasonParts: string[] = [];

  const { weatherCondition, userLat, userLng, interests, isFallbackLocation } = options;
  const todayStr = options.todayStr || getKSTDateTime().dateString;
  const indoor = isIndoorEvent(event);
  const outdoor = isOutdoorEvent(event);

  // 1. 시작일 근접도 점수 (오늘의 추천 핵심)
  const days = daysUntilStart(event, todayStr);
  if (days <= 0) {
    // 진행 중
    score += 20;
  } else if (days <= 7) {
    // 7일 이내 시작
    score += 10;
  } else if (days <= 30) {
    // 한달 이내
    score -= 10;
  } else {
    // 한달 초과: 큰 감점
    score -= 30;
  }

  // 2. 날씨 적합도 점수
  if (weatherCondition === 'rain') {
    if (indoor) {
      score += 30;
      reasonParts.push('비 오는 날, 쾌적한 실내');
    } else if (outdoor) {
      score -= 20;
    }
  } else if (weatherCondition === 'cold') {
    if (indoor) {
      score += 25;
      reasonParts.push('쌀쌀한 날씨, 따뜻한 실내');
    } else if (outdoor) {
      score -= 15;
    }
  } else if (weatherCondition === 'hot') {
    if (indoor) {
      score += 25;
      reasonParts.push('무더운 날씨, 시원한 실내');
    } else if (outdoor) {
      score -= 15;
    }
  } else {
    // 맑음 (sunny)
    if (outdoor) {
      score += 20;
      reasonParts.push('맑은 날씨에 가기 좋은 야외');
    } else {
      score += 10;
      reasonParts.push('맑은 날 가볍게 다녀오기 좋은');
    }
  }

  // 3. 거리 점수 (위치 폴백이 아닐 때만 적극 반영)
  const distance = calculateHaversineDistance(userLat, userLng, event.lat, event.lng);
  const distanceLabel = `약 ${formatDistance(distance)}`;
  if (!isFallbackLocation) {
    if (distance <= 3) {
      score += 25;
    } else if (distance <= 7) {
      score += 15;
    } else if (distance <= 12) {
      score += 5;
    } else {
      score -= 10;
    }
  }

  // 4. 관심사 일치 점수
  let interestMatched = '';
  if (interests.length > 0) {
    for (const interest of interests) {
      const trimmed = interest.trim();
      if (!trimmed) continue;
      if (
        event.category.includes(trimmed) ||
        event.title.includes(trimmed) ||
        event.venue.includes(trimmed)
      ) {
        score += 25;
        interestMatched = trimmed;
        break;
      }
    }
  }

  // 5. 무료 행사 우대
  if (event.isFree) {
    score += 10;
  }

  // 6. 인기도 (찜 1개 = 조회 3회). 많아도 최대 15점까지만 더해 거리·날씨를 덮지 않게 한다
  const favorites = options.popularity?.favorites ?? 0;
  const pop = favorites * 3 + (options.popularity?.views ?? 0);
  if (pop > 0) score += Math.min(15, Math.round(Math.log2(1 + pop) * 4));
  const popularPart = favorites >= 2 && !interestMatched ? ` · 찜 ${favorites}명` : '';

  // 추천 사유 조합
  // - 카테고리 '기타'는 문장에 포함하지 않음
  // - 거리는 km 소수 첫째 자리 표시
  const categoryLabel = event.category !== '기타' ? event.category : '';
  // 좌표가 없어 시청 좌표로 대체된 행사는 거리를 표시하지 않는다
  const distancePart = !isFallbackLocation && hasRealCoords(event) ? ` (${distanceLabel})` : '';

  let finalReason: string;
  if (reasonParts.length > 0) {
    const weatherPart = reasonParts[0];
    if (interestMatched) {
      finalReason = `${weatherPart} ${categoryLabel || '행사'} · 관심사(${interestMatched}) 일치${distancePart}`;
    } else {
      finalReason = categoryLabel
        ? `${weatherPart} ${categoryLabel}${distancePart}`
        : `${weatherPart} 행사${distancePart}`;
    }
  } else if (interestMatched) {
    finalReason = categoryLabel
      ? `관심사(${interestMatched}) 일치 ${categoryLabel}${distancePart}`
      : `관심사(${interestMatched}) 일치 행사${distancePart}`;
  } else if (days <= 0) {
    finalReason = categoryLabel
      ? `지금 진행 중인 ${categoryLabel}${distancePart}`
      : `지금 진행 중인 행사${distancePart}`;
  } else {
    finalReason = categoryLabel
      ? `무료로 즐기는 ${categoryLabel}${distancePart}`
      : `무료로 즐기는 행사${distancePart}`;
  }

  return { score, reason: finalReason + popularPart };
}

/**
 * 다양성 필터: 상위 점수 행사에서
 * - 같은 자치구가 3개 모두 차지하지 않도록
 * - 카테고리도 가능하면 섞어서 Top 3를 구성
 * - 진행 중인 행사가 3개 이상이면 먼 미래 행사(시작일 7일 초과)를 제외
 */
export function applyDiversityFilter(
  scored: RecommendEvent[],
  todayStr: string
): RecommendEvent[] {
  const ongoingCount = scored.filter((e) => isOngoing(e, todayStr)).length;
  let pool = scored;

  // 진행 중인 행사가 3개 이상이면 7일 초과 미래 행사 제외
  if (ongoingCount >= 3) {
    const filtered = scored.filter((e) => daysUntilStart(e, todayStr) <= 7);
    // 풀이 비지 않는 경우에만 적용
    if (filtered.length > 0) {
      pool = filtered;
    }
  }

  const result: RecommendEvent[] = [];
  const usedDistricts = new Map<string, number>(); // district → count
  const usedCategories = new Map<string, number>(); // category → count
  const overflow: RecommendEvent[] = [];

  for (const event of pool) {
    if (result.length >= 3) break;

    const distCount = usedDistricts.get(event.district) || 0;
    const catCount = usedCategories.get(event.category) || 0;

    // 같은 자치구가 이미 2개 채워진 경우 overflow로
    if (distCount >= 2) {
      overflow.push(event);
      continue;
    }
    // 같은 카테고리가 이미 2개이고 결과가 1개 이상이면 overflow로 (다양성 우선)
    if (catCount >= 2 && result.length >= 1) {
      overflow.push(event);
      continue;
    }

    result.push(event);
    usedDistricts.set(event.district, distCount + 1);
    usedCategories.set(event.category, catCount + 1);
  }

  // 3개가 안 채워졌으면 overflow에서 보충
  for (const event of overflow) {
    if (result.length >= 3) break;
    result.push(event);
  }

  return result;
}

/**
 * 추천 행사 상위 3개 및 메타 정보 반환
 */
export function recommendEvents(
  events: Event[],
  options: RecommendOptions
): RecommendResult {
  const isFallbackLocation = options.lat === undefined || options.lng === undefined;
  const userLat = options.lat !== undefined ? options.lat : SEOUL_CITY_HALL.lat;
  const userLng = options.lng !== undefined ? options.lng : SEOUL_CITY_HALL.lng;
  const interests = options.interests || [];
  const todayStr = getKSTDateTime().dateString;

  const scoredEvents: RecommendEvent[] = [];

  for (const event of events) {
    const { score, reason } = calculateEventRecommendScore(event, {
      weatherCondition: options.weather.condition,
      userLat,
      userLng,
      interests,
      isFallbackLocation,
      todayStr,
      popularity: options.popularity?.get(event.id),
    });

    scoredEvents.push({
      ...event,
      score,
      recommendReason: reason,
    });
  }

  // 점수 높은 순 정렬 후 다양성 필터 적용
  scoredEvents.sort((a, b) => b.score - a.score);
  const top3 = applyDiversityFilter(scoredEvents, todayStr);

  return {
    events: top3,
    meta: {
      weatherCondition: options.weather.condition,
      temp: options.weather.temp,
      baseLocation: {
        lat: userLat,
        lng: userLng,
        isFallback: isFallbackLocation,
        fallbackReason: isFallbackLocation
          ? '위치를 켜면 더 정확한 맞춤 행사를 추천받을 수 있어요.'
          : undefined,
      },
      matchedInterests: interests,
    },
  };
}
