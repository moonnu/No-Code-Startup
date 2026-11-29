'use client';

import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'indigo' | 'slate' | 'rose' | 'amber';
  size?: 'sm' | 'md';
  className?: string;
}

/** 작은 사각 라벨. 채도를 낮춘 배경 + 진한 글자로 통일한다. */
export function Badge({ children, variant = 'slate', size = 'sm', className = '' }: BadgeProps) {
  const variantStyles = {
    primary: 'bg-brand-50 text-brand-700',
    secondary: 'bg-surface text-ink-700',
    indigo: 'bg-brand-50 text-brand-700',
    slate: 'bg-surface text-ink-700',
    rose: 'bg-rose-50 text-rose-700',
    amber: 'bg-amber-50 text-amber-800',
  };

  const sizeStyles = {
    sm: 'text-[11px] px-1.5 py-0.5 rounded-[5px] font-semibold',
    md: 'text-xs px-2 py-1 rounded-md font-semibold',
  };

  return (
    <span className={`inline-flex items-center gap-1 leading-none ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}>
      {children}
    </span>
  );
}
