'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/components/auth/AuthContext';
import { createClient } from '@/lib/supabase/client';
import { useToast } from '@/components/common/Toast';
import { usePageBackground } from '@/hooks/usePageBackground';
import { Icon, IconName } from '@/components/common/Icon';
import { formatEventPeriod } from '@/components/common/EventCard';
import {
  isDemoSession,
  getDemoProfile,
  saveDemoProfile,
  listDemoFavorites,
  removeDemoFavorite,
  listDemoReviews,
  upsertDemoReview,
  deleteDemoReview,
} from '@/lib/demoStore';
import { Badge } from '@/components/common/Badge';
import { PriceBadge } from '@/components/common/PriceBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { Skeleton } from '@/components/common/Skeleton';
import { ReviewBottomSheet } from '@/components/events/ReviewBottomSheet';
import { BottomSheet } from '@/components/common/BottomSheet';
import { InterestPickerSheet } from '@/components/home/InterestPickerSheet';
import { useInterests } from '@/hooks/useInterests';
import { ApplicationRecord, fetchApplications, deleteApplication } from '@/lib/applyStore';
import { normalizeImageUrl, getDefaultPlaceholderImage } from '@/lib/utils/image';

interface FavoriteItem {
  id: string;
  event_id: string;
  event_snapshot: any;
  created_at: string;
}

interface ReviewItem {
  id: string;
  event_id: string;
  rating: number;
  content: string;
  event_snapshot: any;
  created_at: string;
  updated_at: string;
}

interface ProfileData {
  nickname?: string;
  student_verified?: 'none' | 'pending' | 'verified';
  school_email?: string;
}

