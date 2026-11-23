'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useGeolocation } from '@/hooks/useGeolocation';
import { RecommendEvent, WeatherInfo } from '@/lib/types';
import { EventCard } from '@/components/common/EventCard';
import { EventCardSkeleton } from '@/components/common/Skeleton';
import { ErrorState } from '@/components/common/ErrorState';
import { EmptyState } from '@/components/common/EmptyState';
import { AppHeader } from '@/components/layout/AppHeader';

export function HomeContent() {
  const { lat, lng, isFallback, fallbackReason, loading: geoLoading, retry: retryGeo } = useGeolocation();

  const [weather, setWeather] = useState<WeatherInfo | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(true);

  const [recommendedEvents, setRecommendedEvents] = useState<RecommendEvent[]>([]);
  const [recLoading, setRecLoading] = useState(true);
  const [recError, setRecError] = useState<string | null>(null);

  // 날씨 호출 (실패해도 에러화면 띄우지 않고 추천만 보여줌)
  useEffect(() => {
    let ignore = false;
    async function fetchWeather() {
      setWeatherLoading(true);
      try {
        const res = await fetch(`/api/weather?lat=${lat}&lng=${lng}`);
        if (!res.ok) throw new Error('날씨 조회 실패');
        const data = await res.json();
        if (!ignore) {
          setWeather(data);
        }
      } catch (err) {
        console.warn('Weather fetch warning:', err);
      } finally {
        if (!ignore) setWeatherLoading(false);
      }
    }

    if (!geoLoading) {
      fetchWeather();
    }

    return () => {
      ignore = true;
    };
  }, [lat, lng, geoLoading]);

  // 추천 행사 호출
  const fetchRecommend = async () => {
    setRecLoading(true);
    setRecError(null);
    try {
      const res = await fetch(`/api/recommend?lat=${lat}&lng=${lng}`);
      if (!res.ok) throw new Error('추천 행사를 불러오지 못했습니다.');
      const data = await res.json();
      setRecommendedEvents(data.events || []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '일시적인 오류가 발생했습니다.';
      setRecError(msg);
    } finally {
      setRecLoading(false);
    }
  };

  useEffect(() => {
    if (!geoLoading) {
      fetchRecommend();
    }
  }, [lat, lng, geoLoading]);

  // 날씨별 아이콘 및 추천 한마디
  const getWeatherCommentary = () => {
    if (!weather) {
      return {
        text: '오늘 뭐 할지 고민될 땐 무료 문화생활!',
        icon: '✨',
      };
    }

    if (weather.isRainOrSnow || weather.pty > 0) {
      return {
        text: '비나 눈이 와요. 실내 전시나 박물관을 추천해요 🏛️',
        icon: '☔',
      };
    }
    if (weather.isCold) {
      return {
        text: '날씨가 쌀쌀해요. 따뜻한 실내 문화공간 어때요? 🧣',
        icon: '❄️',
      };
    }
    return {
      text: '문화생활 즐기기 좋은 날씨예요! 🌿',
      icon: '☀️',
    };
  };

  const weatherComment = getWeatherCommentary();

  return (
    <div className="flex flex-col flex-1 pb-6">
      <AppHeader />

      <div className="px-4 pt-3 pb-2 space-y-3">
        {/* 날씨 배너 */}
        <div className="bg-gradient-to-br from-indigo-500 to-indigo-700 text-white p-4 rounded-2xl shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-indigo-100 uppercase tracking-wider">
              오늘의 날씨 & 큐레이션
            </span>
            <span className="text-xl">{weatherComment.icon}</span>
          </div>

          <div className="space-y-1">
            <div className="text-lg font-black tracking-tight flex items-center gap-2">
              {weatherLoading ? (
                <span className="text-sm font-normal text-indigo-200">날씨 확인 중...</span>
              ) : weather ? (
                <span>
                  지금 서울 {Math.round(weather.temp)}℃ · {weather.skyText}
                </span>
              ) : (
                <span>지금 서울</span>
              )}
            </div>
            <p className="text-xs text-indigo-100 font-medium">
              {weatherComment.text}
            </p>
          </div>
        </div>

        {/* 위치 권한/폴백 배너 */}
        {isFallback && (
          <div className="bg-amber-50 border border-amber-200/80 rounded-xl p-3 flex items-start justify-between gap-2 text-xs">
            <div className="flex items-start gap-2">
              <span className="text-amber-600 mt-0.5">📍</span>
              <div>
                <p className="font-semibold text-amber-900">
                  {fallbackReason || '위치를 켜면 더 정확해요'}
                </p>
                <p className="text-amber-700 text-[11px] mt-0.5">
                  내 위치를 허용하면 가장 가까운 행사를 먼저 보여드려요.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={retryGeo}
              className="text-[11px] font-bold text-amber-800 bg-amber-200/60 hover:bg-amber-200 px-2.5 py-1.5 rounded-lg shrink-0 transition-colors"
            >
              위치 켜기
            </button>
          </div>
        )}

        {/* 직접 검색하기 바로가기 CTA 버튼 */}
        <Link
          href="/events"
          className="flex items-center justify-between bg-white border border-slate-200 hover:border-indigo-400 p-3.5 rounded-2xl shadow-xs text-slate-700 hover:text-indigo-600 transition-all min-h-[50px] group"
        >
          <div className="flex items-center gap-2.5">
            <span className="text-indigo-600 text-lg">🔍</span>
            <span className="text-sm font-bold text-slate-800 group-hover:text-indigo-600">
              어떤 무료 행사를 찾고 계신가요?
            </span>
          </div>
          <span className="text-xs font-semibold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg">
            직접 검색
          </span>
        </Link>
      </div>

      {/* 오늘의 추천 행사 3개 섹션 */}
      <section className="px-4 mt-3 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
              <span>오늘의 추천 행사</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 font-semibold">
                TOP 3
              </span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              현재 위치와 날씨를 종합 분석해 골랐어요
            </p>
          </div>
          <Link
            href="/events"
            className="text-xs font-semibold text-slate-500 hover:text-indigo-600 transition-colors p-1"
          >
            전체보기 →
          </Link>
        </div>

        {recLoading ? (
          <div className="space-y-3">
            <EventCardSkeleton />
            <EventCardSkeleton />
            <EventCardSkeleton />
          </div>
        ) : recError ? (
          <ErrorState
            title="추천 행사를 불러오지 못했어요"
            message={recError}
            onRetry={fetchRecommend}
          />
        ) : recommendedEvents.length === 0 ? (
          <EmptyState
            title="오늘 진행 중인 추천 행사가 없어요"
            description="직접 검색에서 다른 날짜나 분야의 행사를 찾아보세요."
            actionLabel="행사 직접 찾기"
            onAction={() => (window.location.href = '/events')}
          />
        ) : (
          <div className="space-y-3">
            {recommendedEvents.slice(0, 3).map((event) => (
              <EventCard
                key={event.id}
                event={event}
                showRecommendReason={true}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
