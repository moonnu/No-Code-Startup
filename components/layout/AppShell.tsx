'use client';

import React from 'react';
import { ToastProvider } from '@/components/common/Toast';
import { AuthProvider } from '@/components/auth/AuthContext';
import { BottomNav } from './BottomNav';

interface AppShellProps {
  children: React.ReactNode;
  showNav?: boolean;
}

export function AppShell({ children, showNav = true }: AppShellProps) {
  return (
    <ToastProvider>
      <AuthProvider>
        <div className="min-h-screen bg-surface flex justify-center">
          <div className="w-full max-w-[430px] min-h-screen bg-white flex flex-col relative">
            {/* 플로팅 하단 탭(약 64px + 여백)에 내용이 가리지 않도록 아래 여백 확보 */}
            <main className={`flex-1 flex flex-col ${showNav ? 'pb-28' : ''}`}>{children}</main>
            {showNav && <BottomNav />}
          </div>
        </div>
      </AuthProvider>
    </ToastProvider>
  );
}
