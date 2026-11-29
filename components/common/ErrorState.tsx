import React from 'react';

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({
  title = '정보를 불러오지 못했어요',
  message = '일시적인 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.',
  onRetry,
  className = '',
}: ErrorStateProps) {
  return (
    <div className={`flex flex-col items-center justify-center text-center px-6 py-12 ${className}`}>
      <div className="w-14 h-14 rounded-full bg-rose-50 flex items-center justify-center text-rose-500 mb-4 text-xl font-black">
        !
      </div>
      <h3 className="text-base font-bold text-ink-900 mb-1">{title}</h3>
      <p className="text-sm text-ink-500 max-w-xs mb-5 leading-relaxed">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="h-11 px-5 rounded-xl bg-ink-900 hover:bg-ink-700 text-white text-sm font-bold transition-all active:scale-95"
        >
          다시 시도하기
        </button>
      )}
    </div>
  );
}
