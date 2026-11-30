'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { track } from '@/lib/analytics';
import { useRouter, useSearchParams } from 'next/navigation';
import { Event, EventCategory, EventSortType } from '@/lib/types';
import { useGeolocation } from '@/hooks/useGeolocation';
import { EventCard } from '@/components/common/EventCard';
import { EventCardSkeleton } from '@/components/common/Skeleton';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { Chip } from '@/components/common/Chip';
import { EventMap } from '@/components/map/EventMap';
import { EventFilterBottomSheet, FilterValues } from './EventFilterBottomSheet';
import { RecentSearches, saveRecentSearch } from './RecentSearches';
import { AppHeader, HeaderIconButton } from '@/components/layout/AppHeader';
import { Icon } from '@/components/common/Icon';
import { EVENT_CATEGORIES } from '@/lib/constants';

interface EventListContentProps {
  initialViewMode?: 'list' | 'map';
}

export function EventListContent({ initialViewMode = 'list' }: EventListContentProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { lat: userLat, lng: userLng } = useGeolocation();

  // URL 쿼리 파라미터 파싱
  const keywordParam = searchParams.get('keyword') || '';
  const categoryParam = (searchParams.get('category') as EventCategory | 'all') || 'all';
  const districtParam = searchParams.get('district') || '';
  const freeParam = (searchParams.get('free') as 'true' | 'all') || 'true';
  const startDateParam = searchParams.get('startDate') || '';
  const endDateParam = searchParams.get('endDate') || '';
  const ageParam = searchParams.get('age') || '';
  const placeRaw = searchParams.get('place');
  const placeParam: '' | 'indoor' | 'outdoor' = placeRaw === 'indoor' || placeRaw === 'outdoor' ? placeRaw : '';
  const sortParam = (searchParams.get('sort') as EventSortType) || 'distance';
  const viewParam = (searchParams.get('view') as 'list' | 'map') || initialViewMode;

  const [viewMode, setViewMode] = useState<'list' | 'map'>(viewParam);
  const [searchInput, setSearchInput] = useState(keywordParam);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);

  // 이벤트 데이터 상태
  const [events, setEvents] = useState<Event[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [ratingAvailable, setRatingAvailable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 지도에서 선택된 이벤트
  const [selectedMapEvent, setSelectedMapEvent] = useState<Event | null>(null);

  // 무한 스크롤 감지용 ref
  const observerTargetRef = useRef<HTMLDivElement>(null);

  // 쿼리 파라미터 동기화 함수
  const updateQueryParams = useCallback(
    (newParams: Record<string, string | null | undefined>) => {
      const current = new URLSearchParams(Array.from(searchParams.entries()));
      Object.entries(newParams).forEach(([k, v]) => {
        if (!v || v === 'all') {
          current.delete(k);
        } else {
          current.set(k, v);
        }
      });
      router.push(`/events?${current.toString()}`);
    },
    [router, searchParams]
  );

  // 데이터 fetch
  const fetchEvents = useCallback(
    async (pageToFetch: number, isInitial = false) => {
      if (isInitial) {
        setLoading(true);
        setError(null);
      } else {
        setLoadingMore(true);
      }

      try {
        const query = new URLSearchParams();
        if (keywordParam) query.set('keyword', keywordParam);
        if (categoryParam && categoryParam !== 'all') query.set('category', categoryParam);
        if (districtParam) query.set('district', districtParam);
        query.set('free', freeParam);
        if (startDateParam) query.set('startDate', startDateParam);
        if (endDateParam) query.set('endDate', endDateParam);
        if (ageParam) query.set('age', ageParam);
        if (placeParam) query.set('place', placeParam);
        query.set('sort', sortParam);
        query.set('lat', String(userLat));
        query.set('lng', String(userLng));
        query.set('page', String(pageToFetch));
        query.set('limit', '10');

        const res = await fetch(`/api/events?${query.toString()}`);
        if (!res.ok) throw new Error('행사 목록을 불러오지 못했습니다.');

        const data = await res.json();
        const items: Event[] = data.items || [];

        if (isInitial) {
          setEvents(items);
        } else {
          setEvents((prev) => [...prev, ...items]);
        }

        setPage(data.page || pageToFetch);
        setTotalPages(data.totalPages || 1);
        setTotalCount(data.total || 0);
        setRatingAvailable(Boolean(data.ratingAvailable));
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : '일시적인 오류가 발생했습니다.';
        setError(msg);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [
      keywordParam,
      categoryParam,
      districtParam,
      freeParam,
      startDateParam,
      endDateParam,
      ageParam,
      placeParam,
      sortParam,
      userLat,
      userLng,
    ]
  );

  // 지표: 검색어나 필터로 찾았을 때 'search' (검색 후 상세 도달률의 분모)
  useEffect(() => {
    const active =
      keywordParam || (categoryParam && categoryParam !== 'all') || districtParam || startDateParam || endDateParam || ageParam || placeParam;
    if (!active) return;
    track('search', {
      props: {
        keyword: keywordParam || null,
        category: categoryParam !== 'all' ? categoryParam : null,
        district: districtParam || null,
        date: startDateParam || endDateParam ? `${startDateParam}~${endDateParam}` : null,
        age: ageParam || null,
        place: placeParam || null,
      },
    });
  }, [keywordParam, categoryParam, districtParam, startDateParam, endDateParam, ageParam, placeParam]);

  // 쿼리 파라미터가 변경될 때 첫 페이지 다시 로드
  useEffect(() => {
    setSearchInput(keywordParam);
    fetchEvents(1, true);
  }, [
    keywordParam,
    categoryParam,
    districtParam,
    freeParam,
    startDateParam,
    endDateParam,
    ageParam,
    placeParam,
    sortParam,
    userLat,
    userLng,
    fetchEvents,
  ]);

  // 무한 스크롤 Observer
  useEffect(() => {
    if (viewMode === 'map') return;
    if (loading || loadingMore || page >= totalPages) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          fetchEvents(page + 1, false);
        }
      },
      { threshold: 0.5 }
    );

    const currentTarget = observerTargetRef.current;
    if (currentTarget) {
      observer.observe(currentTarget);
    }

    return () => {
      if (currentTarget) observer.unobserve(currentTarget);
    };
  }, [viewMode, loading, loadingMore, page, totalPages, fetchEvents]);

  // 검색어 제출
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    saveRecentSearch(trimmed);
    updateQueryParams({ keyword: trimmed });
  };

  // 최근 검색어 클릭
  const handleSelectRecent = (kw: string) => {
    setSearchInput(kw);
    saveRecentSearch(kw);
    updateQueryParams({ keyword: kw });
  };

  // 필터 바텀시트 적용
  const handleApplyFilter = (values: FilterValues) => {
    updateQueryParams({
      free: values.free === 'all' ? 'all' : null,
      category: values.category === 'all' ? null : values.category,
      district: values.district || null,
      startDate: values.startDate || null,
      endDate: values.endDate || null,
      age: values.age || null,
      place: values.place || null,
    });
  };

  // 활성 필터 칩 목록 구성
  const activeChips: { key: string; label: string; onRemove: () => void }[] = [];
  if (freeParam === 'all') {
    activeChips.push({
      key: 'free',
      label: '요금 미확인 포함',
      onRemove: () => updateQueryParams({ free: null }),
    });
  }
  if (categoryParam && categoryParam !== 'all') {
    activeChips.push({
      key: 'category',
      label: categoryParam,
      onRemove: () => updateQueryParams({ category: null }),
    });
  }
  if (districtParam) {
    activeChips.push({
      key: 'district',
      label: districtParam,
      onRemove: () => updateQueryParams({ district: null }),
    });
  }
  if (startDateParam || endDateParam) {
    activeChips.push({
      key: 'date',
      label: `${startDateParam || '시작'}~${endDateParam || '종료'}`,
      onRemove: () => updateQueryParams({ startDate: null, endDate: null }),
    });
  }
  if (ageParam) {
    activeChips.push({
      key: 'age',
      label: ageParam,
      onRemove: () => updateQueryParams({ age: null }),
    });
  }

  if (placeParam) {
    activeChips.push({
      key: 'place',
      label: placeParam === 'indoor' ? '실내 (비·추위 OK)' : '야외 (맑은 날)',
      onRemove: () => updateQueryParams({ place: null }),
    });
  }

  // 필터 완화 핸들러 (0건일 때)
  const handleRelaxFilter = (type: 'date' | 'fee') => {
    if (type === 'fee') {
      updateQueryParams({ free: 'all' });
    } else if (type === 'date') {
      updateQueryParams({ startDate: null, endDate: null });
    }
  };

  const extraChips = activeChips.filter((c) => c.key !== 'category');
  const showRecent = searchFocused && !searchInput;

  const sortOptions: { key: EventSortType; label: string; disabled?: boolean }[] = [
    { key: 'distance', label: '거리순' },
    { key: 'popular', label: '인기순' },
    { key: 'rating', label: ratingAvailable ? '별점순' : '별점순(준비 중)', disabled: !ratingAvailable },
  ];

  return (
    <div className="flex flex-col flex-1">
      <AppHeader
        title="행사 찾기"
        large
        rightAction={
          <HeaderIconButton
            label={viewMode === 'list' ? '지도로 보기' : '목록으로 보기'}
            onClick={() => setViewMode((m) => (m === 'list' ? 'map' : 'list'))}
          >
            <Icon name={viewMode === 'list' ? 'map' : 'list'} className="w-6 h-6" />
          </HeaderIconButton>
        }
      />

      {/* 검색바 + 분야 칩 (스크롤 시 상단 고정) */}
      <div className="sticky top-below-header z-30 bg-white pt-1 pb-3 border-b border-line">
        <form onSubmit={handleSearchSubmit} className="px-4" role="search">
          <label className="relative flex items-center">
            <span className="sr-only">행사 검색</span>
            <Icon name="search" className="absolute left-3.5 w-5 h-5 text-ink-500 pointer-events-none" />
            <input
              type="search"
              enterKeyHint="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              placeholder="행사명, 장소, 키워드로 검색"
              className="w-full h-11 pl-11 pr-11 scroll-mt-[calc(var(--header-h)+var(--safe-top)+8px)] rounded-xl bg-surface text-base text-ink-900 placeholder:text-ink-500 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-brand-500 focus:bg-white [&::-webkit-search-cancel-button]:hidden"
            />
            {searchInput && (
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setSearchInput('');
                  updateQueryParams({ keyword: null });
                }}
                className="absolute right-1 w-10 h-10 flex items-center justify-center text-ink-500"
                aria-label="검색어 지우기"
              >
                <span className="w-5 h-5 rounded-full bg-ink-300 text-white flex items-center justify-center">
                  <Icon name="x" className="w-3 h-3" strokeWidth={3} />
                </span>
              </button>
            )}
          </label>
        </form>

        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none px-4 pt-3">
          <button
            type="button"
            onClick={() => setIsFilterOpen(true)}
            className={`relative shrink-0 h-9 px-3 inline-flex items-center gap-1 rounded-full text-sm font-semibold border ${
              extraChips.length > 0 ? 'border-brand-600 text-brand-700 bg-brand-50' : 'border-line text-ink-700 bg-white'
            }`}
            aria-label="상세 필터 열기"
          >
            <Icon name="sliders" className="w-4 h-4" strokeWidth={2} />
            필터
            {extraChips.length > 0 && <span className="text-[12px] font-bold">{extraChips.length}</span>}
          </button>
          <Chip
            label="전체"
            active={!categoryParam || categoryParam === 'all'}
            onClick={() => updateQueryParams({ category: null })}
          />
          {EVENT_CATEGORIES.map((cat) => (
            <Chip
              key={cat}
              label={cat}
              active={categoryParam === cat}
              onClick={() => updateQueryParams({ category: categoryParam === cat ? null : cat })}
            />
          ))}
        </div>

        {extraChips.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none px-4 pt-2">
            {extraChips.map((chip) => (
              <span
                key={chip.key}
                className="shrink-0 inline-flex items-center gap-0.5 h-8 pl-3 pr-1 rounded-full bg-brand-50 text-[13px] font-semibold text-brand-700"
              >
                {chip.label}
                <button
                  type="button"
                  onClick={chip.onRemove}
                  className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-brand-100"
                  aria-label={`${chip.label} 필터 해제`}
                >
                  <Icon name="x" className="w-3.5 h-3.5" strokeWidth={2.2} />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {showRecent ? (
        <RecentSearches onSelect={handleSelectRecent} />
      ) : (
        <>
          {/* 결과 수 + 정렬 */}
          <div className="px-5 h-12 flex items-center justify-between text-[13px]">
            <p className="text-ink-500">
              <span className="font-bold text-ink-900">{totalCount.toLocaleString()}</span>개의 행사
            </p>
            <div className="flex items-center">
              {sortOptions.map((opt, i) => (
                <React.Fragment key={opt.key}>
                  {i > 0 && <span className="w-px h-3 bg-line mx-1" aria-hidden />}
                  <button
                    type="button"
                    disabled={opt.disabled}
                    onClick={() => updateQueryParams({ sort: opt.key })}
                    aria-pressed={sortParam === opt.key}
                    className={`h-11 px-1.5 ${
                      sortParam === opt.key
                        ? 'font-bold text-ink-900'
                        : opt.disabled
                        ? 'text-ink-300 cursor-not-allowed'
                        : 'text-ink-500 hover:text-ink-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                </React.Fragment>
              ))}
            </div>
          </div>

          {viewMode === 'map' ? (
            <div className="relative flex-1 w-full">
              <EventMap
                events={events}
                userLat={userLat}
                userLng={userLng}
                selectedEventId={selectedMapEvent?.id}
                onSelectEvent={(ev) => setSelectedMapEvent(ev)}
                className="w-full h-[max(360px,calc(100dvh-230px-var(--safe-top)-var(--nav-space)))]"
              />

              {selectedMapEvent && (
                <div className="absolute bottom-4 left-3 right-3 z-20">
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setSelectedMapEvent(null)}
                      className="absolute -top-3 right-2 z-30 w-8 h-8 rounded-full bg-white text-ink-700 flex items-center justify-center shadow-md border border-line"
                      aria-label="미리보기 닫기"
                    >
                      <Icon name="x" className="w-4 h-4" strokeWidth={2.2} />
                    </button>
                    <EventCard event={selectedMapEvent} variant="floating" showRecommendReason={false} />
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="px-5">
              {loading ? (
                <div className="divide-y divide-line">
                  <EventCardSkeleton />
                  <EventCardSkeleton />
                  <EventCardSkeleton />
                </div>
              ) : error ? (
                <ErrorState
                  title="행사 목록을 불러오지 못했어요"
                  message={error}
                  onRetry={() => fetchEvents(1, true)}
                />
              ) : events.length === 0 ? (
                <EmptyState
                  title="조건에 맞는 무료 행사가 없어요"
                  description="검색어를 바꾸거나 아래 방법을 시도해 보세요."
                  suggestions={['날짜 범위 넓히기', '요금 미확인 포함', '전체 자치구로 보기']}
                  onSelectSuggestion={(sug) => {
                    if (sug.includes('날짜')) handleRelaxFilter('date');
                    if (sug.includes('요금')) handleRelaxFilter('fee');
                    if (sug.includes('자치구')) updateQueryParams({ district: null });
                  }}
                />
              ) : (
                <>
                  <div className="divide-y divide-line">
                    {events.map((event) => (
                      <EventCard key={event.id} event={event} showRecommendReason={false} />
                    ))}
                  </div>

                  {/* 무한 스크롤 센티넬 */}
                  <div ref={observerTargetRef} className="py-2 flex justify-center">
                    {loadingMore && <EventCardSkeleton />}
                    {!loadingMore && page >= totalPages && events.length > 0 && (
                      <span className="text-[13px] text-ink-500 py-4">모든 행사를 불러왔어요</span>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </>
      )}

      {/* 필터 바텀시트 */}
      <EventFilterBottomSheet
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        initialValues={{
          free: freeParam,
          category: categoryParam,
          district: districtParam,
          startDate: startDateParam,
          endDate: endDateParam,
          age: ageParam,
          place: placeParam,
        }}
        onApply={handleApplyFilter}
      />
    </div>
  );
}
