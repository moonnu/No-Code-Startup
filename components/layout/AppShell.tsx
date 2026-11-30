'use client';

import React, { useEffect } from 'react';
import { trackAppOpen } from '@/lib/analytics';
import { ToastProvider } from '@/components/common/Toast';
import { AuthProvider } from '@/components/auth/AuthContext';
import { BottomNav } from './BottomNav';

interface AppShellProps {
  children: React.ReactNode;
  showNav?: boolean;
}

export function AppShell({ children, showNav = true }: AppShellProps) {
  // 지표: 방문(탭)마다 한 번 app_open → DAU/WAU/MAU, D7 리텐션
  useEffect(() => trackAppOpen(), []);

  return (
    <ToastProvider>
      <AuthProvider>
        <div className="min-h-dvh bg-surface flex justify-center px-safe">
          <div className="w-full max-w-[430px] min-h-dvh bg-white flex flex-col relative">
            {/* 플로팅 하단 탭 + 홈 인디케이터 영역만큼 아래 여백 확보 (--nav-space) */}
            <main className={`flex-1 flex flex-col ${showNav ? 'pb-nav' : ''}`}>{children}</main>
            {showNav && <BottomNav />}
          </div>
        </div>
      </AuthProvider>
    </ToastProvider>
  );
}
