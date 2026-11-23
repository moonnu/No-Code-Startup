import React from 'react';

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
    <div className={`flex flex-col items-center justify-center text-center p-8 bg-white rounded-2xl border border-slate-100 ${className}`}>
      <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center text-2xl mb-4 text-slate-400">
        🔍
      </div>
      <h3 className="text-base font-semibold text-slate-800 mb-1">{title}</h3>
      <p className="text-sm text-slate-500 max-w-xs mb-4 leading-relaxed">{description}</p>

      {suggestions && suggestions.length > 0 && (
        <div className="w-full bg-slate-50 rounded-xl p-3 mb-4 text-left border border-slate-100">
          <p className="text-xs font-semibold text-slate-700 mb-2">💡 이렇게 찾아보세요</p>
          <ul className="space-y-1.5">
            {suggestions.map((suggestion, idx) => (
              <li key={idx}>
                <button
                  type="button"
                  onClick={() => onSelectSuggestion?.(suggestion)}
                  className="text-xs text-indigo-600 hover:text-indigo-800 text-left hover:underline block"
                >
                  • {suggestion}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition-all active:scale-95"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
