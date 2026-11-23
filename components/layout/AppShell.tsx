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
        <div className="min-h-screen bg-slate-100 flex justify-center">
          <div className="w-full max-w-[430px] min-h-screen bg-slate-50 flex flex-col relative shadow-xl">
            <main className={`flex-1 flex flex-col ${showNav ? 'pb-20' : ''}`}>
              {children}
            </main>
            {showNav && <BottomNav />}
          </div>
        </div>
      </AuthProvider>
    </ToastProvider>
  );
}
