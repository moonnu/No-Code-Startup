'use client';

import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { User } from '@supabase/supabase-js';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { useToast } from '@/components/common/Toast';
import { LoginSheet } from './LoginSheet';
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
  // Supabase가 연결되지 않았을 때만 임시 로그인(체험 모드)을 보여준다 (연결되면 이메일 로그인)
  // TODO(integration): Supabase(카카오·구글) 연결 후에는 체험 모드를 끄려면 이 조건만 바꾸면 된다
  const showDemoLogin = !isConfigured;
  // 로그인 전에 누른 기능(찜·후기 등)을 임시 로그인 직후 그대로 실행하기 위해 보관
  const pendingCallbackRef = useRef<(() => void) | null>(null);

  // 세션 확인 및 구독
  useEffect(() => {
    // 체험 모드 세션이 있으면 그걸로 로그인 상태 복원 (Supabase가 연결되면 체험 세션은 끝낸다)
    if (isConfigured) endDemoSession();
    const demo = isConfigured ? null : getDemoUser();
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

    const pending = pendingCallbackRef.current;
    pendingCallbackRef.current = null;
    clearPendingAction();
    if (pending) setTimeout(pending, 0);
    else showToast('임시 로그인했어요', 'success');
  };

  // 이메일 로그인/가입 완료: 시트를 닫고 로그인 전에 누르던 기능(찜·후기·신청)을 이어서 실행
  const handleLoggedIn = async (message: string) => {
    const supabase = createClient();
    if (supabase) {
      const { data } = await supabase.auth.getUser();
      if (data.user) setUser(data.user);
    }
    setIsLoginModalOpen(false);

    const pending = pendingCallbackRef.current;
    pendingCallbackRef.current = null;
    clearPendingAction();
    // 누르던 기능이 있으면 그 기능의 완료 알림(예: "찜 목록에 저장했어요") 하나만 보여준다
    if (pending) setTimeout(pending, 0);
    else showToast(message, 'success');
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

      {/* 로그인 바텀시트: 이메일 로그인·회원가입 (Supabase 미연결 시 임시 로그인) */}
      <LoginSheet
        isOpen={isLoginModalOpen}
        onClose={() => {
          setIsLoginModalOpen(false);
          pendingCallbackRef.current = null;
        }}
        onLoggedIn={handleLoggedIn}
        onOAuthLogin={handleOAuthLogin}
        showDemoLogin={showDemoLogin}
        onDemoLogin={handleDemoLogin}
        authError={authError}
      />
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
