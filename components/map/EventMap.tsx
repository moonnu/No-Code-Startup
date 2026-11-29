'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { Event } from '@/lib/types';
import { Skeleton } from '@/components/common/Skeleton';

export interface EventMapProps {
  events: Event[];
  userLat?: number;
  userLng?: number;
  selectedEventId?: string | null;
  onSelectEvent?: (event: Event) => void;
  className?: string;
  center?: { lat: number; lng: number };
  zoom?: number;
  /** 확대/축소 버튼 표시 (모바일 전체 화면 지도에서는 끔) */
  showZoomControl?: boolean;
  /** key가 바뀔 때마다 지도를 이 좌표로 이동 (예: 내 위치 버튼) */
  focus?: { lat: number; lng: number; zoom?: number; key: number } | null;
}

const LeafletMapInner = dynamic(() => import('./LeafletMapInner'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full min-h-[300px] flex items-center justify-center bg-surface rounded-2xl">
      <div className="flex flex-col items-center gap-2">
        <Skeleton className="w-12 h-12 rounded-full" />
        <span className="text-xs text-ink-500 font-medium">지도를 불러오는 중...</span>
      </div>
    </div>
  ),
});

/**
 * 교체 가능한 지도 컴포넌트 (추후 카카오/네이버 지도 전환 가능)
 */
export function EventMap(props: EventMapProps) {
  return <LeafletMapInner {...props} />;
}
