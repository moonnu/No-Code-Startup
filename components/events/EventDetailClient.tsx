'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Event, NearbyPlace, WeatherInfo } from '@/lib/types';
import { PriceBadge } from '@/components/common/PriceBadge';
import { Badge } from '@/components/common/Badge';
import { EventMap } from '@/components/map/EventMap';
import { EventCard, formatEventPeriod, daysLeft } from '@/components/common/EventCard';
import { Icon, IconName } from '@/components/common/Icon';
import { Skeleton } from '@/components/common/Skeleton';
import { useToast } from '@/components/common/Toast';
import { useAuth } from '@/components/auth/AuthContext';
import { ReviewBottomSheet } from './ReviewBottomSheet';
import { BottomSheet } from '@/components/common/BottomSheet';
import { saveApplication } from '@/lib/applyStore';
import { CongestionSection } from './CongestionSection';
import { track } from '@/lib/analytics';
import { hasRealCoords } from '@/lib/utils/geo';
import { createClient } from '@/lib/supabase/client';
import { normalizeImageUrl, getDefaultPlaceholderImage } from '@/lib/utils/image';
import { AppHeader, HeaderIconButton } from '@/components/layout/AppHeader';
import {
  isDemoSession,
  isDemoFavorite,
  addDemoFavorite,
  removeDemoFavorite,
  listDemoReviews,
  upsertDemoReview,
  deleteDemoReview,
} from '@/lib/demoStore';

interface ReviewItem {
  id: string;
  rating: number;
  content: string;
  user_id?: string;
  user_name?: string;
  /** 시연용 예시 후기 (supabase/seed/sample_reviews.sql) */
  is_sample?: boolean;
  created_at: string;
}

interface EventDetailClientProps {
  event: Event;
}

