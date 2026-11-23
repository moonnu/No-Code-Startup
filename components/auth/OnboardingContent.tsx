'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from './AuthContext';
import { createClient } from '@/lib/supabase/client';
import { useToast } from '@/components/common/Toast';
import { AppHeader } from '@/components/layout/AppHeader';

export function OnboardingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isConfigured } = useAuth();
  const { showToast } = useToast();

  const returnTo = searchParams.get('returnTo') || '/';

  const [nickname, setNickname] = useState('');
  const [schoolEmail, setSchoolEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setNickname(
        user.user_metadata?.full_name ||
          user.user_metadata?.name ||
          user.email?.split('@')[0] ||
          '대학생'
      );
    }
  }, [user]);

  // 대학생 인증 이메일 검증 (.ac.kr)
  const validateAcKrEmail = (email: string) => {
    if (!email.trim()) return true; // 선택사항이므로 비어있으면 통과
    const regex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.ac\.kr$/i;
    return regex.test(email.trim());
  };

  const handleFinish = async (skipStudentVerify = false) => {
    if (!nickname.trim()) {
      showToast('닉네임을 입력해 주세요', 'error');
      return;
    }

    if (!skipStudentVerify && schoolEmail.trim()) {
      if (!validateAcKrEmail(schoolEmail)) {
        setEmailError('대학교 공식 이메일(.ac.kr) 형식이어야 해요');
        return;
      }
    }

    setSaving(true);
    try {
      const supabase = createClient();
      if (supabase && user) {
        // TODO(integration): 학교 메일로 6자리 인증코드 발송 API 연동
        const studentStatus = !skipStudentVerify && schoolEmail.trim() ? 'pending' : 'none';

        await supabase
          .from('profiles')
          .update({
            nickname: nickname.trim(),
            school_email: !skipStudentVerify && schoolEmail.trim() ? schoolEmail.trim() : null,
            student_verified: studentStatus,
            updated_at: new Date().toISOString(),
          })
          .eq('id', user.id);
      }

      showToast('환영합니다! 프로필 설정이 완료되었어요 🎉', 'success');

      // sessionStorage의 pendingAction 확인 후 복귀
      if (typeof window !== 'undefined') {
        const pendingStr = sessionStorage.getItem('oneulmwohae_pending_action');
        if (pendingStr) {
          try {
            const pending = JSON.parse(pendingStr);
            const targetUrl = pending.returnTo || returnTo;
            // pendingAction은 해당 페이지에서 감지 후 실행할 수 있도록 보존하거나 바로 이동
            router.push(targetUrl);
            return;
          } catch {
            // ignore
          }
        }
      }

      router.push(returnTo);
    } catch (e) {
      console.error('Onboarding save error:', e);
      showToast('설정 저장 중 오류가 발생했습니다.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col flex-1 pb-10">
      <AppHeader title="환영합니다!" />

      <div className="p-5 space-y-6 max-w-md mx-auto w-full">
        <div className="text-center space-y-1">
          <span className="text-3xl">🎓</span>
          <h2 className="text-xl font-black text-slate-900">프로필을 완성해 볼까요?</h2>
          <p className="text-xs text-slate-500">
            닉네임을 설정하고 대학생 인증을 진행하면 더 많은 무료 문화생활을 추천받을 수 있어요.
          </p>
        </div>

        {/* 닉네임 입력 */}
        <div className="space-y-1.5 bg-white p-4 rounded-2xl border border-slate-100 shadow-2xs">
          <label className="text-xs font-bold text-slate-800 block">닉네임</label>
          <input
            type="text"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            maxLength={15}
            placeholder="활동할 닉네임을 적어주세요"
            className="w-full min-h-[44px] px-3.5 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:border-indigo-500 focus:outline-none"
          />
          <span className="text-[11px] text-slate-400">최대 15자까지 입력할 수 있어요.</span>
        </div>

        {/* 대학생 인증 (선택) */}
        <div className="space-y-2 bg-white p-4 rounded-2xl border border-indigo-100 shadow-2xs">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-800 flex items-center gap-1">
              <span>대학교 이메일 인증</span>
              <span className="text-[10px] text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded font-semibold">
                선택
              </span>
            </label>
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            학교 웹메일(예: yourname@univ.ac.kr)을 입력하시면 학생 전용 행사 및 혜택 신청이 가능해요.
          </p>

          <input
            type="email"
            value={schoolEmail}
            onChange={(e) => {
              setSchoolEmail(e.target.value);
              setEmailError('');
            }}
            placeholder="example@snu.ac.kr"
            className="w-full min-h-[44px] px-3.5 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:border-indigo-500 focus:outline-none"
          />

          {emailError && (
            <p className="text-xs text-rose-500 font-medium">{emailError}</p>
          )}

          <p className="text-[10px] text-slate-400">
            * 입력 시 인증 대기(pending) 상태로 저장되며, 실제 메일 발송 인증은 서비스 고도화 단계에서 연동됩니다.
          </p>
        </div>

        {/* 액션 버튼들 */}
        <div className="space-y-2.5 pt-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => handleFinish(false)}
            className="w-full min-h-[46px] rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-bold text-sm shadow-md transition-all active:scale-[0.98] flex items-center justify-center gap-2"
          >
            {saving ? '저장하는 중...' : '설정 완료하고 시작하기'}
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleFinish(true)}
            className="w-full min-h-[44px] text-xs font-semibold text-slate-400 hover:text-slate-600 transition-colors"
          >
            대학생 인증 나중에 하기 →
          </button>
        </div>
      </div>
    </div>
  );
}
