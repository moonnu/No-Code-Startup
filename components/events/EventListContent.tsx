'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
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
import { AppHeader } from '@/components/layout/AppHeader';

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
  const sortParam = (searchParams.get('sort') as EventSortType) || 'distance';
  const viewParam = (searchParams.get('view') as 'list' | 'map') || initialViewMode;

  const [viewMode, setViewMode] = useState<'list' | 'map'>(viewParam);
  const [searchInput, setSearchInput] = useState(keywordParam);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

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
      sortParam,
      userLat,
      userLng,
    ]
  );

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

  // 필터 완화 핸들러 (0건일 때)
  const handleRelaxFilter = (type: 'date' | 'fee') => {
    if (type === 'fee') {
      updateQueryParams({ free: 'all' });
    } else if (type === 'date') {
      updateQueryParams({ startDate: null, endDate: null });
    }
  };

  return (
    <div className="flex flex-col flex-1 pb-6">
      <AppHeader
        title="행사 찾기"
        rightAction={
          <button
            type="button"
            onClick={() => setViewMode((m) => (m === 'list' ? 'map' : 'list'))}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-xl transition-colors"
          >
            {viewMode === 'list' ? '🗺️ 지도' : '📋 목록'}
          </button>
        }
      />

      {/* 상단 검색바 & 최근 검색어 & 필터바 */}
      <div className="p-4 bg-white border-b border-slate-100 space-y-2.5 sticky top-14 z-30">
        <form onSubmit={handleSearchSubmit} className="relative flex items-center">
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="행사명, 장소, 키워드 검색"
            className="w-full min-h-[44px] pl-10 pr-12 rounded-2xl bg-slate-100 border border-transparent focus:border-indigo-400 focus:bg-white text-xs sm:text-sm text-slate-800 focus:outline-none transition-all"
          />
          <span className="absolute left-3.5 text-slate-400 text-sm">🔍</span>
          {searchInput && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                updateQueryParams({ keyword: null });
              }}
              className="absolute right-12 text-slate-400 hover:text-slate-600 p-1"
            >
              ✕
            </button>
          )}
          <button
            type="submit"
            className="absolute right-2 px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition-colors min-h-[32px]"
          >
            검색
          </button>
        </form>

        <RecentSearches onSelect={handleSelectRecent} />

        {/* 필터 버튼 및 활성 칩들 */}
        <div className="flex items-center gap-2 overflow-x-auto py-1 scrollbar-none">
          <button
            type="button"
            onClick={() => setIsFilterOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 shrink-0 min-h-[36px]"
          >
            <span>⚙️ 필터</span>
            {activeChips.length > 0 && (
              <span className="w-4 h-4 rounded-full bg-indigo-600 text-white text-[10px] flex items-center justify-center">
                {activeChips.length}
              </span>
            )}
          </button>

          {activeChips.map((chip) => (
            <Chip key={chip.key} label={chip.label} onRemove={chip.onRemove} active={true} />
          ))}
        </div>
      </div>

      {/* 정렬 바 및 결과 개수 */}
      <div className="px-4 py-2 flex items-center justify-between text-xs text-slate-500">
        <div>
          총 <span className="font-bold text-slate-900">{totalCount}</span>개의 행사
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => updateQueryParams({ sort: 'distance' })}
            className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
              sortParam === 'distance'
                ? 'bg-slate-900 text-white font-bold'
                : 'text-slate-600 hover:bg-slate-200/60'
            }`}
          >
            거리순
          </button>
          <button
            type="button"
            onClick={() => updateQueryParams({ sort: 'popular' })}
            className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
              sortParam === 'popular'
                ? 'bg-slate-900 text-white font-bold'
                : 'text-slate-600 hover:bg-slate-200/60'
            }`}
          >
            인기순
          </button>
          <button
            type="button"
            disabled={!ratingAvailable}
            onClick={() => updateQueryParams({ sort: 'rating' })}
            title={!ratingAvailable ? '별점 데이터가 아직 없습니다' : ''}
            className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
              sortParam === 'rating'
                ? 'bg-slate-900 text-white font-bold'
                : !ratingAvailable
                ? 'text-slate-300 cursor-not-allowed'
                : 'text-slate-600 hover:bg-slate-200/60'
            }`}
          >
            별점순 {!ratingAvailable && <span className="text-[10px]">(준비중)</span>}
          </button>
        </div>
      </div>

      {/* 컨텐츠 영역: 목록 또는 지도 */}
      {viewMode === 'map' ? (
        <div className="relative flex-1 w-full min-h-[500px]">
          <EventMap
            events={events}
            userLat={userLat}
            userLng={userLng}
            selectedEventId={selectedMapEvent?.id}
            onSelectEvent={(ev) => setSelectedMapEvent(ev)}
            className="w-full h-[calc(100vh-210px)]"
          />

          {/* 지도 하단 플로팅 미니 카드 */}
          {selectedMapEvent && (
            <div className="absolute bottom-4 left-4 right-4 z-20">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setSelectedMapEvent(null)}
                  className="absolute -top-2 -right-2 z-30 w-6 h-6 rounded-full bg-slate-900 text-white text-xs flex items-center justify-center shadow-md"
                >
                  ✕
                </button>
                <EventCard event={selectedMapEvent} showRecommendReason={false} />
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="px-4 space-y-3">
          {loading ? (
            <div className="space-y-3">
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
              description="검색어를 바꾸거나 아래 추천 방법을 시도해 보세요."
              suggestions={[
                '날짜 범위를 넓혀보세요',
                '요금 미확인 행사도 포함해보세요',
                '전체 자치구로 검색해보세요',
              ]}
              onSelectSuggestion={(sug) => {
                if (sug.includes('날짜')) handleRelaxFilter('date');
                if (sug.includes('요금')) handleRelaxFilter('fee');
                if (sug.includes('자치구')) updateQueryParams({ district: null });
              }}
            />
          ) : (
            <>
              {events.map((event) => (
                <EventCard key={event.id} event={event} showRecommendReason={false} />
              ))}

              {/* 무한 스크롤 센티넬 */}
              <div ref={observerTargetRef} className="py-2 flex justify-center">
                {loadingMore && <EventCardSkeleton />}
                {!loadingMore && page >= totalPages && events.length > 0 && (
                  <span className="text-xs text-slate-400 py-3">모든 행사를 불러왔어요 ✨</span>
                )}
              </div>
            </>
          )}
        </div>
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
        }}
        onApply={handleApplyFilter}
      />
    </div>
  );
}
