'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface AppHeaderProps {
  title?: string;
  showBack?: boolean;
  rightAction?: React.ReactNode;
}

export function AppHeader({ title, showBack = false, rightAction }: AppHeaderProps) {
  const router = useRouter();

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-100 flex items-center justify-between px-4 h-14 select-none">
      <div className="flex items-center gap-2">
        {showBack ? (
          <button
            type="button"
            onClick={() => router.back()}
            className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center text-slate-700 hover:text-indigo-600 transition-colors"
            aria-label="뒤로가기"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
        ) : (
          <Link href="/" className="flex items-center gap-2 py-2">
            <span className="text-xl font-black bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
              오늘뭐해
            </span>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
              FREE
            </span>
          </Link>
        )}
        {showBack && title && (
          <h1 className="text-base font-bold text-slate-800 line-clamp-1">{title}</h1>
        )}
      </div>

      <div className="flex items-center gap-2">
        {rightAction}
      </div>
    </header>
  );
}
