'use client';

import React from 'react';
import { PriceType } from '@/lib/types';

interface PriceBadgeProps {
  priceType?: PriceType;
  isFree?: boolean;
  priceText?: string;
  className?: string;
}

/** 무료(초록) / 요금 미확인(회색) / 유료(주황) 배지 */
export function PriceBadge({ priceType, isFree, priceText, className = '' }: PriceBadgeProps) {
  const base = 'inline-flex items-center leading-none px-1.5 py-1 rounded-[5px] text-[11px] font-bold';

  if (isFree || priceType === 'free') {
    return <span className={`${base} bg-emerald-50 text-emerald-700 ${className}`}>무료</span>;
  }

  if (priceType === 'unknown' || (!priceType && isFree === undefined)) {
    return (
      <span className={`${base} bg-surface text-ink-500 ${className}`} title={priceText || '요금 미확인'}>
        요금 미확인
      </span>
    );
  }

  return <span className={`${base} bg-orange-50 text-orange-700 ${className}`}>유료</span>;
}
