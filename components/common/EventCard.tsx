'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Event } from '@/lib/types';
import { PriceBadge } from './PriceBadge';
import { Icon } from './Icon';
import { normalizeImageUrl, getDefaultPlaceholderImage } from '@/lib/utils/image';
import { formatDistance } from '@/lib/utils/geo';

type CardEvent = Event & { recommendReason?: string; distanceKm?: number };

interface EventCardProps {
  event: CardEvent;
  className?: string;
  showRecommendReason?: boolean;
  /**
   * list: 왼쪽 정사각 썸네일 + 오른쪽 정보 (기본, 목록용)
   * featured: 큰 썸네일 세로형 (홈 추천용)
   * floating: 지도 위에 띄우는 흰 카드
   */
  variant?: 'list' | 'featured' | 'floating';
}

/** "2026-11-20" → "11.20" */
function shortDate(d?: string) {
  if (!d) return '';
  const [, m, day] = d.split('-');
  return m && day ? `${m}.${day}` : d;
}

export function formatEventPeriod(start?: string, end?: string) {
  if (!start && !end) return '일정 미정';
  if (!end || start === end) return shortDate(start || end);
  return `${shortDate(start)} ~ ${shortDate(end)}`;
}

/** 종료일까지 남은 일수 (오늘 종료 = 0). 계산 불가 시 null */
export function daysLeft(end?: string): number | null {
  if (!end) return null;
  const endTime = new Date(`${end}T23:59:59+09:00`).getTime();
  if (Number.isNaN(endTime)) return null;
  return Math.floor((endTime - Date.now()) / 86_400_000);
}

function DeadlineTag({ end }: { end?: string }) {
  const left = daysLeft(end);
  if (left === null || left < 0 || left > 7) return null;
  return (
    <span className="inline-flex items-center leading-none px-1.5 py-1 rounded-[5px] text-[11px] font-bold bg-rose-50 text-rose-600">
      {left === 0 ? '오늘 마감' : `D-${left}`}
    </span>
  );
}

function useThumb(event: CardEvent) {
  const [imgError, setImgError] = useState(false);
  const src =
    !imgError && event.imageUrl ? normalizeImageUrl(event.imageUrl) : getDefaultPlaceholderImage(event.category);
  return { src, onError: () => setImgError(true) };
}

function MetaLine({ event }: { event: CardEvent }) {
  const place = event.venue || event.district || '서울시 일대';
  return (
    <p className="text-[13px] text-ink-500 line-clamp-1">
      {/* 거리는 장소명이 길어도 잘리지 않도록 맨 앞에 */}
      {event.distanceKm !== undefined && (
        <span className="font-semibold text-ink-700">{formatDistance(event.distanceKm)} · </span>
      )}
      {event.district && event.venue ? `${event.district} · ` : ''}
      {place}
    </p>
  );
}

export function EventCard({
  event,
  className = '',
  showRecommendReason = true,
  variant = 'list',
}: EventCardProps) {
  const { src, onError } = useThumb(event);
  const period = formatEventPeriod(event.startDate, event.endDate);

  if (variant === 'featured') {
    return (
      <Link href={`/events/${event.id}`} className={`group block select-none ${className}`}>
        <div className="relative w-full aspect-[4/3] rounded-2xl overflow-hidden bg-surface">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={event.title}
            onError={onError}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
          <span className="absolute left-2.5 top-2.5 inline-flex items-center leading-none px-2 py-1 rounded-md text-[11px] font-bold bg-white/95 text-ink-900">
            {event.category}
          </span>
        </div>
        <div className="pt-3 space-y-1">
          {showRecommendReason && event.recommendReason && (
            <p className="text-[13px] font-semibold text-brand-600 line-clamp-1">{event.recommendReason}</p>
          )}
          <h3 className="text-[16px] font-bold leading-snug text-ink-900 line-clamp-2">{event.title}</h3>
          <MetaLine event={event} />
          <div className="flex items-center gap-1.5 pt-1">
            <PriceBadge priceType={event.priceType} isFree={event.isFree} priceText={event.priceText} />
            <DeadlineTag end={event.endDate} />
            <span className="text-[12px] text-ink-500">{period}</span>
          </div>
        </div>
      </Link>
    );
  }

  const isFloating = variant === 'floating';

  return (
    <Link
      href={`/events/${event.id}`}
      className={`group flex gap-4 select-none ${
        isFloating
          ? 'p-3 bg-white rounded-2xl shadow-[0_8px_24px_rgba(17,24,39,0.14)]'
          : 'py-4'
      } ${className}`}
    >
      <div
        className={`relative shrink-0 overflow-hidden rounded-xl bg-surface ${
          isFloating ? 'w-[92px] h-[92px]' : 'w-[112px] h-[112px]'
        }`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={event.title}
          onError={onError}
          loading="lazy"
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
        />
      </div>

      <div className="flex-1 min-w-0 flex flex-col">
        {showRecommendReason && event.recommendReason && (
          <p className="text-[12px] font-semibold text-brand-600 line-clamp-1 mb-0.5">{event.recommendReason}</p>
        )}
        <h3 className="text-[16px] font-medium leading-snug text-ink-900 line-clamp-2">{event.title}</h3>
        <div className="mt-1">
          <MetaLine event={event} />
          <p className="text-[13px] text-ink-500">
            {event.category} · {period}
          </p>
        </div>
        <div className="mt-auto pt-2 flex items-center gap-1.5">
          <PriceBadge priceType={event.priceType} isFree={event.isFree} priceText={event.priceText} />
          <DeadlineTag end={event.endDate} />
          {event.reservationUrl && (
            <span className="inline-flex items-center leading-none px-1.5 py-1 rounded-[5px] text-[11px] font-bold bg-brand-50 text-brand-700">
              신청 가능
            </span>
          )}
        </div>
      </div>

      {isFloating && <Icon name="chevron-right" className="w-5 h-5 self-center text-ink-300 shrink-0" />}
    </Link>
  );
}