export function EventDetailClient({ event }: EventDetailClientProps) {
  const { showToast } = useToast();
  const { user, requireAuth, isConfigured } = useAuth();

  const [imgError, setImgError] = useState(false);
  const [weather, setWeather] = useState<WeatherInfo | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(true);

  const [nearbyPlaces, setNearbyPlaces] = useState<NearbyPlace[]>([]);
  const [nearbyLoading, setNearbyLoading] = useState(true);

  const [similarEvents, setSimilarEvents] = useState<Event[]>([]);
  const [similarLoading, setSimilarLoading] = useState(true);

  // 찜하기 상태
  const [isFavorite, setIsFavorite] = useState(false);
  const [favoriteLoading, setFavoriteLoading] = useState(false);

  // 후기 상태
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [reviewSort, setReviewSort] = useState<'latest' | 'rating'>('latest');
  const [isReviewSheetOpen, setIsReviewSheetOpen] = useState(false);
  const [myReview, setMyReview] = useState<ReviewItem | null>(null);

  // 1. 날씨 로드 (행사 좌표 기준)
  // 지표: 상세 열람 (매번 기록 — 추천·검색 후 도달 계산용)
  useEffect(() => {
    track('event_view', { eventId: event.id, props: { category: event.category, source: event.source } });
  }, [event.id, event.category, event.source]);

  // 조회 수 +1 (인기순·추천에 사용). 같은 탭에서 같은 행사는 한 번만 센다
  useEffect(() => {
    const key = `oneulmwohae_viewed_${event.id}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, '1');
    } catch {
      /* 저장소를 못 쓰면 그냥 센다 */
    }
    const supabase = createClient();
    if (!supabase) return;
    supabase.rpc('increment_event_view', { p_event_id: event.id }).then(({ error }) => {
      if (error) console.warn('조회 수 기록 실패:', error.message);
    });
  }, [event.id]);

  useEffect(() => {
    async function fetchWeather() {
      if (!event.lat || !event.lng) {
        setWeatherLoading(false);
        return;
      }
      try {
        const res = await fetch(`/api/weather?lat=${event.lat}&lng=${event.lng}`);
        if (res.ok) {
          const data = await res.json();
          setWeather(data);
        }
      } catch (err) {
        console.warn('Weather fetch failed:', err);
      } finally {
        setWeatherLoading(false);
      }
    }
    fetchWeather();
  }, [event.lat, event.lng]);

  // 2. 주변 식당/카페 로드
  useEffect(() => {
    async function fetchNearby() {
      if (!event.lat || !event.lng) {
        setNearbyLoading(false);
        return;
      }
      try {
        const res = await fetch(`/api/nearby?lat=${event.lat}&lng=${event.lng}&radius=1500`);
        if (res.ok) {
          const data = await res.json();
          setNearbyPlaces(data.places || []);
        }
      } catch (err) {
        console.warn('Nearby fetch failed:', err);
      } finally {
        setNearbyLoading(false);
      }
    }
    fetchNearby();
  }, [event.lat, event.lng]);

  // 3. 비슷한 행사 로드
  useEffect(() => {
    async function fetchSimilar() {
      try {
        const query = new URLSearchParams({
          category: event.category,
          district: event.district || '',
          limit: '4',
        });
        const res = await fetch(`/api/events?${query.toString()}`);
        if (res.ok) {
          const data = await res.json();
          const filtered = (data.items || []).filter((e: Event) => e.id !== event.id).slice(0, 3);
          setSimilarEvents(filtered);
        }
      } catch (err) {
        console.warn('Similar events fetch failed:', err);
      } finally {
        setSimilarLoading(false);
      }
    }
    fetchSimilar();
  }, [event.category, event.district, event.id]);

  // 4. 찜 상태 및 후기 조회
  const loadFavoritesAndReviews = async () => {
    // 임시 로그인(체험 모드): 이 기기에 저장된 찜·후기
    if (isDemoSession()) {
      setIsFavorite(isDemoFavorite(event.id));
      const revList = listDemoReviews(event.id);
      setReviews(revList);
      setMyReview(revList[0] || null);
      return;
    }
    if (!isConfigured) {
      setIsFavorite(false);
      setReviews([]);
      setMyReview(null);
      return;
    }

    try {
      // 찜 상태 확인
      if (user) {
        const favRes = await fetch(`/api/favorites?eventId=${encodeURIComponent(event.id)}`);
        if (favRes.ok) {
          const favData = await favRes.json();
          setIsFavorite(Boolean(favData.isFavorite));
        }
      }

      // 후기 목록 조회
      const revRes = await fetch(`/api/reviews?eventId=${encodeURIComponent(event.id)}`);
      if (revRes.ok) {
        const revData = await revRes.json();
        const revList: ReviewItem[] = revData.reviews || [];
        setReviews(revList);
        if (user) {
          const mine = revList.find((r) => r.user_id === user.id);
          setMyReview(mine || null);
        }
      }
    } catch (e) {
      console.warn('Load favorites/reviews error:', e);
    }
  };

  useEffect(() => {
    loadFavoritesAndReviews();
  }, [event.id, user, isConfigured]);

  // 찜·후기와 함께 저장하는 행사 요약
  const eventSnapshot = {
    title: event.title,
    imageUrl: event.imageUrl,
    startDate: event.startDate,
    endDate: event.endDate,
    venue: event.venue,
    district: event.district,
    category: event.category,
    isFree: event.isFree,
    priceType: event.priceType,
  };

  // 찜하기 토글 핸들러 (낙관적 업데이트)
  const handleToggleFavorite = () => {
    requireAuth(async () => {
      const nextState = !isFavorite;
      setIsFavorite(nextState);
      setFavoriteLoading(true);

      try {
        if (isDemoSession()) {
          if (nextState) track('favorite_add', { eventId: event.id, props: { demo: true } });
          if (nextState) addDemoFavorite(event.id, eventSnapshot);
          else removeDemoFavorite(event.id);
          showToast(nextState ? '찜 목록에 저장했어요' : '찜 목록에서 삭제되었어요', 'success');
          return;
        }
        const res = await fetch('/api/favorites', {
          method: nextState ? 'POST' : 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            eventId: event.id,
            snapshot: {
              title: event.title,
              imageUrl: event.imageUrl,
              startDate: event.startDate,
              endDate: event.endDate,
              venue: event.venue,
              district: event.district,
              category: event.category,
              isFree: event.isFree,
              priceType: event.priceType,
            },
          }),
        });

        if (!res.ok) throw new Error('찜 상태 업데이트 실패');
        if (nextState) track('favorite_add', { eventId: event.id });
        showToast(nextState ? '찜 목록에 저장했어요' : '찜 목록에서 삭제되었어요', 'success');
      } catch {
        setIsFavorite(!nextState); // 롤백
        showToast('찜 처리에 실패했어요. 다시 시도해 주세요', 'error');
      } finally {
        setFavoriteLoading(false);
      }
    }, { actionName: 'favorite', eventId: event.id });
  };

  // 공유하기 핸들러
  const handleShare = async () => {
    try {
      if (typeof window !== 'undefined') {
        await navigator.clipboard.writeText(window.location.href);
        showToast('링크를 복사했어요', 'success');
        track('share', { eventId: event.id });
      }
    } catch {
      showToast('링크 복사에 실패했어요', 'error');
    }
  };

  // 후기 등록/수정 핸들러
  const handleSubmitReview = (rating: number, content: string) => {
    requireAuth(async () => {
      try {
        if (isDemoSession()) {
          upsertDemoReview(event.id, rating, content, eventSnapshot);
          showToast('후기를 등록했어요', 'success');
          track('review_submit', { eventId: event.id, props: { rating, demo: true } });
          loadFavoritesAndReviews();
          return;
        }
        const res = await fetch('/api/reviews', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            eventId: event.id,
            rating,
            content,
            snapshot: {
              title: event.title,
              imageUrl: event.imageUrl,
              startDate: event.startDate,
              endDate: event.endDate,
              venue: event.venue,
              district: event.district,
              category: event.category,
              isFree: event.isFree,
            },
          }),
        });

        if (!res.ok) throw new Error('후기 저장 실패');
        showToast('후기를 등록했어요', 'success');
        track('review_submit', { eventId: event.id, props: { rating } });
        loadFavoritesAndReviews();
      } catch {
        showToast('후기 등록에 실패했어요', 'error');
      }
    }, { actionName: 'review', eventId: event.id });
  };

  // 후기 삭제 핸들러
  const handleDeleteReview = async (reviewId: string) => {
    if (!confirm('후기를 삭제하시겠습니까?')) return;
    try {
      if (isDemoSession()) {
        deleteDemoReview(reviewId);
        showToast('후기가 삭제되었어요', 'info');
        loadFavoritesAndReviews();
        return;
      }
      const res = await fetch(`/api/reviews?id=${reviewId}`, { method: 'DELETE' });
      if (res.ok) {
        showToast('후기가 삭제되었어요', 'info');
        loadFavoritesAndReviews();
      }
    } catch {
      showToast('삭제 실패', 'error');
    }
  };

  // 신청하기 링크 (예약 링크가 없으면 원문 보기 — 열람은 로그인 없이)
  const targetApplyUrl = event.reservationUrl || event.originalUrl;

  // 신청하기: 로그인 확인 → 내 활동에 기록 → 신청 페이지 열기
  // 로그인 직후에는 브라우저가 새 창 열기를 막을 수 있어 이동 버튼이 있는 안내 시트를 띄운다
  const [applyReadyOpen, setApplyReadyOpen] = useState(false);
  const inTapRef = useRef(false);
  const handleApply = () => {
    const url = event.reservationUrl;
    if (!url) return;
    inTapRef.current = true;
    requireAuth(() => {
      void saveApplication(event.id, url, eventSnapshot);
      track('apply_click', { eventId: event.id });
      if (inTapRef.current) {
        window.open(url, '_blank', 'noopener,noreferrer');
        showToast('신청 페이지를 열었어요. 내 활동에 기록했어요', 'success');
      } else {
        setApplyReadyOpen(true);
      }
    }, { actionName: 'apply', eventId: event.id });
    inTapRef.current = false;
  };

  const imgSrc = !imgError && event.imageUrl
    ? normalizeImageUrl(event.imageUrl)
    : getDefaultPlaceholderImage(event.category);

  // 날짜 범위 포맷
  const dateText = event.startDate === event.endDate
    ? event.startDate
    : `${event.startDate || ''} ~ ${event.endDate || ''}`.trim() || '일정 미정';

  // 평균 별점 계산
  const avgRating = reviews.length > 0
    ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1)
    : null;

  const sortedReviews = [...reviews].sort((a, b) => {
    if (reviewSort === 'rating') return b.rating - a.rating;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  const period = formatEventPeriod(event.startDate, event.endDate);
  const left = daysLeft(event.endDate);
  const openReview = () =>
    requireAuth(() => setIsReviewSheetOpen(true), { actionName: 'review', eventId: event.id });

  const infoRows: { icon: IconName; label: string; value: React.ReactNode }[] = [
    { icon: 'calendar', label: '기간', value: dateText },
    { icon: 'pin', label: '장소', value: [event.district, event.venue].filter(Boolean).join(' · ') || '상세 장소 미지정' },
    { icon: 'people', label: '대상', value: event.targetAge || '누구나' },
    {
      icon: 'ticket',
      label: '요금',
      value: (
        <span className={event.isFree || event.priceType === 'free' ? 'text-emerald-700 font-semibold' : ''}>
          {event.priceText || (event.isFree ? '무료' : '요금 미확인')}
        </span>
      ),
    },
  ];

  return (
    <div className="flex flex-col flex-1 pb-[var(--action-bar-space)]">
      {/* 대표 이미지 + 겹친 헤더 */}
      <div className="relative w-full aspect-square bg-surface overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imgSrc} alt={event.title} onError={() => setImgError(true)} className="w-full h-full object-cover" />
        <div className="absolute inset-x-0 top-0 h-[calc(7rem+var(--safe-top))] bg-gradient-to-b from-black/45 to-transparent pointer-events-none" />
        <div className="absolute inset-x-0 top-0">
          <AppHeader
            showBack
            transparent
            rightAction={
              <>
                <HeaderIconButton label="홈으로" href="/" overlay>
                  <Icon name="home" className="w-6 h-6" />
                </HeaderIconButton>
                <HeaderIconButton label="공유하기" onClick={handleShare} overlay>
                  <Icon name="share" className="w-6 h-6" />
                </HeaderIconButton>
              </>
            }
          />
        </div>
      </div>

      {/* 신청 안내 띠 */}
      {event.reservationUrl && (
        <button
          type="button"
          onClick={handleApply}
          className="w-full flex items-center justify-between gap-2 px-5 h-12 bg-brand-50 text-brand-700 text-[14px] font-semibold"
        >
          <span className="flex items-center gap-2">
            <Icon name="ticket" className="w-5 h-5" />
            미리 신청하면 바로 입장할 수 있어요
          </span>
          <Icon name="chevron-right" className="w-5 h-5" />
        </button>
      )}

      {/* 기본 정보 */}
      <section className="px-5 pt-5 pb-6">
        <div className="flex items-center gap-1.5 mb-2.5">
          <PriceBadge priceType={event.priceType} isFree={event.isFree} priceText={event.priceText} />
          <Badge>{event.category}</Badge>
          {left !== null && left >= 0 && left <= 7 && (
            <Badge variant="rose">{left === 0 ? '오늘 마감' : `D-${left}`}</Badge>
          )}
        </div>
        <h1 className="text-[22px] font-bold leading-snug tracking-tight text-ink-900">{event.title}</h1>
        <p className="mt-1.5 text-[14px] text-ink-500">
          {event.district || '서울시'} · {period}
          {avgRating && (
            <span className="ml-1 inline-flex items-center gap-0.5 text-ink-900 font-semibold">
              · <Icon name="star" filled className="w-3.5 h-3.5 text-amber-400" /> {avgRating}
              <span className="text-ink-500 font-normal">({reviews.length})</span>
            </span>
          )}
        </p>

        <dl className="mt-5 space-y-3">
          {infoRows.map((row) => (
            <div key={row.label} className="flex items-start gap-3 text-[15px]">
              <dt className="flex items-center gap-1.5 w-16 shrink-0 text-ink-500">
                <Icon name={row.icon} className="w-[18px] h-[18px]" />
                {row.label}
              </dt>
              <dd className="flex-1 text-ink-900 break-keep">{row.value}</dd>
            </div>
          ))}
        </dl>

        {event.originalUrl && (
          <a
            href={event.originalUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="mt-5 flex items-center justify-center gap-1 h-11 rounded-xl border border-line text-[14px] font-semibold text-ink-700 hover:bg-surface"
          >
            공식 안내 페이지 보기
            <Icon name="external" className="w-4 h-4" />
          </a>
        )}
      </section>

      {event.description && (
        <>
          <Divider />
          <section className="px-5 py-6">
            <SectionHeading title="행사 소개" />
            <p className="text-[15px] text-ink-700 leading-relaxed whitespace-pre-line">{event.description}</p>
          </section>
        </>
      )}

      <Divider />

      {/* 위치 + 날씨 */}
      <section className="px-5 py-6">
        <SectionHeading title="위치" />
        <div className="w-full h-44 rounded-2xl overflow-hidden bg-surface">
          <EventMap
            events={[event]}
            center={{ lat: event.lat, lng: event.lng }}
            zoom={15}
            selectedEventId={event.id}
            className="w-full h-full"
          />
        </div>
        <p className="mt-3 text-[14px] text-ink-700">{event.venue || event.district || '서울시'}</p>
        <div className="mt-3 inline-flex items-center gap-2 h-9 px-3 rounded-full bg-surface text-[13px]">
          <Icon name={weather?.isRainOrSnow ? 'rain' : 'sun'} className="w-4 h-4 text-sky-500" />
          {weatherLoading ? (
            <span className="text-ink-500">현장 날씨 확인 중</span>
          ) : weather ? (
            <span className="text-ink-900 font-medium">
              현장 {Math.round(weather.temp)}° {weather.skyText}
              {weather.isRainOrSnow && ' · 우산 챙기세요'}
            </span>
          ) : (
            <span className="text-ink-500">날씨 정보 없음</span>
          )}
        </div>
      </section>

      <Divider />

      {/* 장소 혼잡도: 근처 서울 주요 장소의 실시간 인구 혼잡도 (근처에 없으면 섹션 숨김) */}
      <CongestionSection
        lat={hasRealCoords(event) ? event.lat : undefined}
        lng={hasRealCoords(event) ? event.lng : undefined}
        divider={<Divider />}
      />

      {/* 주변 카페·식당 + 쿠폰 */}
      <section className="py-6">
        <div className="px-5">
          <SectionHeading title="근처 갈만한 곳" sub="반경 1.5km 카페·식당" badge="제휴 쿠폰 준비 중" />
        </div>
        {/* TODO(integration): 대학생 제휴 할인 쿠폰 및 바우처 시스템 연동 지점 */}
        {nearbyLoading ? (
          <div className="flex gap-3 px-5 overflow-hidden">
            <Skeleton className="w-36 h-36 rounded-xl shrink-0" />
            <Skeleton className="w-36 h-36 rounded-xl shrink-0" />
          </div>
        ) : nearbyPlaces.length === 0 ? (
          <p className="mx-5 rounded-xl bg-surface py-6 text-center text-[13px] text-ink-500">
            반경 1.5km 안에 등록된 장소가 없어요
          </p>
        ) : (
          <div className="flex gap-3 px-5 overflow-x-auto scrollbar-none">
            {nearbyPlaces.slice(0, 6).map((place) => (
              <div key={place.id} className="w-36 shrink-0">
                <div className="relative w-36 h-36 rounded-xl overflow-hidden bg-surface">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={normalizeImageUrl(place.imageUrl) || getDefaultPlaceholderImage(place.category)}
                    alt={place.title}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                  <span className="absolute left-2 top-2 inline-flex items-center gap-0.5 leading-none px-1.5 py-1 rounded-[5px] bg-white/95 text-[11px] font-bold text-ink-500">
                    <Icon name="gift" className="w-3 h-3" />
                    쿠폰 준비 중
                  </span>
                </div>
                <h3 className="mt-2 text-[14px] font-semibold text-ink-900 line-clamp-1">{place.title}</h3>
                <p className="text-[12px] text-ink-500 line-clamp-1">
                  {place.distance ? `${place.distance.toFixed(1)}km · ` : ''}
                  {place.address}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      <Divider />

      {/* 후기 */}
      <section className="px-5 py-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-[18px] font-bold text-ink-900">
            방문 후기 <span className="text-ink-500 font-semibold">{reviews.length}</span>
          </h2>
          <button
            type="button"
            onClick={openReview}
            className="inline-flex items-center gap-1 h-9 px-3 rounded-full bg-surface text-[13px] font-semibold text-ink-900 hover:bg-line"
          >
            <Icon name="pencil" className="w-4 h-4" />
            {myReview ? '내 후기 수정' : '후기 쓰기'}
          </button>
        </div>

        {reviews.length > 0 && (
          <div className="flex items-center gap-3 mb-2 text-[13px]">
            {(['latest', 'rating'] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setReviewSort(key)}
                aria-pressed={reviewSort === key}
                className={`h-9 ${reviewSort === key ? 'font-bold text-ink-900' : 'text-ink-500'}`}
              >
                {key === 'latest' ? '최신순' : '별점순'}
              </button>
            ))}
          </div>
        )}

        {reviews.length === 0 ? (
          <div className="rounded-2xl bg-surface py-8 text-center">
            <p className="text-[14px] text-ink-500">아직 후기가 없어요</p>
            <p className="text-[14px] font-semibold text-ink-900 mt-0.5">다녀왔다면 첫 후기를 남겨주세요</p>
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {sortedReviews.map((rev) => (
              <li key={rev.id} className="py-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-8 h-8 rounded-full bg-brand-50 text-brand-700 text-[13px] font-bold flex items-center justify-center">
                      {(rev.user_name || '대')[0]}
                    </span>
                    <div>
                      <p className="flex items-center gap-1.5 text-[14px] font-semibold text-ink-900">
                        {rev.user_name || '대학생 회원'}
                        {rev.is_sample && (
                          <span className="px-1.5 py-0.5 rounded-md bg-surface text-ink-500 text-[11px] font-semibold">
                            예시 후기
                          </span>
                        )}
                      </p>
                      <p className="flex items-center gap-1 text-[12px] text-ink-500">
                        <span className="flex text-amber-400" aria-label={`별점 ${rev.rating}점`}>
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Icon key={i} name="star" filled={i < rev.rating} className="w-3 h-3" strokeWidth={1.5} />
                          ))}
                        </span>
                        {new Date(rev.created_at).toLocaleDateString('ko-KR')}
                      </p>
                    </div>
                  </div>
                  {user && rev.user_id === user.id && (
                    <button
                      type="button"
                      onClick={() => handleDeleteReview(rev.id)}
                      className="h-9 px-2 text-[13px] text-ink-500 hover:text-rose-600"
                    >
                      삭제
                    </button>
                  )}
                </div>
                <p className="mt-2 text-[15px] text-ink-700 leading-relaxed">{rev.content}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {!similarLoading && similarEvents.length > 0 && (
        <>
          <Divider />
          <section className="px-5 pt-6">
            <SectionHeading title="비슷한 무료 행사" />
            <div className="divide-y divide-line">
              {similarEvents.map((simEvent) => (
                <EventCard key={simEvent.id} event={simEvent} showRecommendReason={false} />
              ))}
            </div>
          </section>
        </>
      )}

      {/* 하단 고정 액션 바: 찜 | 후기 | 신청 */}
      <div className="fixed bottom-0 left-0 right-0 z-40 flex justify-center px-safe">
        <div className="w-full max-w-[430px] bg-white border-t border-line px-4 pt-3 pb-safe flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleFavorite}
            disabled={favoriteLoading}
            aria-pressed={isFavorite}
            aria-label={isFavorite ? '찜 해제' : '찜하기'}
            className={`w-12 h-12 shrink-0 flex items-center justify-center rounded-xl transition-colors ${
              isFavorite ? 'text-rose-500' : 'text-ink-700 hover:bg-surface'
            }`}
          >
            <Icon name="heart" filled={isFavorite} className="w-7 h-7" />
          </button>
          <span className="w-px h-8 bg-line" aria-hidden />
          <button
            type="button"
            onClick={openReview}
            className="flex-1 h-12 rounded-xl bg-surface hover:bg-line text-[16px] font-bold text-ink-900 transition-colors"
          >
            {myReview ? '후기 수정' : '후기 쓰기'}
          </button>
          {event.reservationUrl ? (
            <button
              type="button"
              onClick={handleApply}
              className="flex-1 h-12 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-[16px] font-bold flex items-center justify-center gap-1 active:scale-[0.98] transition-all"
            >
              신청하기
            </button>
          ) : targetApplyUrl ? (
            <a
              href={targetApplyUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="flex-1 h-12 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-[16px] font-bold flex items-center justify-center gap-1 active:scale-[0.98] transition-all"
            >
              원문 보기
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="flex-1 h-12 rounded-xl bg-surface text-ink-300 text-[15px] font-bold cursor-not-allowed"
            >
              신청 정보 없음
            </button>
          )}
        </div>
      </div>

      {/* 로그인 직후 신청 페이지 이동 안내 */}
      <BottomSheet isOpen={applyReadyOpen} onClose={() => setApplyReadyOpen(false)} title="신청 페이지로 이동할게요">
        <div className="space-y-4">
          <p className="text-[14px] text-ink-700 leading-relaxed">
            내 활동의 <b>신청 내역</b>에 기록했어요. 실제 신청은 예약 페이지에서 마무리해 주세요.
          </p>
          <a
            href={event.reservationUrl}
            target="_blank"
            rel="noreferrer noopener"
            onClick={() => setApplyReadyOpen(false)}
            className="w-full h-12 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-[16px] font-bold flex items-center justify-center gap-1.5"
          >
            신청 페이지 열기
            <Icon name="external" className="w-[18px] h-[18px]" />
          </a>
        </div>
      </BottomSheet>

      <ReviewBottomSheet
        isOpen={isReviewSheetOpen}
        onClose={() => setIsReviewSheetOpen(false)}
        onSubmit={handleSubmitReview}
        initialRating={myReview?.rating || 5}
        initialContent={myReview?.content || ''}
        isEditing={Boolean(myReview)}
      />
    </div>
  );
}

function Divider() {
  return <div className="h-2 bg-surface" aria-hidden />;
}

function SectionHeading({ title, sub, badge }: { title: string; sub?: string; badge?: string }) {
  return (
    <div className="flex items-start justify-between gap-2 mb-3">
      <div>
        <h2 className="text-[18px] font-bold text-ink-900">{title}</h2>
        {sub && <p className="text-[13px] text-ink-500 mt-0.5">{sub}</p>}
      </div>
      {badge && <Badge>{badge}</Badge>}
    </div>
  );
}
