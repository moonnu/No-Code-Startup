'use client';

import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { User } from '@supabase/supabase-js';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { useToast } from '@/components/common/Toast';
import { BottomSheet } from '@/components/common/BottomSheet';
import { DemoUser, getDemoUser, startDemoSession, endDemoSession } from '@/lib/demoStore';

export interface PendingAction {
  returnTo: string;
  actionName: string; // 'favorite' | 'review' | 'apply' | 'share' 등
  eventId?: string;
  data?: any;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isConfigured: boolean;
  /** 임시 로그인(체험 모드)으로 로그인한 상태인지 */
  isDemo: boolean;
  requireAuth: (
    action: () => void,
    meta?: { actionName: string; eventId?: string; data?: any }
  ) => void;
  openLoginModal: () => void;
  signOut: () => Promise<void>;
  pendingAction: PendingAction | null;
  clearPendingAction: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

const STORAGE_PENDING_KEY = 'oneulmwohae_pending_action';

/** 체험 모드 사용자를 기존 코드가 쓰는 Supabase User 모양으로 감싼다 (id·user_metadata만 사용) */
function toUser(demo: DemoUser): User {
  return {
    id: demo.id,
    aud: 'demo',
    app_metadata: { provider: 'demo' },
    user_metadata: { nickname: demo.nickname },
    created_at: demo.createdAt,
  } as unknown as User;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const { showToast } = useToast();

  const isConfigured = isSupabaseConfigured();
  const [isDemo, setIsDemo] = useState(false);
  // 소셜 로그인 연동 전에는 임시 로그인 버튼을 보여준다
  // TODO(integration): Supabase(카카오·구글) 연결 후에는 체험 모드를 끄려면 이 조건만 바꾸면 된다
  const showDemoLogin = !isConfigured;
  // 로그인 전에 누른 기능(찜·후기 등)을 임시 로그인 직후 그대로 실행하기 위해 보관
  const pendingCallbackRef = useRef<(() => void) | null>(null);

  // 세션 확인 및 구독
  useEffect(() => {
    // 체험 모드 세션이 있으면 그걸로 로그인 상태 복원
    const demo = getDemoUser();
    if (demo) {
      setUser(toUser(demo));
      setIsDemo(true);
      setLoading(false);
      return;
    }

    if (!isConfigured) {
      setLoading(false);
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    // 초기 세션 확인
    supabase.auth.getSession().then(({ data: { session }, error }) => {
      if (error) {
        console.warn('Get session error:', error);
      }
      setUser(session?.user ?? null);
      setLoading(false);
    });

    // 인증 상태 변경 구독
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [isConfigured]);

  // pendingAction 읽기
  const getStoredPendingAction = (): PendingAction | null => {
    if (typeof window === 'undefined') return null;
    try {
      const stored = sessionStorage.getItem(STORAGE_PENDING_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  };

  const clearPendingAction = () => {
    if (typeof window === 'undefined') return;
    sessionStorage.removeItem(STORAGE_PENDING_KEY);
  };

  const openLoginModal = useCallback(() => {
    setAuthError(null);
    setIsLoginModalOpen(true);
  }, []);

  const requireAuth = useCallback(
    (action: () => void, meta?: { actionName: string; eventId?: string; data?: any }) => {
      if (!isConfigured && !showDemoLogin) {
        showToast('로그인 설정이 아직 안 됐어요', 'info');
        return;
      }

      if (user) {
        action();
        return;
      }

      // 미로그인: pendingAction 저장 후 로그인 바텀시트 오픈
      if (typeof window !== 'undefined') {
        const pending: PendingAction = {
          returnTo: window.location.pathname + window.location.search,
          actionName: meta?.actionName || 'default',
          eventId: meta?.eventId,
          data: meta?.data,
        };
        sessionStorage.setItem(STORAGE_PENDING_KEY, JSON.stringify(pending));
      }
      pendingCallbackRef.current = action;

      openLoginModal();
    },
    [isConfigured, showDemoLogin, user, showToast, openLoginModal]
  );

  // 임시 로그인: 이 기기에만 저장되는 체험 계정으로 바로 로그인하고, 누르던 기능으로 복귀
  const handleDemoLogin = () => {
    const demo = startDemoSession();
    setUser(toUser(demo));
    setIsDemo(true);
    setIsLoginModalOpen(false);
    showToast('임시 로그인했어요', 'success');

    const pending = pendingCallbackRef.current;
    pendingCallbackRef.current = null;
    clearPendingAction();
    if (pending) setTimeout(pending, 0);
  };

  const handleOAuthLogin = async (provider: 'google' | 'kakao') => {
    setAuthError(null);
    const supabase = createClient();
    if (!supabase) {
      showToast('로그인 설정이 아직 안 됐어요', 'error');
      return;
    }

    try {
      const redirectTo = `${window.location.origin}/auth/callback`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          },
        },
      });

      if (error) {
        throw error;
      }
    } catch (err: any) {
      console.error('OAuth error:', err);
      setAuthError('인증에 실패했어요. 다시 시도해 주세요');
      showToast('인증에 실패했어요. 다시 시도해 주세요', 'error');
    }
  };

  const signOut = async () => {
    if (isDemo) {
      endDemoSession();
      setUser(null);
      setIsDemo(false);
      showToast('로그아웃되었습니다.', 'info');
      return;
    }
    const supabase = createClient();
    if (supabase) {
      await supabase.auth.signOut();
      setUser(null);
      showToast('로그아웃되었습니다.', 'info');
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isConfigured,
        isDemo,
        requireAuth,
        openLoginModal,
        signOut,
        pendingAction: getStoredPendingAction(),
        clearPendingAction,
      }}
    >
      {children}

      {/* 소셜 로그인 선택 바텀시트 */}
      <BottomSheet
        isOpen={isLoginModalOpen}
        onClose={() => {
          setIsLoginModalOpen(false);
          pendingCallbackRef.current = null;
        }}
        title="간편 로그인"
      >
        <div className="space-y-4 py-2">
          <div className="text-center space-y-1">
            <p className="text-sm font-bold text-ink-900">
              로그인하고 모든 혜택을 누려보세요!
            </p>
            <p className="text-xs text-ink-500">
              찜하기, 후기 작성, 대학생 인증 혜택을 이용하실 수 있어요.
            </p>
          </div>

          {authError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 text-center font-medium">
              {authError}
            </div>
          )}

