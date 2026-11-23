'use client';

import React from 'react';
import { PriceType } from '@/lib/types';

interface PriceBadgeProps {
  priceType?: PriceType;
  isFree?: boolean;
  priceText?: string;
  className?: string;
}

export function PriceBadge({ priceType, isFree, priceText, className = '' }: PriceBadgeProps) {
  if (isFree || priceType === 'free') {
    return (
      <span
        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 ${className}`}
      >
        무료
      </span>
    );
  }

  if (priceType === 'unknown' || (!priceType && isFree === undefined)) {
    return (
      <span
        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600 ${className}`}
        title={priceText || '요금 미확인'}
      >
        요금 미확인
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 ${className}`}
    >
      유료
    </span>
  );
}
