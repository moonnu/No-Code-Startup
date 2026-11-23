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
}

const LeafletMapInner = dynamic(() => import('./LeafletMapInner'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full min-h-[300px] flex items-center justify-center bg-slate-100 rounded-2xl">
      <div className="flex flex-col items-center gap-2">
        <Skeleton className="w-12 h-12 rounded-full" />
        <span className="text-xs text-slate-500 font-medium">지도를 불러오는 중...</span>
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
