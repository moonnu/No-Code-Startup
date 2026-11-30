'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppHeader } from '@/components/layout/AppHeader';
import { useAuth } from './AuthContext';
import { useToast } from '@/components/common/Toast';
import { createClient } from '@/lib/supabase/client';
import { authErrorMessage } from '@/lib/supabase/authHelpers';

/** 비밀번호 재설정 메일의 링크 → /auth/callback(세션 발급) → 이 화면에서 새 비밀번호 저장 */
export function ResetPasswordContent() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const { showToast } = useToast();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) return setError('비밀번호는 6자 이상이어야 해요');
    if (password !== confirm) return setError('두 비밀번호가 서로 달라요');
    const supabase = createClient();
    if (!supabase) return;
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) return setError(authErrorMessage(error.message));
    showToast('비밀번호를 바꿨어요', 'success');
    router.replace('/me');
  };

  const inputCls =
    'w-full h-12 px-4 text-base rounded-xl border border-line bg-white text-ink-900 focus:outline-none focus:border-ink-900';

  return (
    <div className="flex flex-col flex-1">
      <AppHeader title="새 비밀번호 설정" />
      <div className="px-5 pt-4 space-y-5">
        {!loading && !user ? (
          <div className="space-y-3">
            <p className="text-[15px] text-ink-700 leading-relaxed">
              링크가 만료됐거나 잘못된 접근이에요. 로그인 화면의 &lsquo;비밀번호 찾기&rsquo;에서 메일을 다시 받아 주세요.
            </p>
            <button
              type="button"
              onClick={() => router.replace('/me')}
              className="w-full h-12 rounded-xl border border-line text-ink-700 text-[15px] font-bold"
            >
              내 활동으로 가기
            </button>
          </div>
        ) : (
          <form onSubmit={save} className="space-y-3">
            <p className="text-[14px] text-ink-500">새로 사용할 비밀번호를 입력해 주세요.</p>
            {error && (
              <p role="alert" className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-[13px] text-rose-700 font-medium">
                {error}
              </p>
            )}
            <label className="block space-y-1.5">
              <span className="block text-[13px] font-bold text-ink-900">새 비밀번호 (6자 이상)</span>
              <input type="password" required minLength={6} autoComplete="new-password" value={password}
                onChange={(e) => setPassword(e.target.value)} className={inputCls} />
            </label>
            <label className="block space-y-1.5">
              <span className="block text-[13px] font-bold text-ink-900">비밀번호 확인</span>
              <input type="password" required minLength={6} autoComplete="new-password" value={confirm}
                onChange={(e) => setConfirm(e.target.value)} className={inputCls} />
            </label>
            <button
              type="submit"
              disabled={busy || loading}
              className="w-full h-12 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:bg-ink-300 text-white text-[16px] font-bold"
            >
              {busy ? '저장 중…' : '비밀번호 저장'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
