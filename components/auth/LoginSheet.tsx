'use client';

import React, { useState } from 'react';
import { BottomSheet } from '@/components/common/BottomSheet';
import { Icon } from '@/components/common/Icon';
import { createClient } from '@/lib/supabase/client';
import { authErrorMessage, ensureProfile } from '@/lib/supabase/authHelpers';
import { track } from '@/lib/analytics';

/**
 * 소셜 로그인(카카오·구글) 연결 여부.
 * TODO(integration): Supabase Providers에 카카오·구글 키를 등록하면 true로 바꾼다.
 */
export const SOCIAL_LOGIN_READY = false;

type Mode = 'login' | 'signup' | 'verify' | 'sent' | 'reset' | 'reset-sent';

interface LoginSheetProps {
  isOpen: boolean;
  onClose: () => void;
  /** 로그인(신규 회원은 대학생 인증 단계까지) 완료 → 원래 기능으로 복귀 */
  onLoggedIn: (message: string) => void;
  onOAuthLogin: (provider: 'google' | 'kakao') => void;
  /** Supabase가 없을 때만: 임시 로그인(체험 모드) */
  showDemoLogin: boolean;
  onDemoLogin: () => void;
  authError: string | null;
}

const TITLES: Record<Mode, string> = {
  login: '로그인',
  signup: '회원가입',
  verify: '대학생 인증 (선택)',
  sent: '메일을 확인해 주세요',
  reset: '비밀번호 찾기',
  'reset-sent': '메일을 확인해 주세요',
};

export function LoginSheet(props: LoginSheetProps) {
  // 열릴 때마다 새로 마운트해 입력값을 비운다
  return props.isOpen ? <LoginSheetBody {...props} /> : null;
}

