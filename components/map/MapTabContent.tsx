'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Event } from '@/lib/types';
import { useGeolocation } from '@/hooks/useGeolocation';
import { EventMap } from './EventMap';
import { EventCard } from '@/components/common/EventCard';
import { Icon } from '@/components/common/Icon';
import { Skeleton } from '@/components/common/Skeleton';

export function MapTabContent() {
  const { lat: userLat, lng: userLng, loading: geoLoading } = useGeolocation();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);

  useEffect(() => {
    async function loadMapEvents() {
      setLoading(true);
      try {
        const query = new URLSearchParams({
          lat: String(userLat),
          lng: String(userLng),
          limit: '100', // 지도에는 넉넉하게 100건 표시
          free: 'true',
          sort: 'distance',
        });
        const res = await fetch(`/api/events?${query.toString()}`);
        if (res.ok) {
          const data = await res.json();
          setEvents(data.items || []);
        }
      } catch (err) {
        console.warn('Map events fetch error:', err);
      } finally {
        setLoading(false);
      }
    }

    if (!geoLoading) {
      loadMapEvents();
    }
  }, [userLat, userLng, geoLoading]);

  return (
    <div className="map-under-nav relative flex-1 -mb-[var(--nav-space)] h-dvh overflow-hidden">
      {loading ? (
        <div className="w-full h-full flex flex-col items-center justify-center bg-surface">
          <Skeleton className="w-14 h-14 rounded-full mb-3 bg-line" />
          <p className="text-[13px] text-ink-500 font-medium">내 주변 행사를 지도에 올리는 중</p>
        </div>
      ) : (
        <EventMap
          events={events}
          userLat={userLat}
          userLng={userLng}
          selectedEventId={selectedEvent?.id}
          onSelectEvent={(ev) => setSelectedEvent(ev)}
          className="w-full h-full"
        />
      )}

      {/* 상단 플로팅 검색바 + 개수 */}
      <div className="absolute top-[calc(var(--safe-top)+12px)] left-3 right-3 z-20 space-y-2">
        <Link
          href="/events"
          className="flex items-center gap-2.5 h-12 px-4 rounded-2xl bg-white shadow-[0_4px_16px_rgba(17,24,39,0.12)] text-[15px] text-ink-500"
        >
          <Icon name="search" className="w-5 h-5 text-ink-700" />
          행사명, 장소로 검색
        </Link>
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-white shadow-[0_2px_10px_rgba(17,24,39,0.12)] text-[13px] font-bold text-ink-900">
            <Icon name="map" filled className="w-4 h-4 text-brand-600" />
            주변 무료 행사 {events.length}개
          </span>
          <Link
            href="/events"
            className="inline-flex items-center gap-1 h-9 px-3.5 rounded-full bg-white shadow-[0_2px_10px_rgba(17,24,39,0.12)] text-[13px] font-semibold text-ink-700"
          >
            <Icon name="list" className="w-4 h-4" />
            목록
          </Link>
        </div>
      </div>

      {/* 하단 미니 카드 (탭 바 위) */}
      {selectedEvent && (
        <div className="absolute bottom-[calc(var(--nav-space)+4px)] left-3 right-3 z-20">
          <div className="relative">
            <button
              type="button"
              onClick={() => setSelectedEvent(null)}
              className="absolute -top-3 right-2 z-30 w-8 h-8 rounded-full bg-white text-ink-700 flex items-center justify-center shadow-md border border-line"
              aria-label="미리보기 닫기"
            >
              <Icon name="x" className="w-4 h-4" strokeWidth={2.2} />
            </button>
            <EventCard event={selectedEvent} variant="floating" showRecommendReason={false} />
          </div>
        </div>
      )}
    </div>
  );
}
