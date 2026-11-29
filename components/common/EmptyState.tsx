import React from 'react';
import { Icon } from './Icon';

interface EmptyStateProps {
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  suggestions?: string[];
  onSelectSuggestion?: (suggestion: string) => void;
  className?: string;
}

export function EmptyState({
  title = '조회된 행사가 없어요',
  description = '조건을 변경하거나 필터를 초기화해 보세요.',
  actionLabel,
  onAction,
  suggestions,
  onSelectSuggestion,
  className = '',
}: EmptyStateProps) {
  return (
    <div className={`flex flex-col items-center justify-center text-center px-6 py-12 ${className}`}>
      <div className="w-14 h-14 rounded-full bg-surface flex items-center justify-center mb-4 text-ink-500">
        <Icon name="search" className="w-6 h-6" />
      </div>
      <h3 className="text-base font-bold text-ink-900 mb-1">{title}</h3>
      <p className="text-sm text-ink-500 max-w-xs mb-5 leading-relaxed">{description}</p>

      {suggestions && suggestions.length > 0 && (
        <div className="flex flex-wrap justify-center gap-2 mb-5">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => onSelectSuggestion?.(suggestion)}
              className="h-9 px-3.5 rounded-full bg-surface text-[13px] font-medium text-ink-700 hover:bg-line transition-colors"
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}

      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="h-11 px-5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold transition-all active:scale-95"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
