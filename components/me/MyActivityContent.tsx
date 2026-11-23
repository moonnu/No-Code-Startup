'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/components/auth/AuthContext';
import { createClient } from '@/lib/supabase/client';
import { useToast } from '@/components/common/Toast';
import { AppHeader } from '@/components/layout/AppHeader';
import { Badge } from '@/components/common/Badge';
import { PriceBadge } from '@/components/common/PriceBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { Skeleton } from '@/components/common/Skeleton';
import { ReviewBottomSheet } from '@/components/events/ReviewBottomSheet';
import { BottomSheet } from '@/components/common/BottomSheet';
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
  const { user, loading: authLoading, openLoginModal, signOut, isConfigured } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'favorites' | 'reviews' | 'notifications'>('favorites');
  const [profile, setProfile] = useState<ProfileData | null>(null);

  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  // 프로필 수정 모달 상태
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [editNickname, setEditNickname] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // 후기 수정 바텀시트 상태
  const [editingReview, setEditingReview] = useState<ReviewItem | null>(null);

  // 프로필 및 데이터 로드
  const loadUserData = async () => {
    if (!user || !isConfigured) {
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
  }, [user, isConfigured]);

  // 찜 삭제 핸들러
  const handleRemoveFavorite = async (eventId: string) => {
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
        showToast('후기가 수정되었어요! ⭐', 'success');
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

  // 비로그인 상태 화면
  if (!authLoading && !user) {
    return (
      <div className="flex flex-col flex-1 pb-10">
        <AppHeader title="내 활동" />
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-4">
          <div className="w-16 h-16 rounded-3xl bg-indigo-50 flex items-center justify-center text-3xl">
            🎟️
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-black text-slate-800">
              로그인하고 내 활동을 모아보세요
            </h2>
            <p className="text-xs text-slate-500 max-w-xs leading-relaxed">
              찜한 무료 행사 목록, 내가 남긴 후기, 대학생 인증 혜택을 한눈에 확인할 수 있어요.
            </p>
          </div>

          <button
            type="button"
            onClick={openLoginModal}
            className="min-h-[46px] px-6 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md transition-all active:scale-95"
          >
            간편 로그인 / 회원가입
          </button>
        </div>
      </div>
    );
  }

  // 대학생 인증 상태 배지 렌더러
  const renderStudentBadge = () => {
    const status = profile?.student_verified || 'none';
    if (status === 'verified') {
      return (
        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
          대학생 인증 완료 🎓
        </span>
      );
    }
    if (status === 'pending') {
      return (
        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
          대학생 인증 대기 중 ⏳
        </span>
      );
    }
    return (
      <button
        type="button"
        onClick={() => setIsEditProfileOpen(true)}
        className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 hover:bg-slate-300 transition-colors"
      >
        대학생 미인증 (인증하기 +)
      </button>
    );
  };

  return (
    <div className="flex flex-col flex-1 pb-10">
      <AppHeader
        title="내 활동"
        rightAction={
          <button
            type="button"
            onClick={signOut}
            className="text-xs text-slate-500 hover:text-slate-800 p-2 font-medium"
          >
            로그아웃
          </button>
        }
      />

      <div className="p-4 space-y-4">
        {/* 프로필 카드 */}
        <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-xs flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-black text-lg">
              {profile?.nickname?.[0] || '대'}
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900">
                  {profile?.nickname || '대학생 회원'}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsEditProfileOpen(true)}
                  className="text-slate-400 hover:text-slate-600 text-xs p-0.5"
                  aria-label="프로필 수정"
                >
                  ✏️
                </button>
              </div>
              <div>{renderStudentBadge()}</div>
            </div>
          </div>
        </div>

        {/* 탭 헤더 */}
        <div className="flex border-b border-slate-200 text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab('favorites')}
            className={`flex-1 py-3 text-center border-b-2 transition-colors ${
              activeTab === 'favorites'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            찜한 행사 ({favorites.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('reviews')}
            className={`flex-1 py-3 text-center border-b-2 transition-colors ${
              activeTab === 'reviews'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            내 후기 ({reviews.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('notifications')}
            className={`flex-1 py-3 text-center border-b-2 transition-colors ${
              activeTab === 'notifications'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            알림
          </button>
        </div>

        {/* 탭 바디 */}
        {loadingData ? (
          <div className="space-y-3 pt-2">
            <Skeleton className="w-full h-24 rounded-2xl" />
            <Skeleton className="w-full h-24 rounded-2xl" />
          </div>
        ) : activeTab === 'favorites' ? (
          /* 찜한 행사 탭 */
          favorites.length === 0 ? (
            <EmptyState
              title="찜한 행사가 없어요"
              description="마음에 드는 무료 행사에 하트를 눌러 모아보세요!"
              actionLabel="행사 둘러보기"
              onAction={() => (window.location.href = '/events')}
            />
          ) : (
            <div className="space-y-3">
              {favorites.map((fav) => {
                const snap = fav.event_snapshot || {};
                const imgSrc = normalizeImageUrl(snap.imageUrl) || getDefaultPlaceholderImage(snap.category);
                return (
                  <div
                    key={fav.id}
                    className="bg-white rounded-2xl p-3 border border-slate-100 shadow-xs flex items-center gap-3 relative group"
                  >
                    <Link
                      href={`/events/${fav.event_id}`}
                      className="w-20 h-20 rounded-xl bg-slate-100 overflow-hidden shrink-0 block"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={imgSrc}
                        alt={snap.title || '행사 포스터'}
                        className="w-full h-full object-cover"
                      />
                    </Link>

                    <div className="flex-1 min-w-0 pr-6">
                      <div className="flex items-center gap-1.5 mb-1">
                        <PriceBadge isFree={snap.isFree} priceType={snap.priceType} />
                        {snap.category && <Badge variant="indigo">{snap.category}</Badge>}
                      </div>
                      <Link href={`/events/${fav.event_id}`}>
                        <h4 className="text-xs sm:text-sm font-bold text-slate-800 line-clamp-1 hover:text-indigo-600">
                          {snap.title || '행사 제목 없음'}
                        </h4>
                      </Link>
                      <p className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">
                        📅 {snap.startDate || ''} ~ {snap.endDate || ''}
                      </p>
                      <p className="text-[11px] text-slate-500 line-clamp-1">
                        📍 {snap.venue || snap.district || '서울시'}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveFavorite(fav.event_id)}
                      className="absolute top-2 right-2 p-1.5 text-slate-400 hover:text-rose-500 rounded-full"
                      aria-label="찜 삭제"
                    >
                      ✕
                    </button>
                  </div>
                );
              })}
            </div>
          )
        ) : activeTab === 'reviews' ? (
          /* 내 후기 탭 */
          reviews.length === 0 ? (
            <EmptyState
              title="작성한 후기가 없어요"
              description="다녀온 무료 행사의 별점과 솔직한 소감을 남겨보세요."
            />
          ) : (
            <div className="space-y-3">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="bg-white rounded-2xl p-4 border border-slate-100 shadow-xs space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <Link
                      href={`/events/${rev.event_id}`}
                      className="text-xs font-bold text-indigo-600 hover:underline line-clamp-1 flex-1 pr-2"
                    >
                      {rev.event_snapshot?.title || '행사 보러가기 ↗'}
                    </Link>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditingReview(rev)}
                        className="text-[11px] text-indigo-600 hover:underline px-1 py-0.5"
                      >
                        수정
                      </button>
                      <span className="text-slate-300">|</span>
                      <button
                        type="button"
                        onClick={() => handleDeleteReview(rev.id)}
                        className="text-[11px] text-rose-500 hover:underline px-1 py-0.5"
                      >
                        삭제
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-amber-500 text-sm">{'⭐'.repeat(rev.rating)}</span>
                    <span className="text-[11px] text-slate-400">
                      {new Date(rev.created_at).toLocaleDateString('ko-KR')}
                    </span>
                  </div>

                  <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-2.5 rounded-xl">
                    {rev.content}
                  </p>
                </div>
              ))}
            </div>
          )
        ) : (
          /* 알림 탭 (준비 중) */
          <div className="p-8 text-center bg-white rounded-2xl border border-slate-100 space-y-3">
            <span className="text-3xl">🔔</span>
            <div className="space-y-1">
              <div className="flex items-center justify-center gap-1.5">
                <h3 className="text-sm font-bold text-slate-800">행사 알림 서비스</h3>
                <Badge variant="amber">준비 중</Badge>
              </div>
              <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
                찜한 행사의 마감 임박 알림과 내 주변 신규 무료 행사 푸시 알림을 준비하고 있어요.
              </p>
            </div>
            {/* TODO(integration): 웹 푸시 알림 및 행사 마감 D-Day 알림 연동 */}
          </div>
        )}
      </div>

      {/* 프로필 수정 바텀시트 */}
      <BottomSheet
        isOpen={isEditProfileOpen}
        onClose={() => setIsEditProfileOpen(false)}
        title="프로필 수정"
      >
        <div className="space-y-4 py-2">
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-800">닉네임</label>
            <input
              type="text"
              value={editNickname}
              onChange={(e) => setEditNickname(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-indigo-500"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-800">대학교 이메일 (.ac.kr)</label>
            <input
              type="email"
              value={editEmail}
              onChange={(e) => setEditEmail(e.target.value)}
              placeholder="yourname@univ.ac.kr"
              className="w-full min-h-[44px] px-3.5 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-indigo-500"
            />
            <p className="text-[10px] text-slate-400">
              * 학교 이메일 입력 시 대학생 인증 대기 상태로 등록됩니다.
            </p>
          </div>

          <div className="pt-2">
            <button
              type="button"
              disabled={savingProfile}
              onClick={handleSaveProfile}
              className="w-full min-h-[46px] rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-bold text-xs shadow-sm transition-all"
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
