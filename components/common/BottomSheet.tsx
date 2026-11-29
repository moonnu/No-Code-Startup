'use client';

import React, { useEffect } from 'react';

interface BottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}

export function BottomSheet({ isOpen, onClose, title, children }: BottomSheetProps) {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      {/* 배경 오버레이 */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity animate-in fade-in"
        onClick={onClose}
      />

      {/* 바텀 시트 컨텐츠 */}
      <div className="relative z-10 w-full max-w-[430px] bg-white rounded-t-3xl shadow-2xl max-h-[calc(100dvh-var(--safe-top)-24px)] flex flex-col overflow-hidden animate-in slide-in-from-bottom duration-200">
        {/* 드래그 핸들 */}
        <div className="pt-3 pb-1 flex justify-center cursor-grab active:cursor-grabbing">
          <div className="w-10 h-1 rounded-full bg-ink-300" />
        </div>

        {/* 헤더 */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-line">
          <h3 className="text-base font-bold text-ink-900">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2 -mr-2 text-ink-500 hover:text-ink-700 rounded-full hover:bg-surface transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label="닫기"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* 바디 */}
        <div className="px-5 pt-5 pb-[calc(20px+var(--safe-bottom))] overflow-y-auto overscroll-contain flex-1">{children}</div>
      </div>
    </div>
  );
}
