'use client';

import React from 'react';
import { Icon } from './Icon';

interface ChipProps {
  label: string;
  active?: boolean;
  onClick?: () => void;
  onRemove?: () => void;
  className?: string;
}

/** 필(pill) 모양 칩. 선택 = 진한 남색 배경, 기본 = 연회색 배경 */
export function Chip({ label, active = false, onClick, onRemove, className = '' }: ChipProps) {
  const style = `inline-flex items-center gap-1 shrink-0 h-9 px-4 rounded-full text-sm font-semibold whitespace-nowrap transition-colors select-none ${
    active ? 'bg-ink-900 text-white' : 'bg-surface text-ink-700 hover:bg-line'
  } ${className}`;

  const content = (
    <>
      <span>{label}</span>
      {onRemove && (
        <span
          role="button"
          tabIndex={0}
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              e.stopPropagation();
              onRemove();
            }
          }}
          className={`-mr-1.5 p-1 rounded-full ${active ? 'text-white/80 hover:bg-white/15' : 'text-ink-500 hover:bg-black/5'}`}
          aria-label={`${label} 삭제`}
        >
          <Icon name="x" className="w-3.5 h-3.5" strokeWidth={2.2} />
        </span>
      )}
    </>
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} aria-pressed={active} className={`${style} active:scale-95`}>
        {content}
      </button>
    );
  }
  return <span className={style}>{content}</span>;
}
