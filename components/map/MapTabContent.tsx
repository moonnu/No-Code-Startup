'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Event } from '@/lib/types';
import { useGeolocation } from '@/hooks/useGeolocation';
import { EventMap } from './EventMap';
import { EventCard } from '@/components/common/EventCard';
import { AppHeader } from '@/components/layout/AppHeader';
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
    <div className="flex flex-col flex-1 h-screen overflow-hidden">
      <AppHeader
        title="내 주변 지도"
        rightAction={
          <Link
            href="/events"
            className="text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-xl transition-colors min-h-[36px] flex items-center"
          >
            📋 목록보기
          </Link>
        }
      />

      <div className="relative flex-1 w-full h-[calc(100vh-120px)]">
        {loading ? (
          <div className="w-full h-full flex flex-col items-center justify-center bg-slate-100">
            <Skeleton className="w-16 h-16 rounded-full mb-3" />
            <p className="text-xs text-slate-500 font-medium">내 주변 행사를 지도에 올리는 중...</p>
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

        {/* 상단 오버레이 정보 */}
        <div className="absolute top-3 left-4 right-4 z-20 pointer-events-none flex justify-center">
          <span className="pointer-events-auto bg-white/90 backdrop-blur-md px-3.5 py-1.5 rounded-full text-xs font-bold text-slate-800 shadow-md border border-slate-100">
            📍 내 주변 무료 행사 {events.length}개
          </span>
        </div>

        {/* 하단 미니 카드 팝업 */}
        {selectedEvent && (
          <div className="absolute bottom-4 left-4 right-4 z-20 animate-in slide-in-from-bottom duration-200">
            <div className="relative">
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                className="absolute -top-2 -right-2 z-30 w-7 h-7 rounded-full bg-slate-900 text-white text-xs flex items-center justify-center shadow-lg border-2 border-white"
                aria-label="닫기"
              >
                ✕
              </button>
              <EventCard event={selectedEvent} showRecommendReason={false} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
