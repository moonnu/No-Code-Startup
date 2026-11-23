'use client';

import React, { useState, useEffect } from 'react';
import { BottomSheet } from '@/components/common/BottomSheet';

interface ReviewBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (rating: number, content: string) => void;
  initialRating?: number;
  initialContent?: string;
  isEditing?: boolean;
}

export function ReviewBottomSheet({
  isOpen,
  onClose,
  onSubmit,
  initialRating = 5,
  initialContent = '',
  isEditing = false,
}: ReviewBottomSheetProps) {
  const [rating, setRating] = useState(initialRating);
  const [content, setContent] = useState(initialContent);

  useEffect(() => {
    setRating(initialRating || 5);
    setContent(initialContent || '');
  }, [initialRating, initialContent, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    onSubmit(rating, content.trim());
    onClose();
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? '후기 수정하기' : '후기 남기기'}
    >
      <form onSubmit={handleSubmit} className="space-y-5 py-2">
        {/* 별점 선택 */}
        <div className="flex flex-col items-center justify-center space-y-2">
          <span className="text-xs font-semibold text-slate-500">행사는 어떠셨나요?</span>
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                className="text-3xl transition-transform hover:scale-110 active:scale-95 p-1 min-h-[44px] min-w-[44px] flex items-center justify-center"
                aria-label={`${star}점`}
              >
                {star <= rating ? '⭐' : '☆'}
              </button>
            ))}
          </div>
          <span className="text-sm font-bold text-indigo-600">{rating}점</span>
        </div>

        {/* 한 줄 후기 입력 */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-700">한 줄 후기 (최대 100자)</label>
            <span className="text-[11px] text-slate-400">{content.length} / 100자</span>
          </div>
          <textarea
            rows={3}
            maxLength={100}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="다녀온 소감이나 팁을 솔직하게 남겨주세요!"
            className="w-full p-3 text-xs sm:text-sm border border-slate-200 rounded-xl focus:border-indigo-500 focus:outline-none resize-none bg-slate-50 focus:bg-white transition-colors"
          />
        </div>

        {/* 버튼 */}
        <div className="pt-2">
          <button
            type="submit"
            disabled={!content.trim()}
            className="w-full min-h-[46px] rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white text-sm font-bold shadow-sm transition-all active:scale-[0.98]"
          >
            {isEditing ? '수정 완료' : '후기 등록하기'}
          </button>
        </div>
      </form>
    </BottomSheet>
  );
}