          {showDemoLogin && (
            <div className="rounded-2xl border border-brand-200 bg-brand-50 p-4 space-y-3">
              <div>
                <p className="text-[15px] font-bold text-brand-700">임시 로그인으로 먼저 써보기</p>
                <p className="mt-0.5 text-[13px] text-ink-700 leading-relaxed">
                  소셜 로그인 준비 중이에요. 찜·후기는 이 기기에만 저장돼요.
                </p>
              </div>
              <button
                type="button"
                onClick={handleDemoLogin}
                className="w-full h-12 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-[16px] font-bold transition-all active:scale-[0.99]"
              >
                임시 로그인
              </button>
            </div>
          )}

          <div className={`space-y-2.5 pt-2 ${showDemoLogin ? 'opacity-50' : ''}`}>
            {showDemoLogin && (
              <p className="text-[12px] text-ink-500 text-center">카카오·구글 로그인은 준비 중이에요</p>
            )}
            {/* 카카오 로그인 버튼 */}
            <button
              type="button"
              onClick={() => handleOAuthLogin('kakao')}
              disabled={showDemoLogin}
              className="w-full min-h-[48px] bg-[#FEE500] hover:bg-[#FDD800] text-[#191919] font-bold text-sm rounded-xl flex items-center justify-center gap-2.5 shadow-xs transition-all active:scale-[0.99]"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 3C6.477 3 2 6.477 2 10.767c0 2.76 1.87 5.176 4.675 6.486l-.97 3.652c-.085.32.257.575.524.394l4.316-2.905c.477.054.965.083 1.455.083 5.523 0 10-3.477 10-7.71C22 6.477 17.523 3 12 3z" />
              </svg>
              <span>카카오로 시작하기</span>
            </button>

            {/* 구글 로그인 버튼 */}
            <button
              type="button"
              onClick={() => handleOAuthLogin('google')}
              disabled={showDemoLogin}
              className="w-full min-h-[48px] bg-white hover:bg-surface text-ink-700 border border-line font-bold text-sm rounded-xl flex items-center justify-center gap-2.5 shadow-xs transition-all active:scale-[0.99]"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Google로 시작하기</span>
            </button>
          </div>

          <p className="text-[11px] text-ink-500 text-center pt-2">
            로그인 시 서비스 이용약관 및 개인정보 처리방침에 동의하게 됩니다.
          </p>
        </div>
      </BottomSheet>
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
