export type EventSource = 'seoul' | 'seoul_reservation' | 'kcisa' | 'kopis';
export type EventCategory = '전시' | '공연' | '축제' | '교육' | '체험' | '기타';
export type PriceType = 'free' | 'paid' | 'unknown';

export interface Event {
  id: string; // source + 원본ID (예: seoul_160198, seoul_reservation_S261020095302613204, kcisa_366683, kopis_PF307216)
  source: EventSource;
  title: string;
  category: EventCategory;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  venue: string;
  district: string; // 서울시 자치구 (예: '종로구', '서초구' 등)
  lat: number; // 위도 (37.4 ~ 37.7)
  lng: number; // 경도 (126.7 ~ 127.2)
  targetAge?: string;
  priceType: PriceType;
  priceText?: string;
  isFree: boolean;
  originalUrl?: string;
  reservationUrl?: string;
  imageUrl?: string;
  description?: string;
}

export type WeatherCondition = 'sunny' | 'rain' | 'cold' | 'hot';

export interface WeatherInfo {
  condition: WeatherCondition;
  temp: number; // 기온 (℃)
  rainfall: number; // 강수량 (mm)
  humidity: number; // 습도 (%)
  pty: number; // 강수형태 코드 (0: 없음, 1: 비, 2: 비/눈, 3: 눈, 4: 소나기 등)
  skyText: string; // 하늘상태 설명
  isRainOrSnow: boolean;
  isCold: boolean;
  isHot: boolean;
  nx: number;
  ny: number;
  baseDate: string; // YYYYMMDD
  baseTime: string; // HHmm
}

export type NearbyCategory = 'cafe' | 'restaurant' | 'attraction' | 'culture' | 'other';

export interface NearbyPlace {
  id: string;
  title: string;
  category: NearbyCategory;
  address: string;
  lat: number;
  lng: number;
  imageUrl?: string;
  tel?: string;
  distance?: number; // 미터 또는 km
}

export interface RecommendEvent extends Event {
  score: number;
  recommendReason: string;
}

export interface RecommendResult {
  events: RecommendEvent[];
  meta: {
    weatherCondition: WeatherCondition;
    temp?: number;
    baseLocation: {
      lat: number;
      lng: number;
      isFallback: boolean;
      fallbackReason?: string;
    };
    matchedInterests: string[];
  };
}

export type EventSortType = 'distance' | 'popular' | 'rating';

export interface EventQueryParams {
  keyword?: string;
  category?: EventCategory | 'all';
  district?: string;
  free?: 'true' | 'false' | 'all';
  startDate?: string;
  endDate?: string;
  age?: string;
  /** 날씨 맞춤: indoor(비·추위에도 OK) | outdoor(맑은 날 야외) */
  place?: 'indoor' | 'outdoor';
  sort?: EventSortType;
  lat?: number;
  lng?: number;
  page?: number;
  limit?: number;
}

export interface EventListResponse {
  items: Event[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  ratingAvailable: boolean; // TODO(phase5): 별점·후기 기능 연결 전까지 false
}
