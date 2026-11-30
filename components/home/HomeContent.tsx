'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useGeolocation } from '@/hooks/useGeolocation';
import { Event, RecommendEvent, WeatherInfo } from '@/lib/types';
import { EventCard } from '@/components/common/EventCard';
import { EventCardSkeleton, FeaturedCardSkeleton, Skeleton } from '@/components/common/Skeleton';
import { ErrorState } from '@/components/common/ErrorState';
import { EmptyState } from '@/components/common/EmptyState';
import { Icon, IconName } from '@/components/common/Icon';
import { HeaderIconButton } from '@/components/layout/AppHeader';
import { LocationPickerSheet } from './LocationPickerSheet';
import { InterestPickerSheet } from './InterestPickerSheet';
import { useInterests } from '@/hooks/useInterests';
import { track } from '@/lib/analytics';
import { calculateHaversineDistance, hasRealCoords } from '@/lib/utils/geo';

/** YYYY-MM-DD (로컬 기준) */
function ymd(d: Date) {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** 이번 주말(토~일) 범위. 일요일이면 오늘 하루 */
function weekendRange() {
  const now = new Date();
  const dow = now.getDay();
  if (dow === 0) return { start: ymd(now), end: ymd(now) };
  const sat = new Date(now);
  sat.setDate(now.getDate() + ((6 - dow + 7) % 7));
  const sun = new Date(sat);
  sun.setDate(sat.getDate() + 1);
  return { start: ymd(sat), end: ymd(sun) };
}

interface Shortcut {
  label: string;
  emoji: string;
  tint: string;
  href: string;
}

function buildShortcuts(): Shortcut[] {
  const wk = weekendRange();
  return [
    { label: '전시', emoji: '🖼️', tint: 'bg-sky-50', href: '/events?category=전시' },
    { label: '공연', emoji: '🎭', tint: 'bg-rose-50', href: '/events?category=공연' },
    { label: '축제', emoji: '🎉', tint: 'bg-amber-50', href: '/events?category=축제' },
    { label: '교육', emoji: '📚', tint: 'bg-emerald-50', href: '/events?category=교육' },
    { label: '체험', emoji: '🎨', tint: 'bg-violet-50', href: '/events?category=체험' },
    { label: '이번 주말', emoji: '🗓️', tint: 'bg-orange-50', href: `/events?startDate=${wk.start}&endDate=${wk.end}` },
    { label: '주변 지도', emoji: '📍', tint: 'bg-teal-50', href: '/map' },
    { label: '전체보기', emoji: '', tint: 'bg-surface', href: '/events' },
  ];
}

interface WeatherTone {
  icon: IconName;
  tip: string;
  /** 카드 배경 */
  bg: string;
  /** 아이콘 색 */
  fg: string;
}

function weatherView(weather: WeatherInfo | null): WeatherTone {
  if (!weather) return { icon: 'sun', tip: '오늘도 무료 문화생활 어때요?', bg: 'bg-surface', fg: 'text-ink-500' };
  if (weather.pty === 3) return { icon: 'snow', tip: '눈 오는 날엔 따뜻한 실내 전시', bg: 'bg-sky-50', fg: 'text-sky-500' };
  if (weather.isRainOrSnow || weather.pty > 0)
    return { icon: 'rain', tip: '비 오는 날엔 실내 전시가 딱이에요', bg: 'bg-sky-50', fg: 'text-sky-600' };
  if (weather.isCold) return { icon: 'cloud', tip: '쌀쌀해요, 따뜻한 실내로 가요', bg: 'bg-brand-50', fg: 'text-brand-600' };
  if (/흐림|구름/.test(weather.skyText))
    return { icon: 'cloud', tip: '선선하게 나들이하기 좋아요', bg: 'bg-surface', fg: 'text-ink-500' };
  return { icon: 'sun', tip: '야외 행사 즐기기 좋은 날이에요', bg: 'bg-amber-50', fg: 'text-amber-500' };
}

function SectionTitle({ title, sub, href }: { title: string; sub?: string; href?: string }) {
  return (
    <div className="flex items-end justify-between px-5 mb-3">
      <div>
        <h2 className="text-[19px] font-bold tracking-tight text-ink-900">{title}</h2>
        {sub && <p className="text-[13px] text-ink-500 mt-0.5">{sub}</p>}
      </div>
      {href && (
        <Link href={href} className="flex items-center text-[13px] font-medium text-ink-500 hover:text-ink-900 h-11 -mr-1 pl-3">
          더보기
          <Icon name="chevron-right" className="w-4 h-4" />
        </Link>
      )}
    </div>
  );
}

export function HomeContent() {
  const { lat, lng, isFallback, fallbackReason, loading: geoLoading, label: locationLabel, manualDistrict } = useGeolocation();
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const { interests, ready: interestsReady } = useInterests();
  const [isInterestOpen, setIsInterestOpen] = useState(false);
  const interestsKey = interests.join(',');

  const [weather, setWeather] = useState<WeatherInfo | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(true);

  const [recommendedEvents, setRecommendedEvents] = useState<RecommendEvent[]>([]);
  const [recLoading, setRecLoading] = useState(true);
  const [recError, setRecError] = useState<string | null>(null);

  const [nearbyEvents, setNearbyEvents] = useState<Event[]>([]);
  const [nearbyLoading, setNearbyLoading] = useState(true);

  const [shortcuts] = useState(buildShortcuts);

  // 날씨 (실패해도 화면은 그대로)
  useEffect(() => {
    if (geoLoading) return;
    let ignore = false;
    (async () => {
      setWeatherLoading(true);
      try {
        const res = await fetch(`/api/weather?lat=${lat}&lng=${lng}`);
        if (!res.ok) throw new Error('날씨 조회 실패');
        const data = await res.json();
        if (!ignore) setWeather(data);
      } catch (err) {
        console.warn('Weather fetch warning:', err);
      } finally {
        if (!ignore) setWeatherLoading(false);
      }
    })();
    return () => {
      ignore = true;
    };
  }, [lat, lng, geoLoading]);

  // 추천 행사 3개
  const fetchRecommend = useCallback(async () => {
    setRecLoading(true);
    setRecError(null);
    try {
      const q = new URLSearchParams({ lat: String(lat), lng: String(lng) });
      if (interestsKey) q.set('interests', interestsKey);
      const res = await fetch(`/api/recommend?${q}`);
      if (!res.ok) throw new Error('추천 행사를 불러오지 못했습니다.');
      const data = await res.json();
      const list: RecommendEvent[] = data.events || [];
      setRecommendedEvents(list);
      // 지표: 추천 노출 (추천 → 상세 전환율의 분모)
      if (list.length > 0) {
        track('recommend_impression', { props: { ids: list.slice(0, 3).map((e) => e.id), interests: interestsKey || null } });
      }
    } catch (err: unknown) {
      setRecError(err instanceof Error ? err.message : '일시적인 오류가 발생했습니다.');
    } finally {
      setRecLoading(false);
    }
  }, [lat, lng, interestsKey]);

  useEffect(() => {
    if (!geoLoading && interestsReady) fetchRecommend();
  }, [geoLoading, interestsReady, fetchRecommend]);

  // 가까운 무료 행사 (실패 시 섹션만 숨김)
  useEffect(() => {
    if (geoLoading) return;
    let ignore = false;
    (async () => {
      setNearbyLoading(true);
      try {
        const res = await fetch(`/api/events?sort=distance&free=true&limit=5&page=1&lat=${lat}&lng=${lng}`);
        if (!res.ok) throw new Error('주변 행사 조회 실패');
        const data = await res.json();
        if (!ignore) setNearbyEvents(data.items || []);
      } catch (err) {
        console.warn('Nearby events warning:', err);
        if (!ignore) setNearbyEvents([]);
      } finally {
        if (!ignore) setNearbyLoading(false);
      }
    })();
    return () => {
      ignore = true;
    };
  }, [lat, lng, geoLoading]);

  const wv = weatherView(weather);
  const recommendIds = new Set(recommendedEvents.slice(0, 3).map((e) => e.id));
  const nearbyList = nearbyEvents
    .filter((e) => !recommendIds.has(e.id))
    .slice(0, 4)
    .map((e) => ({ ...e, distanceKm: hasRealCoords(e) ? calculateHaversineDistance(lat, lng, e.lat, e.lng) : undefined }));

  return (
    <div className="flex flex-col flex-1">
      {/* 헤더: 기준 위치 + 아이콘 */}
      <header className="sticky top-0 z-40 bg-white pt-safe">
        <div className="flex items-center justify-between h-[var(--header-h)] pl-4 pr-2">
        <button
          type="button"
          onClick={() => setIsPickerOpen(true)}
          className="flex items-center gap-1 min-h-11 min-w-0 -ml-1 pl-1 pr-2 rounded-xl active:bg-surface"
          aria-label={`기준 위치: ${locationLabel}. 눌러서 위치 바꾸기`}
        >
          <Icon name="map" filled className="w-5 h-5 text-ink-900 shrink-0" />
          <span className="text-[20px] font-extrabold tracking-tight text-ink-900 truncate">
            {geoLoading ? '위치 확인 중' : locationLabel}
          </span>
          <Icon name="chevron-down" className="w-5 h-5 text-ink-900 shrink-0" strokeWidth={2.2} />
        </button>
        <div className="flex items-center">
          <HeaderIconButton label="내 활동" href="/me">
            <Icon name="bell" className="w-6 h-6" />
          </HeaderIconButton>
        </div>
        </div>
      </header>

      {/* 날씨 카드 */}
      <div className={`mx-4 mt-1 flex items-center gap-3 rounded-2xl p-3 pr-4 ${wv.bg}`}>
        <span className="w-12 h-12 rounded-full bg-white flex items-center justify-center shrink-0 shadow-[0_1px_3px_rgba(17,24,39,0.06)]">
          <Icon name={wv.icon} className={`w-7 h-7 ${wv.fg}`} strokeWidth={2} />
        </span>
        {weatherLoading ? (
          <div className="flex-1 space-y-2">
            <Skeleton className="w-20 h-5 rounded-md bg-white/70" />
            <Skeleton className="w-40 h-4 rounded-md bg-white/70" />
          </div>
        ) : (
          <div className="flex-1 min-w-0">
            <p className="flex items-baseline gap-1.5">
              {weather && (
                <>
                  <span className="text-[22px] leading-none font-extrabold tracking-tight text-ink-900">
                    {Math.round(weather.temp)}°
                  </span>
                  <span className="text-[15px] font-semibold text-ink-700">{weather.skyText}</span>
                </>
              )}
            </p>
            <p className="mt-1 text-[13px] text-ink-700 truncate">{wv.tip}</p>
          </div>
        )}
        {!weatherLoading && weather && (
          <div className="shrink-0 text-right text-[12px] leading-relaxed text-ink-500">
            <p>습도 {Math.round(weather.humidity)}%</p>
            {weather.rainfall > 0 && <p>강수 {weather.rainfall}mm</p>}
          </div>
        )}
      </div>

      {/* 위치 권한 안내 (조용한 한 줄) */}
      {isFallback && !geoLoading && (
        <div className="mx-4 mt-3 flex items-center justify-between gap-3 rounded-xl bg-brand-50 pl-4 pr-1.5 py-1.5">
          <p className="text-[13px] text-brand-700 font-medium line-clamp-1">
            {fallbackReason || '위치를 켜면 더 정확해요'}
          </p>
          <button
            type="button"
            onClick={() => setIsPickerOpen(true)}
            className="shrink-0 h-9 px-3 rounded-lg bg-white text-[13px] font-bold text-brand-700"
          >
            위치 설정
          </button>
        </div>
      )}

      {/* 바로가기 그리드 */}
      <nav aria-label="분야별 바로가기" className="grid grid-cols-4 gap-y-4 px-3 pt-6 pb-2">
        {shortcuts.map((s) => (
          <Link key={s.label} href={s.href} className="flex flex-col items-center gap-1.5 active:scale-95 transition-transform">
            <span className={`w-14 h-14 rounded-2xl flex items-center justify-center text-[28px] ${s.tint}`}>
              {s.emoji ? (
                <span aria-hidden>{s.emoji}</span>
              ) : (
                <Icon name="list" className="w-6 h-6 text-ink-700" />
              )}
            </span>
            <span className="text-[13px] font-medium text-ink-900">{s.label}</span>
          </Link>
        ))}
      </nav>

      <div className="h-2 bg-surface mt-4" />

      {/* 오늘의 추천 3개 */}
      <section className="pt-6">
        <SectionTitle
          title="오늘의 추천"
          sub={interests.length > 0 ? '관심사·위치·날씨를 보고 골랐어요' : '위치·날씨를 보고 골랐어요'}
          href="/events"
        />

        {/* 관심사: 고르면 추천에 바로 반영 */}
        <div className="flex gap-2 px-5 scroll-px-5 overflow-x-auto scrollbar-none mb-3 -mt-1">
          {interests.length === 0 ? (
            <button
              type="button"
              onClick={() => setIsInterestOpen(true)}
              className="h-9 px-3.5 rounded-full border border-dashed border-brand-200 bg-brand-50 text-brand-700 text-[13px] font-semibold inline-flex items-center gap-1 shrink-0"
            >
              <Icon name="plus" className="w-4 h-4" strokeWidth={2.2} />
              관심사를 고르면 더 잘 맞춰드려요
            </button>
          ) : (
            <>
              {interests.map((it) => (
                <span
                  key={it}
                  className="h-9 px-3.5 rounded-full bg-brand-50 text-brand-700 text-[13px] font-semibold inline-flex items-center shrink-0"
                >
                  #{it}
                </span>
              ))}
              <button
                type="button"
                onClick={() => setIsInterestOpen(true)}
                aria-label="관심사 바꾸기"
                className="h-9 px-3 rounded-full border border-line text-ink-700 text-[13px] font-semibold inline-flex items-center gap-1 shrink-0"
              >
                <Icon name="pencil" className="w-3.5 h-3.5" />
                바꾸기
              </button>
            </>
          )}
        </div>

        {recLoading ? (
          <div className="flex gap-3 px-5 overflow-hidden">
            <FeaturedCardSkeleton />
            <FeaturedCardSkeleton />
          </div>
        ) : recError ? (
          <ErrorState title="추천 행사를 불러오지 못했어요" message={recError} onRetry={fetchRecommend} />
        ) : recommendedEvents.length === 0 ? (
          <EmptyState
            title="오늘 진행 중인 추천 행사가 없어요"
            description="행사 찾기에서 다른 날짜나 분야를 찾아보세요."
            actionLabel="행사 직접 찾기"
            onAction={() => (window.location.href = '/events')}
          />
        ) : (
          <div
            className="flex gap-3 px-5 scroll-px-5 overflow-x-auto snap-x snap-mandatory scrollbar-none pb-1"
            onClickCapture={(e) => {
              // 지표: 추천 카드 클릭 (추천 → 상세 전환율의 분자)
              const href = (e.target as HTMLElement).closest('a')?.getAttribute('href') || '';
              const m = href.match(/^\/events\/(.+)$/);
              if (m) track('recommend_click', { eventId: decodeURIComponent(m[1]) });
            }}
          >
            {recommendedEvents.slice(0, 3).map((event) => (
              <EventCard
                key={event.id}
                event={event}
                variant="featured"
                className="w-[264px] shrink-0 snap-start"
              />
            ))}
          </div>
        )}
      </section>

      {/* 가까운 무료 행사 */}
      {(nearbyLoading || nearbyList.length > 0) && (
        <section className="pt-9">
          <SectionTitle
            title={manualDistrict ? `${manualDistrict} 근처 무료 행사` : isFallback ? '시청 근처 무료 행사' : '가까운 무료 행사'}
            href="/events?sort=distance"
          />
          <div className="px-5 divide-y divide-line">
            {nearbyLoading ? (
              <>
                <EventCardSkeleton />
                <EventCardSkeleton />
              </>
            ) : (
              nearbyList.map((event) => <EventCard key={event.id} event={event} showRecommendReason={false} />)
            )}
          </div>
        </section>
      )}

      {/* 플로팅 버튼: 행사 찾기 */}
      <div className="fixed bottom-[calc(var(--nav-space)-4px)] left-0 right-0 z-30 flex justify-center pointer-events-none px-safe">
        <div className="w-full max-w-[430px] flex justify-end px-4">
          <Link
            href="/events"
            className="pointer-events-auto inline-flex items-center gap-1.5 h-12 pl-4 pr-5 rounded-full bg-brand-600 hover:bg-brand-700 text-white text-[15px] font-bold shadow-[0_6px_16px_rgba(79,70,229,0.35)] active:scale-95 transition-transform"
          >
            <Icon name="search" className="w-5 h-5" strokeWidth={2.2} />
            행사 찾기
          </Link>
        </div>
      </div>

      <InterestPickerSheet isOpen={isInterestOpen} onClose={() => setIsInterestOpen(false)} current={interests} />

      <LocationPickerSheet
        isOpen={isPickerOpen}
        onClose={() => setIsPickerOpen(false)}
        currentDistrict={manualDistrict}
        usingGps={!manualDistrict && !isFallback && !geoLoading}
      />
    </div>
  );
}