function LoginSheetBody({ onClose, onLoggedIn, onOAuthLogin, showDemoLogin, onDemoLogin, authError }: LoginSheetProps) {
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [schoolEmail, setSchoolEmail] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(authError);
  const [newUserId, setNewUserId] = useState<string | null>(null);

  const go = (m: Mode) => {
    setMode(m);
    setError(null);
  };

  const redirectBack = () =>
    `${window.location.origin}/auth/callback?next=${encodeURIComponent(window.location.pathname + window.location.search)}`;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase) return;
    setBusy(true);
    setError(null);
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error || !data.user) {
      setError(authErrorMessage(error?.message));
      setBusy(false);
      return;
    }
    await ensureProfile(supabase, data.user);
    setBusy(false);
    track('login', { props: { method: 'email' } });
    onLoggedIn('로그인했어요');
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nickname.trim()) return setError('닉네임을 입력해 주세요');
    if (password.length < 6) return setError('비밀번호는 6자 이상이어야 해요');
    const supabase = createClient();
    if (!supabase) return;
    setBusy(true);
    setError(null);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { nickname: nickname.trim() }, emailRedirectTo: redirectBack() },
    });
    setBusy(false);
    if (error || !data.user) {
      setError(authErrorMessage(error?.message));
      return;
    }
    // 이미 가입된 이메일이면 Supabase가 identities를 비워서 돌려준다
    if (data.user.identities && data.user.identities.length === 0) {
      setError('이미 가입된 이메일이에요. 로그인해 주세요');
      return;
    }
    if (!data.session) {
      // Supabase에서 "Confirm email"이 켜져 있으면 메일 인증 후 로그인된다
      go('sent');
      return;
    }
    await ensureProfile(supabase, data.user, nickname);
    setNewUserId(data.user.id);
    track('signup', { props: { method: 'email' } });
    go('verify'); // 신규 회원 → 대학생 인증(선택)
  };

  const finishVerify = async (skip: boolean) => {
    const value = schoolEmail.trim();
    if (!skip && value && !/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.ac\.kr$/i.test(value)) {
      setError('대학교 이메일(.ac.kr) 형식이어야 해요');
      return;
    }
    if (!skip && value && newUserId) {
      const supabase = createClient();
      setBusy(true);
      // TODO(integration): 학교 메일로 인증코드를 보내 실제 확인 후 verified로 바꾼다
      await supabase
        ?.from('profiles')
        .update({ school_email: value, student_verified: 'pending', updated_at: new Date().toISOString() })
        .eq('id', newUserId);
      setBusy(false);
    }
    onLoggedIn('가입을 환영해요! 🎉');
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase) return;
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent('/auth/reset')}`,
    });
    setBusy(false);
    if (error) return setError(authErrorMessage(error.message));
    go('reset-sent');
  };

  // ── 임시 로그인(체험 모드): Supabase가 연결되지 않은 경우에만 ──
  if (showDemoLogin) {
    return (
      <BottomSheet isOpen onClose={onClose} title="로그인">
        <div className="rounded-2xl border border-brand-200 bg-brand-50 p-4 space-y-3">
          <div>
            <p className="text-[15px] font-bold text-brand-700">임시 로그인으로 먼저 써보기</p>
            <p className="mt-0.5 text-[13px] text-ink-700 leading-relaxed">
              로그인 서버 준비 중이에요. 찜·후기는 이 기기에만 저장돼요.
            </p>
          </div>
          <button type="button" onClick={onDemoLogin} className={primaryBtn}>
            임시 로그인
          </button>
        </div>
      </BottomSheet>
    );
  }

  return (
    <BottomSheet isOpen onClose={onClose} title={TITLES[mode]}>
    <div className="space-y-5">
      {mode === 'login' && <p className="-mt-1 text-[14px] text-ink-500">로그인하면 찜·후기·신청 내역이 저장돼요</p>}

      {error && (
        <p role="alert" className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-[13px] text-rose-700 font-medium">
          {error}
        </p>
      )}

      {mode === 'login' && (
        <>
          <form onSubmit={handleLogin} className="space-y-3">
            <Field label="이메일">
              <input type="email" required autoComplete="email" inputMode="email" value={email}
                onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className={inputCls} />
            </Field>
            <PasswordField value={password} onChange={setPassword} show={showPw} onToggle={() => setShowPw((v) => !v)}
              autoComplete="current-password" />
            <button type="submit" disabled={busy} className={primaryBtn}>
              {busy ? '로그인 중…' : '로그인'}
            </button>
          </form>
          <div className="flex items-center justify-center gap-1 text-[14px]">
            <button type="button" onClick={() => go('signup')} className="h-11 px-2 font-bold text-brand-700">
              회원가입
            </button>
            <span className="text-ink-300" aria-hidden>|</span>
            <button type="button" onClick={() => go('reset')} className="h-11 px-2 text-ink-500">
              비밀번호 찾기
            </button>
          </div>
          <SocialButtons onOAuthLogin={onOAuthLogin} />
        </>
      )}

      {mode === 'signup' && (
        <form onSubmit={handleSignup} className="space-y-3">
          <Field label="닉네임">
            <input type="text" required maxLength={20} autoComplete="nickname" value={nickname}
              onChange={(e) => setNickname(e.target.value)} placeholder="후기에 보일 이름" className={inputCls} />
          </Field>
          <Field label="이메일">
            <input type="email" required autoComplete="email" inputMode="email" value={email}
              onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className={inputCls} />
          </Field>
          <PasswordField value={password} onChange={setPassword} show={showPw} onToggle={() => setShowPw((v) => !v)}
            autoComplete="new-password" hint="6자 이상" />
          <button type="submit" disabled={busy} className={primaryBtn}>
            {busy ? '가입 중…' : '가입하기'}
          </button>
          <p className="text-[12px] text-ink-500 text-center">
            가입 시 서비스 이용약관 및 개인정보 처리방침에 동의하게 됩니다.
          </p>
          <button type="button" onClick={() => go('login')} className="w-full h-11 text-[14px] text-ink-500">
            이미 계정이 있어요 · <b className="text-brand-700">로그인</b>
          </button>
        </form>
      )}

      {mode === 'verify' && (
        <div className="space-y-4">
          <p className="text-[14px] text-ink-700 leading-relaxed">
            가입 완료! 학교 이메일을 등록하면 대학생 전용 혜택을 받을 수 있어요. 나중에 내 활동에서 해도 돼요.
          </p>
          <Field label="대학교 이메일 (.ac.kr)">
            <input type="email" inputMode="email" value={schoolEmail} onChange={(e) => setSchoolEmail(e.target.value)}
              placeholder="yourname@univ.ac.kr" className={inputCls} />
          </Field>
          <button type="button" disabled={busy || !schoolEmail.trim()} onClick={() => finishVerify(false)} className={primaryBtn}>
            인증 요청하고 계속하기
          </button>
          <button type="button" onClick={() => finishVerify(true)} className="w-full h-11 text-[14px] font-semibold text-ink-500">
            건너뛰기
          </button>
        </div>
      )}

      {(mode === 'sent' || mode === 'reset-sent') && (
        <div className="space-y-4 text-center">
          <span className="mx-auto w-14 h-14 rounded-full bg-brand-50 text-brand-700 flex items-center justify-center">
            <Icon name="chat" className="w-7 h-7" />
          </span>
          <p className="text-[14px] text-ink-700 leading-relaxed">
            <b>{email}</b>로 메일을 보냈어요.
            <br />
            {mode === 'sent' ? '메일의 인증 링크를 누르면 로그인돼요.' : '메일의 링크를 눌러 새 비밀번호를 설정해 주세요.'}
          </p>
          <button type="button" onClick={() => go('login')} className={secondaryBtn}>
            로그인 화면으로
          </button>
        </div>
      )}

      {mode === 'reset' && (
        <form onSubmit={handleReset} className="space-y-3">
          <p className="text-[14px] text-ink-500">가입한 이메일로 비밀번호 재설정 링크를 보내드려요.</p>
          <Field label="이메일">
            <input type="email" required autoComplete="email" inputMode="email" value={email}
              onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className={inputCls} />
          </Field>
          <button type="submit" disabled={busy} className={primaryBtn}>
            {busy ? '보내는 중…' : '재설정 메일 받기'}
          </button>
          <button type="button" onClick={() => go('login')} className="w-full h-11 text-[14px] text-ink-500">
            로그인으로 돌아가기
          </button>
        </form>
      )}
    </div>
    </BottomSheet>
  );
}

const inputCls =
  'w-full h-12 px-4 text-base rounded-xl border border-line bg-white text-ink-900 placeholder:text-ink-300 focus:outline-none focus:border-ink-900';
const primaryBtn =
  'w-full h-12 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:bg-ink-300 text-white text-[16px] font-bold transition-all active:scale-[0.99]';
const secondaryBtn =
  'w-full h-12 rounded-xl border border-line text-ink-700 text-[15px] font-bold hover:bg-surface transition-colors';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-[13px] font-bold text-ink-900">{label}</span>
      {children}
    </label>
  );
}

function PasswordField({
  value,
  onChange,
  show,
  onToggle,
  autoComplete,
  hint,
}: {
  value: string;
  onChange: (v: string) => void;
  show: boolean;
  onToggle: () => void;
  autoComplete: string;
  hint?: string;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="flex items-center justify-between text-[13px] font-bold text-ink-900">
        비밀번호
        {hint && <span className="font-medium text-ink-500">{hint}</span>}
      </span>
      <span className="relative block">
        <input
          type={show ? 'text' : 'password'}
          required
          minLength={6}
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`${inputCls} pr-16`}
        />
        <button
          type="button"
          onClick={onToggle}
          className="absolute right-1 top-1/2 -translate-y-1/2 h-11 px-3 text-[13px] font-semibold text-ink-500"
        >
          {show ? '숨기기' : '보기'}
        </button>
      </span>
    </label>
  );
}

function SocialButtons({ onOAuthLogin }: { onOAuthLogin: (p: 'google' | 'kakao') => void }) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-3 text-[12px] text-ink-500">
        <span className="flex-1 h-px bg-line" />
        {SOCIAL_LOGIN_READY ? '또는' : 'SNS 로그인 (준비 중)'}
        <span className="flex-1 h-px bg-line" />
      </div>
      <div className={`grid grid-cols-2 gap-2 ${SOCIAL_LOGIN_READY ? '' : 'opacity-50'}`}>
        <button
          type="button"
          onClick={() => onOAuthLogin('kakao')}
          disabled={!SOCIAL_LOGIN_READY}
          className="h-12 bg-[#FEE500] text-[#191919] font-bold text-[14px] rounded-xl flex items-center justify-center gap-2"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
            <path d="M12 3C6.477 3 2 6.477 2 10.767c0 2.76 1.87 5.176 4.675 6.486l-.97 3.652c-.085.32.257.575.524.394l4.316-2.905c.477.054.965.083 1.455.083 5.523 0 10-3.477 10-7.71C22 6.477 17.523 3 12 3z" />
          </svg>
          카카오
        </button>
        <button
          type="button"
          onClick={() => onOAuthLogin('google')}
          disabled={!SOCIAL_LOGIN_READY}
          className="h-12 bg-white text-ink-700 border border-line font-bold text-[14px] rounded-xl flex items-center justify-center gap-2"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden>
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
          </svg>
          Google
        </button>
      </div>
    </div>
  );
}
