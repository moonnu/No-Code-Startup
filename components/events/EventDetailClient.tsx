'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Event, NearbyPlace, WeatherInfo } from '@/lib/types';
import { PriceBadge } from '@/components/common/PriceBadge';
import { Badge } from '@/components/common/Badge';
import { EventMap } from '@/components/map/EventMap';
import { EventCard } from '@/components/common/EventCard';
import { Skeleton } from '@/components/common/Skeleton';
import { useToast } from '@/components/common/Toast';
import { useAuth } from '@/components/auth/AuthContext';
import { ReviewBottomSheet } from './ReviewBottomSheet';
import { normalizeImageUrl, getDefaultPlaceholderImage } from '@/lib/utils/image';
import { AppHeader } from '@/components/layout/AppHeader';

interface ReviewItem {
  id: string;
  rating: number;
  content: string;
  user_id?: string;
  user_name?: string;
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
    if (!isConfigured) return;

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

  // 찜하기 토글 핸들러 (낙관적 업데이트)
  const handleToggleFavorite = () => {
    requireAuth(async () => {
      const nextState = !isFavorite;
      setIsFavorite(nextState);
      setFavoriteLoading(true);

      try {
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
        showToast(nextState ? '관심 행사에 저장되었어요! ❤️' : '찜 목록에서 삭제되었어요', 'success');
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
        showToast('공유 링크가 복사됐어요! 📋', 'success');
      }
    } catch {
      showToast('링크 복사에 실패했어요', 'error');
    }
  };

  // 후기 등록/수정 핸들러
  const handleSubmitReview = (rating: number, content: string) => {
    requireAuth(async () => {
      try {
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
        showToast('후기가 등록되었어요! ⭐', 'success');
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
      const res = await fetch(`/api/reviews?id=${reviewId}`, { method: 'DELETE' });
      if (res.ok) {
        showToast('후기가 삭제되었어요', 'info');
        loadFavoritesAndReviews();
      }
    } catch {
      showToast('삭제 실패', 'error');
    }
  };

  // 신청하기 링크
  const targetApplyUrl = event.reservationUrl || event.originalUrl;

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

  return (
    <div className="flex flex-col flex-1 pb-24">
      <AppHeader
        showBack={true}
        title={event.title}
        rightAction={
          <button
            type="button"
            onClick={handleShare}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-700 hover:text-indigo-600"
            aria-label="공유하기"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
            </svg>
          </button>
        }
      />

      {/* 대표 이미지 */}
      <div className="relative w-full aspect-[4/3] bg-slate-100 overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imgSrc}
          alt={event.title}
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
        <div className="absolute top-3 left-3 flex items-center gap-1.5 flex-wrap">
          <PriceBadge priceType={event.priceType} isFree={event.isFree} priceText={event.priceText} />
          <Badge variant="indigo">{event.category}</Badge>
        </div>
      </div>

      <div className="p-4 space-y-6">
        {/* 기본 행사 정보 */}
        <section className="space-y-3">
          <div className="flex items-center gap-2 text-xs text-indigo-600 font-semibold">
            <span>📍 {event.district || '서울시'}</span>
            {avgRating && <span>• ⭐ {avgRating} ({reviews.length})</span>}
          </div>

          <h1 className="text-xl font-black text-slate-900 leading-snug">
            {event.title}
          </h1>

          <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 space-y-2 text-xs text-slate-600">
            <div className="flex items-start gap-2">
              <span className="text-slate-400 shrink-0 font-medium w-16">기간</span>
              <span className="font-semibold text-slate-800">{dateText}</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-slate-400 shrink-0 font-medium w-16">장소</span>
              <span className="font-semibold text-slate-800">{event.venue || '상세 장소 미지정'}</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-slate-400 shrink-0 font-medium w-16">관람 대상</span>
              <span>{event.targetAge || '누구나'}</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-slate-400 shrink-0 font-medium w-16">이용 요금</span>
              <span className="font-semibold text-emerald-700">
                {event.priceText || (event.isFree ? '무료' : '요금 미확인')}
              </span>
            </div>
            {event.originalUrl && (
              <div className="flex items-start gap-2 pt-1 border-t border-slate-200/60">
                <span className="text-slate-400 shrink-0 font-medium w-16">원문 안내</span>
                <a
                  href={event.originalUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="text-indigo-600 hover:underline flex items-center gap-1 font-medium"
                >
                  공식 홈페이지 바로가기 ↗
                </a>
              </div>
            )}
          </div>
        </section>

        {/* 상세 설명 */}
        {event.description && (
          <section className="space-y-2">
            <h2 className="text-sm font-bold text-slate-800">행사 소개</h2>
            <div className="text-xs text-slate-600 leading-relaxed whitespace-pre-line bg-white p-4 rounded-2xl border border-slate-100">
              {event.description}
            </div>
          </section>
        )}

        {/* 미니맵 및 실시간 날씨 */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-800">개최 위치 & 날씨</h2>
            {event.lat > 0 && (
              <span className="text-[11px] text-slate-400 font-medium">
                {event.lat.toFixed(4)}, {event.lng.toFixed(4)}
              </span>
            )}
          </div>

          {/* 지도 컴포넌트 */}
          <div className="w-full h-48 rounded-2xl overflow-hidden border border-slate-100 shadow-xs">
            <EventMap
              events={[event]}
              center={{ lat: event.lat, lng: event.lng }}
              zoom={15}
              selectedEventId={event.id}
              className="w-full h-full"
            />
          </div>

          {/* 실시간 날씨 위젯 */}
          <div className="p-3 bg-indigo-50/70 border border-indigo-100 rounded-xl flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span className="text-lg">🌤️</span>
              <div>
                <span className="font-bold text-slate-800">현장 날씨 예보: </span>
                {weatherLoading ? (
                  <span className="text-slate-400">날씨 불러오는 중...</span>
                ) : weather ? (
                  <span className="text-slate-700 font-medium">
                    {Math.round(weather.temp)}℃ ({weather.skyText})
                    {weather.isRainOrSnow && ' · 비/눈 예보 ☔'}
                  </span>
                ) : (
                  <span className="text-slate-400">날씨 정보 없음</span>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* 장소 혼잡도 (준비 중 라벨 + TODO integration) */}
        <section className="p-4 bg-white rounded-2xl border border-slate-100 space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
              <span>📊 장소 혼잡도 분석</span>
            </h2>
            <Badge variant="amber">준비 중</Badge>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            서울시 실시간 도시데이터(인구혼잡도) 연동을 준비하고 있어요.
            쾌적하게 방문할 수 있는 시간대를 곧 추천해 드릴게요!
          </p>
          {/* TODO(integration): 서울시 실시간 인구혼잡도 API 연동 지점 */}
        </section>

        {/* 주변 카페·식당 및 제휴 쿠폰 영역 */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-800">행사 주변 갈만한 곳</h2>
              <p className="text-[11px] text-slate-400">반경 1.5km 이내 맛집·카페</p>
            </div>
            <Badge variant="amber">제휴 쿠폰 준비 중</Badge>
          </div>

          {/* TODO(integration): 대학생 제휴 할인 쿠폰 및 바우처 시스템 연동 지점 */}
          {nearbyLoading ? (
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              <Skeleton className="w-36 h-28 rounded-xl shrink-0" />
              <Skeleton className="w-36 h-28 rounded-xl shrink-0" />
            </div>
          ) : nearbyPlaces.length === 0 ? (
            <div className="text-center p-4 bg-slate-50 rounded-xl text-xs text-slate-400">
              반경 1.5km 내 등록된 주변 장소가 없어요.
            </div>
          ) : (
            <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none">
              {nearbyPlaces.slice(0, 5).map((place) => (
                <div
                  key={place.id}
                  className="w-40 shrink-0 bg-white rounded-xl border border-slate-100 p-2.5 shadow-2xs space-y-1.5"
                >
                  <div className="w-full h-20 bg-slate-100 rounded-lg overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={normalizeImageUrl(place.imageUrl) || getDefaultPlaceholderImage(place.category)}
                      alt={place.title}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  </div>
                  <h4 className="text-xs font-bold text-slate-800 line-clamp-1">{place.title}</h4>
                  <p className="text-[10px] text-slate-400 line-clamp-1">{place.address}</p>
                  <div className="pt-1 flex items-center justify-between">
                    <span className="text-[10px] font-semibold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded">
                      {place.distance ? `${place.distance.toFixed(1)}km` : '인근'}
                    </span>
                    <span className="text-[10px] text-amber-700 bg-amber-50 px-1 rounded">쿠폰대기</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 후기 및 평점 섹션 */}
        <section className="space-y-3 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                <span>방문자 후기</span>
                <span className="text-indigo-600">({reviews.length})</span>
              </h2>
              {avgRating && (
                <span className="text-xs font-bold text-amber-500">
                  평균 ⭐ {avgRating}점
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => requireAuth(() => setIsReviewSheetOpen(true), { actionName: 'review', eventId: event.id })}
              className="text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-xl transition-colors min-h-[36px]"
            >
              {myReview ? '내 후기 수정' : '후기 쓰기'}
            </button>
          </div>

          {/* 후기 정렬 탭 */}
          {reviews.length > 0 && (
            <div className="flex gap-2 text-xs">
              <button
                type="button"
                onClick={() => setReviewSort('latest')}
                className={`font-semibold ${reviewSort === 'latest' ? 'text-slate-900 underline' : 'text-slate-400'}`}
              >
                최신순
              </button>
              <span className="text-slate-300">|</span>
              <button
                type="button"
                onClick={() => setReviewSort('rating')}
                className={`font-semibold ${reviewSort === 'rating' ? 'text-slate-900 underline' : 'text-slate-400'}`}
              >
                별점순
              </button>
            </div>
          )}

          {reviews.length === 0 ? (
            <div className="text-center p-6 bg-slate-50 rounded-2xl text-xs text-slate-400 space-y-1">
              <p>아직 등록된 후기가 없어요.</p>
              <p className="font-semibold text-indigo-600">첫 후기를 남겨보세요!</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {sortedReviews.map((rev) => (
                <div key={rev.id} className="p-3 bg-white rounded-xl border border-slate-100 shadow-2xs space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-slate-800">{rev.user_name || '대학생 회원'}</span>
                      <span className="text-amber-500">{'⭐'.repeat(rev.rating)}</span>
                    </div>
                    {user && rev.user_id === user.id && (
                      <button
                        type="button"
                        onClick={() => handleDeleteReview(rev.id)}
                        className="text-[11px] text-rose-500 hover:underline p-1"
                      >
                        삭제
                      </button>
                    )}
                  </div>
                  <p className="text-slate-600 leading-relaxed">{rev.content}</p>
                  <span className="text-[10px] text-slate-400 block">
                    {new Date(rev.created_at).toLocaleDateString('ko-KR')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 비슷한 추천 행사 */}
        {similarEvents.length > 0 && (
          <section className="space-y-3 pt-2 border-t border-slate-100">
            <h2 className="text-sm font-bold text-slate-800">비슷한 무료 행사</h2>
            <div className="space-y-3">
              {similarEvents.map((simEvent) => (
                <EventCard key={simEvent.id} event={simEvent} showRecommendReason={false} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* 하단 고정 액션 바 (찜하기 / 공유하기 / 후기쓰기 / 신청하기) */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-100 flex justify-center shadow-lg">
        <div className="w-full max-w-[430px] flex items-center justify-between gap-2 px-4 h-16">
          {/* 찜하기 버튼 */}
          <button
            type="button"
            onClick={handleToggleFavorite}
            disabled={favoriteLoading}
            className={`min-h-[46px] min-w-[46px] rounded-xl flex flex-col items-center justify-center border transition-all ${
              isFavorite
                ? 'bg-rose-50 border-rose-200 text-rose-600'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
            aria-label="찜하기"
          >
            <span className="text-lg leading-none">{isFavorite ? '❤️' : '🤍'}</span>
            <span className="text-[10px] font-bold mt-0.5">찜</span>
          </button>

          {/* 공유하기 버튼 */}
          <button
            type="button"
            onClick={handleShare}
            className="min-h-[46px] min-w-[46px] rounded-xl flex flex-col items-center justify-center border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition-colors"
            aria-label="공유하기"
          >
            <span className="text-base leading-none">🔗</span>
            <span className="text-[10px] font-bold mt-0.5">공유</span>
          </button>

          {/* 후기 쓰기 버튼 */}
          <button
            type="button"
            onClick={() => requireAuth(() => setIsReviewSheetOpen(true), { actionName: 'review', eventId: event.id })}
            className="min-h-[46px] px-3 rounded-xl flex items-center justify-center gap-1 border border-indigo-200 bg-indigo-50 text-indigo-700 font-bold text-xs hover:bg-indigo-100 transition-colors"
          >
            <span>⭐</span>
            <span>{myReview ? '후기수정' : '후기작성'}</span>
          </button>

          {/* 신청하기 메인 CTA */}
          {targetApplyUrl ? (
            <a
              href={targetApplyUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="flex-1 min-h-[46px] rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md flex items-center justify-center gap-1.5 transition-all active:scale-[0.98]"
            >
              <span>{event.reservationUrl ? '예약 신청하기' : '원문 확인하기'}</span>
              <span>↗</span>
            </a>
          ) : (
            <button
              type="button"
              disabled={true}
              className="flex-1 min-h-[46px] rounded-xl bg-slate-200 text-slate-400 font-bold text-xs flex items-center justify-center cursor-not-allowed"
            >
              원문에서 확인하세요
            </button>
          )}
        </div>
      </div>

      {/* 후기 작성 바텀시트 */}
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
