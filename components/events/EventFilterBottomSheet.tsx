'use client';

import React, { useState, useEffect } from 'react';
import { BottomSheet } from '@/components/common/BottomSheet';
import { SEOUL_DISTRICTS, EVENT_CATEGORIES } from '@/lib/constants';
import { EventCategory } from '@/lib/types';

export interface FilterValues {
  free: 'true' | 'all'; // true: 무료만, all: 요금 미확인 포함
  category: EventCategory | 'all';
  district: string;
  startDate: string;
  endDate: string;
  age: string;
}

interface EventFilterBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  initialValues: FilterValues;
  onApply: (values: FilterValues) => void;
}

export function EventFilterBottomSheet({
  isOpen,
  onClose,
  initialValues,
  onApply,
}: EventFilterBottomSheetProps) {
  const [values, setValues] = useState<FilterValues>(initialValues);

  useEffect(() => {
    setValues(initialValues);
  }, [initialValues, isOpen]);

  const handleReset = () => {
    setValues({
      free: 'true',
      category: 'all',
      district: '',
      startDate: '',
      endDate: '',
      age: '',
    });
  };

  const handleApply = () => {
    onApply(values);
    onClose();
  };

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title="상세 필터">
      <div className="space-y-6 pb-4">
        {/* 요금 조건 */}
        <section className="space-y-2">
          <label className="text-xs font-bold text-ink-700 block">이용 요금</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setValues((v) => ({ ...v, free: 'true' }))}
              className={`min-h-[44px] rounded-xl text-xs font-semibold border transition-all ${
                values.free === 'true'
                  ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                  : 'bg-white border-line text-ink-700'
              }`}
            >
              🌱 무료 행사만 보기
            </button>
            <button
              type="button"
              onClick={() => setValues((v) => ({ ...v, free: 'all' }))}
              className={`min-h-[44px] rounded-xl text-xs font-semibold border transition-all ${
                values.free === 'all'
                  ? 'bg-brand-50 border-brand-500 text-brand-700'
                  : 'bg-white border-line text-ink-700'
              }`}
            >
              요금 미확인 포함
            </button>
          </div>
        </section>

        {/* 분야(카테고리) */}
        <section className="space-y-2">
          <label className="text-xs font-bold text-ink-700 block">분야</label>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setValues((v) => ({ ...v, category: 'all' }))}
              className={`px-3 py-2 rounded-xl text-xs font-medium border transition-all min-h-[38px] ${
                values.category === 'all'
                  ? 'bg-brand-600 text-white border-brand-600'
                  : 'bg-white text-ink-700 border-line hover:bg-surface'
              }`}
            >
              전체
            </button>
            {EVENT_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setValues((v) => ({ ...v, category: cat }))}
                className={`px-3 py-2 rounded-xl text-xs font-medium border transition-all min-h-[38px] ${
                  values.category === cat
                    ? 'bg-brand-600 text-white border-brand-600'
                    : 'bg-white text-ink-700 border-line hover:bg-surface'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </section>

        {/* 날짜 범위 */}
        <section className="space-y-2">
          <label className="text-xs font-bold text-ink-700 block">날짜 범위</label>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <span className="text-[11px] text-ink-500 block mb-1">시작일</span>
              <input
                type="date"
                value={values.startDate}
                onChange={(e) => setValues((v) => ({ ...v, startDate: e.target.value }))}
                className="w-full min-h-[44px] px-3 py-2 text-xs border border-line rounded-xl bg-white focus:outline-brand-500"
              />
            </div>
            <div>
              <span className="text-[11px] text-ink-500 block mb-1">종료일</span>
              <input
                type="date"
                value={values.endDate}
                onChange={(e) => setValues((v) => ({ ...v, endDate: e.target.value }))}
                className="w-full min-h-[44px] px-3 py-2 text-xs border border-line rounded-xl bg-white focus:outline-brand-500"
              />
            </div>
          </div>
        </section>

        {/* 자치구 (지역) */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-ink-700 block">서울 자치구</label>
            {values.district && (
              <button
                type="button"
                onClick={() => setValues((v) => ({ ...v, district: '' }))}
                className="text-[11px] text-brand-600 hover:underline"
              >
                구 선택 해제
              </button>
            )}
          </div>
          <div className="grid grid-cols-4 gap-1.5 max-h-40 overflow-y-auto p-1 bg-surface rounded-xl border border-line">
            {SEOUL_DISTRICTS.map((dist) => (
              <button
                key={dist}
                type="button"
                onClick={() =>
                  setValues((v) => ({ ...v, district: v.district === dist ? '' : dist }))
                }
                className={`py-2 px-1 text-center rounded-lg text-xs font-medium transition-all ${
                  values.district === dist
                    ? 'bg-brand-600 text-white font-bold'
                    : 'bg-white text-ink-700 hover:bg-line/60 border border-line/50'
                }`}
              >
                {dist}
              </button>
            ))}
          </div>
        </section>

        {/* 관람 연령 */}
        <section className="space-y-2">
          <label className="text-xs font-bold text-ink-700 block">관람 연령</label>
          <input
            type="text"
            placeholder="예: 누구나, 전연령, 대학생"
            value={values.age}
            onChange={(e) => setValues((v) => ({ ...v, age: e.target.value }))}
            className="w-full min-h-[44px] px-3.5 py-2.5 text-xs border border-line rounded-xl bg-white focus:outline-brand-500"
          />
        </section>

        {/* 하단 고정 액션 버튼 */}
        <div className="flex items-center gap-2 pt-2 border-t border-line">
          <button
            type="button"
            onClick={handleReset}
            className="min-h-[44px] px-4 rounded-xl border border-line text-ink-700 text-xs font-semibold hover:bg-surface transition-colors"
          >
            초기화
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="flex-1 min-h-[44px] rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-sm transition-all active:scale-[0.98]"
          >
            필터 적용하기
          </button>
        </div>
      </div>
    </BottomSheet>
  );
}
