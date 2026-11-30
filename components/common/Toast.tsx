'use client';

import React, { createContext, useContext, useState, useCallback } from 'react';

export interface ToastItem {
  id: string;
  message: string;
  type?: 'info' | 'success' | 'error';
}

interface ToastContextType {
  showToast: (message: string, type?: 'info' | 'success' | 'error') => void;
}

const ToastContext = createContext<ToastContextType | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback((message: string, type: 'info' | 'success' | 'error' = 'info') => {
    const id = `${Date.now()}_${Math.random()}`;
    // 알림은 한 번에 하나만: 새 알림이 오면 이전 알림을 바꿔치기한다
    setToasts([{ id, message, type }]);

    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed bottom-[var(--nav-space)] left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 pointer-events-none w-full max-w-[390px] px-4">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto px-4 py-2.5 rounded-full text-[13px] font-semibold shadow-lg backdrop-blur-md transition-all animate-in fade-in slide-in-from-bottom-2 flex items-center justify-center text-center ${
              toast.type === 'error'
                ? 'bg-rose-900/90 text-white'
                : toast.type === 'success'
                ? 'bg-emerald-900/90 text-white'
                : 'bg-ink-900/90 text-white'
            }`}
          >
            {toast.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    // 폴백 기본 alert 방어
    return {
      showToast: (message: string) => {
        if (typeof window !== 'undefined') {
          console.log('[Toast]:', message);
        }
      },
    };
  }
  return context;
}
