'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Event } from '@/lib/types';
import { PriceBadge } from './PriceBadge';
import { Badge } from './Badge';
import { normalizeImageUrl, getDefaultPlaceholderImage } from '@/lib/utils/image';

interface EventCardProps {
  event: Event & { recommendReason?: string; distanceKm?: number };
  className?: string;
  showRecommendReason?: boolean;
}

export function EventCard({ event, className = '', showRecommendReason = true }: EventCardProps) {
  const [imgError, setImgError] = useState(false);

  const imgSrc = !imgError && event.imageUrl
    ? normalizeImageUrl(event.imageUrl)
    : getDefaultPlaceholderImage(event.category);

  // 날짜 포맷 (예: 2026.11.20 ~ 2026.12.30)
  const dateText = event.startDate === event.endDate
    ? event.startDate
    : `${event.startDate || ''} ~ ${event.endDate || ''}`.trim() || '일정 미정';

  return (
    <Link
      href={`/events/${event.id}`}
      className={`group block bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-xs hover:shadow-md transition-all active:scale-[0.99] min-h-[44px] ${className}`}
    >
      {/* 썸네일 영역 */}
      <div className="relative w-full aspect-[16/10] bg-slate-100 overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imgSrc}
          alt={event.title}
          onError={() => setImgError(true)}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          loading="lazy"
        />
        {/* 상단 칩/배지 */}
        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 flex-wrap">
          <PriceBadge priceType={event.priceType} isFree={event.isFree} priceText={event.priceText} />
          <Badge variant="indigo">{event.category}</Badge>
        </div>

        {event.district && (
          <div className="absolute top-2.5 right-2.5">
            <span className="text-[11px] font-medium bg-black/60 text-white px-2 py-0.5 rounded-full backdrop-blur-xs">
              {event.district}
            </span>
          </div>
        )}
      </div>

      {/* 컨텐츠 영역 */}
      <div className="p-4 flex flex-col justify-between">
        {/* 추천 이유 (있을 경우) */}
        {showRecommendReason && event.recommendReason && (
          <div className="mb-2 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 bg-indigo-50/80 px-2.5 py-1 rounded-lg">
            <span>✨</span>
            <span className="line-clamp-1">{event.recommendReason}</span>
          </div>
        )}

        {/* 제목 */}
        <h3 className="text-base font-bold text-slate-800 line-clamp-2 leading-snug group-hover:text-indigo-600 transition-colors mb-2">
          {event.title}
        </h3>

        {/* 세부 정보 */}
        <div className="space-y-1 text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400">📅</span>
            <span className="line-clamp-1">{dateText}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400">📍</span>
            <span className="line-clamp-1">
              {event.venue || event.district || '서울시 일대'}
              {event.distanceKm !== undefined && ` (${event.distanceKm.toFixed(1)}km)`}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
