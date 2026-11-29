'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { BottomSheet } from '@/components/common/BottomSheet';
import { useToast } from '@/components/common/Toast';
import { calculateHaversineDistance, hasRealCoords } from '@/lib/utils/geo';
import { Event } from '@/lib/types';
import { useGeolocation } from '@/hooks/useGeolocation';
import { EventMap } from './EventMap';
import { EventCard } from '@/components/common/EventCard';
import { Icon } from '@/components/common/Icon';
import { Skeleton } from '@/components/common/Skeleton';

export function MapTabContent() {
  const {
    lat: userLat,
    lng: userLng,
    loading: geoLoading,
    isFallback,
    manualDistrict,
    label: locationLabel,
  } = useGeolocation();
  const { showToast } = useToast();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [isListOpen, setIsListOpen] = useState(false);

  // 내 위치 버튼: 실제 GPS 좌표와 지도 이동 요청
  const [myPos, setMyPos] = useState<{ lat: number; lng: number } | null>(null);
  const [focus, setFocus] = useState<{ lat: number; lng: number; zoom?: number; key: number } | null>(null);
  const [locating, setLocating] = useState(false);

  // GPS로 실제 위치를 쓰는 중일 때만 '내 위치' 점을 찍는다 (자치구 선택·시청 대체 좌표는 제외)
  const markerPos = myPos ?? (!manualDistrict && !isFallback && !geoLoading ? { lat: userLat, lng: userLng } : null);

  const handleLocate = () => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      showToast('이 브라우저는 위치 기능을 지원하지 않아요', 'error');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setMyPos(p);
        setFocus({ ...p, zoom: 15, key: Date.now() });
        setLocating(false);
      },
      () => {
        setLocating(false);
        showToast('위치 권한을 허용하면 내 위치로 이동할 수 있어요', 'error');
        setFocus({ lat: userLat, lng: userLng, zoom: 14, key: Date.now() });
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 }
    );
  };

  // 바텀시트용: 기준 위치에서 가까운 순
  const nearbyList = useMemo(
    () =>
      events
        .map((e) => ({
          ...e,
          distanceKm: hasRealCoords(e) ? calculateHaversineDistance(userLat, userLng, e.lat, e.lng) : undefined,
        }))
        .sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity)),
    [events, userLat, userLng]
  );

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
          userLat={markerPos?.lat}
          userLng={markerPos?.lng}
          center={{ lat: userLat, lng: userLng }}
          selectedEventId={selectedEvent?.id}
          onSelectEvent={(ev) => setSelectedEvent(ev)}
          showZoomControl={false}
          focus={focus}
          className="w-full h-full"
        />
      )}

      {/* 상단 플로팅 검색바 + 개수 칩 */}
      <div className="absolute top-[calc(var(--safe-top)+12px)] left-3 right-3 z-20 space-y-2">
        <Link
          href="/events"
          className="flex items-center gap-2.5 h-12 px-4 rounded-2xl bg-white shadow-[0_4px_16px_rgba(17,24,39,0.12)] text-[15px] text-ink-500"
        >
          <Icon name="search" className="w-5 h-5 text-ink-700" />
          행사명, 장소로 검색
        </Link>
        <button
          type="button"
          onClick={() => setIsListOpen(true)}
          disabled={loading}
          className="inline-flex items-center gap-1.5 h-10 pl-3.5 pr-3 rounded-full bg-white shadow-[0_2px_10px_rgba(17,24,39,0.12)] text-[14px] font-bold text-ink-900 active:scale-95 transition-transform disabled:opacity-60"
          aria-label={`가까운 무료 행사 ${events.length}개 목록 열기`}
        >
          <Icon name="map" filled className="w-4 h-4 text-brand-600" />
          가까운 무료 행사 {events.length}개
          <Icon name="chevron-down" className="w-4 h-4 text-ink-500 rotate-180" strokeWidth={2.2} />
        </button>
      </div>

      {/* 내 위치로 이동 */}
      <button
        type="button"
        onClick={handleLocate}
        aria-label="내 위치로 이동"
        className={`absolute right-3 z-20 w-12 h-12 rounded-full bg-white shadow-[0_4px_14px_rgba(17,24,39,0.16)] flex items-center justify-center transition-[bottom] duration-200 active:scale-95 ${
          myPos ? 'text-brand-600' : 'text-ink-900'
        } ${selectedEvent ? 'bottom-[calc(var(--nav-space)+132px)]' : 'bottom-[calc(var(--nav-space)+4px)]'}`}
      >
        <Icon name="locate" className={`w-6 h-6 ${locating ? 'animate-spin' : ''}`} strokeWidth={2} />
      </button>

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

      {/* 가까운 순 목록 바텀시트 */}
      <BottomSheet
        isOpen={isListOpen}
        onClose={() => setIsListOpen(false)}
        title={`${locationLabel} 가까운 순 · ${nearbyList.length}개`}
      >
        {nearbyList.length === 0 ? (
          <p className="py-10 text-center text-[14px] text-ink-500">주변에 진행 중인 무료 행사가 없어요</p>
        ) : (
          <ul className="-mt-3 divide-y divide-line">
            {nearbyList.map((ev) => (
              <li key={ev.id}>
                <EventCard event={ev} showRecommendReason={false} />
              </li>
            ))}
          </ul>
        )}
      </BottomSheet>
    </div>
  );
}