export function MyActivityContent() {
  const { user, loading: authLoading, openLoginModal, signOut, isConfigured, isDemo } = useAuth();
  const { showToast } = useToast();
  // 회색 배경이 상태바·홈 인디케이터 영역까지 이어지도록
  usePageBackground('#f3f4f6');

  const [activeTab, setActiveTab] = useState<'favorites' | 'reviews' | 'applications' | 'notifications'>('favorites');
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [profile, setProfile] = useState<ProfileData | null>(null);

  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  // 프로필 수정 모달 상태
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const { interests } = useInterests();
  const [isInterestOpen, setIsInterestOpen] = useState(false);
  const [editNickname, setEditNickname] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // 후기 수정 바텀시트 상태
  const [editingReview, setEditingReview] = useState<ReviewItem | null>(null);

  // 프로필 및 데이터 로드
  const loadUserData = async () => {
    if (!user) {
      setLoadingData(false);
      return;
    }

    // 신청 내역: 로그인 계정이면 DB, 임시 로그인이면 이 기기
    fetchApplications().then(setApplications);

    // 임시 로그인(체험 모드): 이 기기에 저장된 데이터
    if (isDemoSession()) {
      const prof = getDemoProfile();
      setProfile(prof);
      setEditNickname(prof.nickname || '');
      setEditEmail(prof.school_email || '');
      setFavorites(listDemoFavorites());
      setReviews(listDemoReviews());
      setLoadingData(false);
      return;
    }

    if (!isConfigured) {
      setLoadingData(false);
      return;
    }

    setLoadingData(true);
    try {
      const supabase = createClient();
      if (supabase) {
        // 1. 프로필 조회
        const { data: profData } = await supabase
          .from('profiles')
          .select('nickname, student_verified, school_email')
          .eq('id', user.id)
          .single();

        if (profData) {
          setProfile(profData);
          setEditNickname(profData.nickname || '');
          setEditEmail(profData.school_email || '');
        }
      }

      // 2. 찜 목록 조회
      const favRes = await fetch('/api/favorites');
      if (favRes.ok) {
        const favJson = await favRes.json();
        setFavorites(favJson.favorites || []);
      }

      // 3. 내 후기 목록 조회
      const revRes = await fetch('/api/reviews?my=true');
      if (revRes.ok) {
        const revJson = await revRes.json();
        setReviews(revJson.reviews || []);
      }
    } catch (e) {
      console.warn('Failed to load user activity:', e);
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    loadUserData();
  }, [user, isConfigured, isDemo]);

  // 찜 삭제 핸들러
  const handleRemoveFavorite = async (eventId: string) => {
    if (isDemoSession()) {
      removeDemoFavorite(eventId);
      setFavorites((prev) => prev.filter((f) => f.event_id !== eventId));
      showToast('찜 목록에서 삭제되었어요', 'info');
      return;
    }
    try {
      const res = await fetch(`/api/favorites?eventId=${encodeURIComponent(eventId)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setFavorites((prev) => prev.filter((f) => f.event_id !== eventId));
        showToast('찜 목록에서 삭제되었어요', 'info');
      }
    } catch {
      showToast('삭제 실패', 'error');
    }
  };

  // 후기 삭제 핸들러
  const handleDeleteReview = async (reviewId: string) => {
    if (!confirm('후기를 삭제하시겠습니까?')) return;
    if (isDemoSession()) {
      deleteDemoReview(reviewId);
      setReviews((prev) => prev.filter((r) => r.id !== reviewId));
      showToast('후기가 삭제되었어요', 'info');
      return;
    }
    try {
      const res = await fetch(`/api/reviews?id=${reviewId}`, { method: 'DELETE' });
      if (res.ok) {
        setReviews((prev) => prev.filter((r) => r.id !== reviewId));
        showToast('후기가 삭제되었어요', 'info');
      }
    } catch {
      showToast('삭제 실패', 'error');
    }
  };

  // 후기 수정 완료 핸들러
  const handleUpdateReview = async (rating: number, content: string) => {
    if (!editingReview) return;
    if (isDemoSession()) {
      upsertDemoReview(editingReview.event_id, rating, content, editingReview.event_snapshot);
      showToast('후기를 수정했어요', 'success');
      setEditingReview(null);
      loadUserData();
      return;
    }
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: editingReview.event_id,
          rating,
          content,
          snapshot: editingReview.event_snapshot,
        }),
      });

      if (res.ok) {
        showToast('후기를 수정했어요', 'success');
        setEditingReview(null);
        loadUserData();
      }
    } catch {
      showToast('후기 수정에 실패했습니다.', 'error');
    }
  };

  // 프로필 저장 핸들러
  const handleSaveProfile = async () => {
    if (!editNickname.trim()) {
      showToast('닉네임을 입력해 주세요', 'error');
      return;
    }

    if (isDemoSession()) {
      const email = editEmail.trim();
      if (email && !/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.ac\.kr$/i.test(email)) {
        showToast('대학교 공식 이메일(.ac.kr) 형식이어야 해요', 'error');
        return;
      }
      const prev = getDemoProfile();
      saveDemoProfile({
        nickname: editNickname.trim(),
        school_email: email || undefined,
        student_verified: email ? (prev.student_verified === 'none' ? 'pending' : prev.student_verified) : prev.student_verified,
      });
      showToast('프로필이 업데이트되었어요!', 'success');
      setIsEditProfileOpen(false);
      loadUserData();
      return;
    }

    setSavingProfile(true);
    try {
      const supabase = createClient();
      if (supabase && user) {
        let newStatus = profile?.student_verified || 'none';
        if (editEmail.trim()) {
          const isAcKr = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.ac\.kr$/i.test(editEmail.trim());
          if (!isAcKr) {
            showToast('대학교 공식 이메일(.ac.kr) 형식이어야 해요', 'error');
            setSavingProfile(false);
            return;
          }
          if (newStatus === 'none') {
            newStatus = 'pending';
          }
        }

        const { error } = await supabase
          .from('profiles')
          .update({
            nickname: editNickname.trim(),
            school_email: editEmail.trim() || null,
            student_verified: newStatus,
            updated_at: new Date().toISOString(),
          })
          .eq('id', user.id);

        if (error) throw error;

        showToast('프로필이 업데이트되었어요!', 'success');
        setIsEditProfileOpen(false);
        loadUserData();
      }
    } catch (e: any) {
      showToast('프로필 저장 중 오류가 발생했습니다.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const studentStatus = profile?.student_verified || 'none';
  const studentLabel =
    studentStatus === 'verified' ? '대학생 인증 완료' : studentStatus === 'pending' ? '인증 확인 중' : '대학생 인증하기';

  const tabs: { key: typeof activeTab; label: string; icon: IconName; count?: number }[] = [
    { key: 'favorites', label: '찜한 행사', icon: 'heart', count: favorites.length },
    { key: 'reviews', label: '내 후기', icon: 'pencil', count: reviews.length },
    { key: 'applications', label: '신청', icon: 'ticket', count: applications.length },
    { key: 'notifications', label: '알림', icon: 'bell' },
  ];

  // 비로그인 상태 화면
  if (!authLoading && !user) {
    return (
      <div className="flex flex-col flex-1 bg-surface -mb-[var(--nav-space)] pb-nav">
        <PageTitle />
        <div className="px-4 space-y-3">
          <button
            type="button"
            onClick={openLoginModal}
            className="w-full flex items-center gap-3 bg-white rounded-2xl p-4 text-left active:scale-[0.99] transition-transform"
          >
            <span className="w-14 h-14 rounded-full bg-surface flex items-center justify-center text-ink-300">
              <Icon name="user" filled className="w-7 h-7" />
            </span>
            <span className="flex-1">
              <span className="block text-[17px] font-bold text-ink-900">로그인하고 시작하기</span>
              <span className="block text-[13px] text-ink-500 mt-0.5">
                {isConfigured ? '카카오·구글로 3초 만에' : '임시 로그인으로 바로 써볼 수 있어요'}
              </span>
            </span>
            <Icon name="chevron-right" className="w-5 h-5 text-ink-300" />
          </button>

          <div className="bg-white rounded-2xl grid grid-cols-3 py-2">
            {tabs.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={openLoginModal}
                className="flex flex-col items-center gap-1.5 py-3 text-ink-700"
              >
                <Icon name={t.icon} className="w-6 h-6" />
                <span className="text-[13px] font-medium">{t.label}</span>
              </button>
            ))}
          </div>

          <div className="bg-white rounded-2xl p-5">
            <h2 className="text-[15px] font-bold text-ink-900 mb-3">로그인하면 이런 게 좋아요</h2>
            <ul className="space-y-2.5 text-[14px] text-ink-700">
              <li className="flex items-center gap-2.5"><Icon name="heart" className="w-5 h-5 text-rose-500" />마음에 드는 행사를 찜해두고 다시 보기</li>
              <li className="flex items-center gap-2.5"><Icon name="star" className="w-5 h-5 text-amber-400" />다녀온 행사에 별점·후기 남기기</li>
              <li className="flex items-center gap-2.5"><Icon name="school" className="w-5 h-5 text-brand-600" />대학생 인증하고 제휴 혜택 받기</li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1 bg-surface -mb-[var(--nav-space)] pb-nav">
      <PageTitle />

      <div className="px-4 space-y-3">
        {/* 프로필 카드 */}
        <button
          type="button"
          onClick={() => setIsEditProfileOpen(true)}
          className="w-full flex items-center gap-3 bg-white rounded-2xl p-4 text-left active:scale-[0.99] transition-transform"
          aria-label="프로필 수정"
        >
          <span className="w-14 h-14 rounded-full bg-brand-50 text-brand-700 flex items-center justify-center text-[20px] font-extrabold">
            {profile?.nickname?.[0] || '대'}
          </span>
          <span className="flex-1 min-w-0">
            <span className="block text-[17px] font-bold text-ink-900 truncate">
              {profile?.nickname || '대학생 회원'}
            </span>
            <span
              className={`mt-1 inline-flex items-center gap-1 leading-none px-2 py-1 rounded-full text-[12px] font-bold ${
                studentStatus === 'verified'
                  ? 'bg-emerald-50 text-emerald-700'
                  : studentStatus === 'pending'
                  ? 'bg-amber-50 text-amber-800'
                  : 'bg-brand-50 text-brand-700'
              }`}
            >
              <Icon name="school" className="w-3.5 h-3.5" />
              {studentLabel}
            </span>
            {isDemo && (
              <span className="block mt-1.5 text-[12px] text-ink-500">임시 로그인 · 이 기기에만 저장돼요</span>
            )}
          </span>
          <Icon name="chevron-right" className="w-5 h-5 text-ink-300" />
        </button>

        {/* 내 활동 탭 (찜 / 후기 / 신청 / 알림) */}
        <div className="bg-white rounded-2xl grid grid-cols-4 p-1.5" role="tablist" aria-label="내 활동">
          {tabs.map((t) => {
            const active = activeTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(t.key)}
                className={`flex flex-col items-center gap-1 py-3 rounded-xl transition-colors ${
                  active ? 'bg-surface text-ink-900' : 'text-ink-700 hover:bg-surface/60'
                }`}
              >
                <Icon name={t.icon} filled={active && t.icon === 'heart'} className={`w-6 h-6 ${active && t.icon === 'heart' ? 'text-rose-500' : ''}`} />
                <span className={`text-[13px] ${active ? 'font-bold' : 'font-medium'}`}>
                  {t.label}
                  {t.count !== undefined && <span className="ml-0.5 text-ink-500">{t.count}</span>}
                </span>
              </button>
            );
          })}
        </div>

        {/* 탭 내용 */}
        <div className="bg-white rounded-2xl px-4" role="tabpanel">
          {loadingData ? (
            <div className="py-4 space-y-3">
              <Skeleton className="w-full h-20 rounded-xl" />
              <Skeleton className="w-full h-20 rounded-xl" />
            </div>
          ) : activeTab === 'favorites' ? (
            favorites.length === 0 ? (
              <EmptyState
                title="찜한 행사가 없어요"
                description="마음에 드는 무료 행사에 하트를 눌러 모아보세요."
                actionLabel="행사 둘러보기"
                onAction={() => (window.location.href = '/events')}
              />
            ) : (
              <ul className="divide-y divide-line">
                {favorites.map((fav) => {
                  const snap = fav.event_snapshot || {};
                  const imgSrc = normalizeImageUrl(snap.imageUrl) || getDefaultPlaceholderImage(snap.category);
                  return (
                    <li key={fav.id} className="flex items-center gap-3 py-4">
                      <Link href={`/events/${fav.event_id}`} className="flex flex-1 min-w-0 items-center gap-3">
                        <span className="w-[72px] h-[72px] rounded-xl bg-surface overflow-hidden shrink-0">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={imgSrc} alt={snap.title || '행사 포스터'} className="w-full h-full object-cover" />
                        </span>
                        <span className="flex-1 min-w-0">
                          <span className="block text-[15px] font-medium text-ink-900 line-clamp-1">
                            {snap.title || '행사 제목 없음'}
                          </span>
                          <span className="block text-[13px] text-ink-500 line-clamp-1 mt-0.5">
                            {snap.venue || snap.district || '서울시'} · {formatEventPeriod(snap.startDate, snap.endDate)}
                          </span>
                          <span className="flex items-center gap-1.5 mt-1.5">
                            <PriceBadge isFree={snap.isFree} priceType={snap.priceType} />
                            {snap.category && <Badge>{snap.category}</Badge>}
                          </span>
                        </span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleRemoveFavorite(fav.event_id)}
                        className="w-11 h-11 flex items-center justify-center text-rose-500 shrink-0"
                        aria-label="찜 해제"
                      >
                        <Icon name="heart" filled className="w-6 h-6" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )
          ) : activeTab === 'reviews' ? (
            reviews.length === 0 ? (
              <EmptyState title="작성한 후기가 없어요" description="다녀온 무료 행사의 별점과 소감을 남겨보세요." />
            ) : (
              <ul className="divide-y divide-line">
                {reviews.map((rev) => (
                  <li key={rev.id} className="py-4">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/events/${rev.event_id}`}
                        className="flex-1 min-w-0 text-[15px] font-semibold text-ink-900 line-clamp-1 hover:underline"
                      >
                        {rev.event_snapshot?.title || '행사 보러가기'}
                      </Link>
                      <div className="flex items-center shrink-0 -mt-2 -mr-2">
                        <button
                          type="button"
                          onClick={() => setEditingReview(rev)}
                          className="h-9 px-2 text-[13px] text-ink-500 hover:text-ink-900"
                        >
                          수정
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteReview(rev.id)}
                          className="h-9 px-2 text-[13px] text-ink-500 hover:text-rose-600"
                        >
                          삭제
                        </button>
                      </div>
                    </div>
                    <p className="flex items-center gap-1.5 text-[12px] text-ink-500">
                      <span className="flex text-amber-400" aria-label={`별점 ${rev.rating}점`}>
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Icon key={i} name="star" filled={i < rev.rating} className="w-3.5 h-3.5" strokeWidth={1.5} />
                        ))}
                      </span>
                      {new Date(rev.created_at).toLocaleDateString('ko-KR')}
                    </p>
                    <p className="mt-2 text-[14px] text-ink-700 leading-relaxed">{rev.content}</p>
                  </li>
                ))}
              </ul>
            )
          ) : activeTab === 'applications' ? (
            applications.length === 0 ? (
              <EmptyState
                title="신청한 행사가 없어요"
                description="행사 상세에서 신청하기를 누르면 여기에 모아둘게요."
                actionLabel="신청 가능한 행사 보기"
                onAction={() => (window.location.href = '/events')}
              />
            ) : (
              <ul className="divide-y divide-line">
                {applications.map((app) => {
                  const snap = app.event_snapshot || {};
                  const imgSrc = normalizeImageUrl(snap.imageUrl) || getDefaultPlaceholderImage(snap.category);
                  return (
                    <li key={app.id} className="flex items-center gap-3 py-4">
                      <Link href={`/events/${app.event_id}`} className="flex flex-1 min-w-0 items-center gap-3">
                        <span className="w-[72px] h-[72px] rounded-xl bg-surface overflow-hidden shrink-0">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={imgSrc} alt={snap.title || '행사 포스터'} className="w-full h-full object-cover" />
                        </span>
                        <span className="flex-1 min-w-0">
                          <span className="block text-[15px] font-medium text-ink-900 line-clamp-1">
                            {snap.title || '행사 제목 없음'}
                          </span>
                          <span className="block text-[13px] text-ink-500 line-clamp-1 mt-0.5">
                            {snap.venue || snap.district || '서울시'} · {formatEventPeriod(snap.startDate, snap.endDate)}
                          </span>
                          <span className="block text-[12px] text-brand-700 font-semibold mt-1.5">
                            {new Date(app.applied_at).toLocaleDateString('ko-KR')} 신청 페이지 이동
                          </span>
                        </span>
                      </Link>
                      <div className="flex flex-col items-center shrink-0 -mr-2">
                        <a
                          href={app.url}
                          target="_blank"
                          rel="noreferrer noopener"
                          aria-label="신청 페이지 다시 열기"
                          className="w-11 h-11 flex items-center justify-center text-ink-700"
                        >
                          <Icon name="external" className="w-5 h-5" />
                        </a>
                        <button
                          type="button"
                          onClick={async () => {
                            setApplications((prev) => prev.filter((a) => a.event_id !== app.event_id));
                            await deleteApplication(app.event_id);
                          }}
                          aria-label="신청 기록 삭제"
                          className="w-11 h-11 flex items-center justify-center text-ink-300 hover:text-ink-700"
                        >
                          <Icon name="x" className="w-5 h-5" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )
          ) : (
            <div className="py-10 text-center">
              <span className="mx-auto w-14 h-14 rounded-full bg-surface flex items-center justify-center text-ink-500">
                <Icon name="bell" className="w-6 h-6" />
              </span>
              <div className="mt-4 flex items-center justify-center gap-1.5">
                <h3 className="text-[15px] font-bold text-ink-900">행사 알림</h3>
                <Badge>준비 중</Badge>
              </div>
              <p className="mt-1 text-[13px] text-ink-500 max-w-xs mx-auto leading-relaxed">
                찜한 행사 마감 알림과 내 주변 새 무료 행사 알림을 준비하고 있어요.
              </p>
              {/* TODO(integration): 웹 푸시 알림 및 행사 마감 D-Day 알림 연동 */}
            </div>
          )}
        </div>

        {/* 설정 목록 */}
        <div className="bg-white rounded-2xl py-1">
          <h2 className="px-4 pt-3 pb-1 text-[13px] font-bold text-ink-500">설정</h2>
          <SettingRow icon="pencil" label="프로필 수정" onClick={() => setIsEditProfileOpen(true)} />
          <SettingRow
            icon="compass"
            label="관심사"
            trailing={interests.length === 0 ? '설정 안 함' : interests.length <= 2 ? interests.join(', ') : `${interests.slice(0, 2).join(', ')} 외 ${interests.length - 2}개`}
            onClick={() => setIsInterestOpen(true)}
          />
          <SettingRow
            icon="school"
            label="대학생 인증"
            trailing={studentLabel}
            onClick={() => setIsEditProfileOpen(true)}
          />
          <SettingRow icon="logout" label="로그아웃" onClick={signOut} />
        </div>
      </div>


      <InterestPickerSheet isOpen={isInterestOpen} onClose={() => setIsInterestOpen(false)} current={interests} />

      {/* 프로필 수정 바텀시트 */}
      <BottomSheet
        isOpen={isEditProfileOpen}
        onClose={() => setIsEditProfileOpen(false)}
        title="프로필 수정"
      >
        <div className="space-y-4 py-2">
          <div className="space-y-1">
            <label className="text-[13px] font-bold text-ink-900">닉네임</label>
            <input
              type="text"
              value={editNickname}
              onChange={(e) => setEditNickname(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 text-base rounded-xl bg-surface text-ink-900 focus:outline-none focus:ring-2 focus:ring-brand-200"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[13px] font-bold text-ink-900">대학교 이메일 (.ac.kr)</label>
            <input
              type="email"
              value={editEmail}
              onChange={(e) => setEditEmail(e.target.value)}
              placeholder="yourname@univ.ac.kr"
              className="w-full min-h-[44px] px-3.5 py-2 text-base rounded-xl bg-surface text-ink-900 focus:outline-none focus:ring-2 focus:ring-brand-200"
            />
            <p className="text-[12px] text-ink-500">
              * 학교 이메일 입력 시 대학생 인증 대기 상태로 등록됩니다.
            </p>
          </div>

          <div className="pt-2">
            <button
              type="button"
              disabled={savingProfile}
              onClick={handleSaveProfile}
              className="w-full h-12 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:bg-ink-300 text-white font-bold text-[16px] transition-all"
            >
              {savingProfile ? '저장 중...' : '저장하기'}
            </button>
          </div>
        </div>
      </BottomSheet>

      {/* 후기 수정 바텀시트 */}
      {editingReview && (
        <ReviewBottomSheet
          isOpen={Boolean(editingReview)}
          onClose={() => setEditingReview(null)}
          onSubmit={handleUpdateReview}
          initialRating={editingReview.rating}
          initialContent={editingReview.content}
          isEditing={true}
        />
      )}
    </div>
  );
}

function PageTitle() {
  return (
    <header className="pt-safe">
      <div className="h-16 flex items-center px-5">
      <h1 className="text-[24px] font-extrabold tracking-tight text-ink-900">내 활동</h1>
      </div>
    </header>
  );
}

function SettingRow({
  icon,
  label,
  trailing,
  onClick,
}: {
  icon: IconName;
  label: string;
  trailing?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center gap-3 px-4 h-14 text-left hover:bg-surface/60 transition-colors"
    >
      <Icon name={icon} className="w-5 h-5 text-ink-700" />
      <span className="flex-1 text-[15px] text-ink-900">{label}</span>
      {trailing && <span className="text-[13px] text-ink-500">{trailing}</span>}
      <Icon name="chevron-right" className="w-4 h-4 text-ink-300" />
    </button>
  );
}
