'use client';

import React, { useState, useEffect } from 'react';
import { BottomSheet } from '@/components/common/BottomSheet';
import { SEOUL_DISTRICTS, EVENT_CATEGORIES } from '@/lib/constants';
import { EventCategory } from '@/lib/types';
import { Icon } from '@/components/common/Icon';

export interface FilterValues {
  free: 'true' | 'all'; // true: 무료만, all: 요금 미확인 포함
  category: EventCategory | 'all';
  district: string;
  startDate: string;
  endDate: string;
  age: string;
  /** 날씨 맞춤: '' 전체 | indoor | outdoor */
  place: '' | 'indoor' | 'outdoor';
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
      place: '',
    });
  };

  const handleApply = () => {
    onApply(values);
    onClose();
  };

  const optionBtn = (active: boolean) =>
    `h-10 px-3.5 rounded-full text-sm font-semibold border transition-colors ${
      active ? 'bg-ink-900 text-white border-ink-900' : 'bg-white text-ink-700 border-line hover:bg-surface'
    }`;

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title="상세 필터">
      <div className="space-y-7">
        {/* 요금 조건 */}
        <section>
          <SectionLabel>이용 요금</SectionLabel>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setValues((v) => ({ ...v, free: 'true' }))}
              aria-pressed={values.free === 'true'}
              className={`h-11 rounded-xl text-sm font-semibold border transition-colors ${
                values.free === 'true'
                  ? 'bg-emerald-50 border-emerald-600 text-emerald-700'
                  : 'bg-white border-line text-ink-700'
              }`}
            >
              무료 행사만
            </button>
            <button
              type="button"
              onClick={() => setValues((v) => ({ ...v, free: 'all' }))}
              aria-pressed={values.free === 'all'}
              className={`h-11 rounded-xl text-sm font-semibold border transition-colors ${
                values.free === 'all' ? 'bg-brand-50 border-brand-600 text-brand-700' : 'bg-white border-line text-ink-700'
              }`}
            >
              요금 미확인 포함
            </button>
          </div>
        </section>

        {/* 날씨 맞춤 */}
        <section>
          <SectionLabel>날씨 맞춤</SectionLabel>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { key: '', label: '상관없음', icon: null },
                { key: 'indoor', label: '실내', icon: 'rain' },
                { key: 'outdoor', label: '야외', icon: 'sun' },
              ] as const
            ).map((opt) => {
              const active = values.place === opt.key;
              return (
                <button
                  key={opt.key || 'any'}
                  type="button"
                  onClick={() => setValues((v) => ({ ...v, place: opt.key }))}
                  aria-pressed={active}
                  className={`h-11 rounded-xl text-sm font-semibold border inline-flex items-center justify-center gap-1.5 transition-colors ${
                    active ? 'bg-ink-900 text-white border-ink-900' : 'bg-white text-ink-700 border-line hover:bg-surface'
                  }`}
                >
                  {opt.icon && <Icon name={opt.icon} className="w-[18px] h-[18px]" />}
                  {opt.label}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-[12px] text-ink-500">
            {values.place === 'indoor'
              ? '비가 오거나 추운 날에도 편하게 갈 수 있는 전시·공연·강좌'
              : values.place === 'outdoor'
              ? '맑은 날 즐기기 좋은 축제·공원·광장 행사'
              : '비·추위엔 실내, 맑은 날엔 야외를 골라보세요'}
          </p>
        </section>

        {/* 분야 */}
        <section>
          <SectionLabel>분야</SectionLabel>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setValues((v) => ({ ...v, category: 'all' }))}
              aria-pressed={values.category === 'all'}
              className={optionBtn(values.category === 'all')}
            >
              전체
            </button>
            {EVENT_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setValues((v) => ({ ...v, category: cat }))}
                aria-pressed={values.category === cat}
                className={optionBtn(values.category === cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </section>

        {/* 날짜 범위 */}
        <section>
          <SectionLabel
            action={
              (values.startDate || values.endDate) && (
                <button
                  type="button"
                  onClick={() => setValues((v) => ({ ...v, startDate: '', endDate: '' }))}
                  className="h-8 text-[13px] text-ink-500 hover:text-ink-900"
                >
                  날짜 지우기
                </button>
              )
            }
          >
            날짜 범위
          </SectionLabel>
          <div className="flex items-center gap-2">
            <DateField
              label="시작일"
              value={values.startDate}
              max={values.endDate || undefined}
              onChange={(d) => setValues((v) => ({ ...v, startDate: d }))}
            />
            <span className="text-ink-300 shrink-0" aria-hidden>
              ~
            </span>
            <DateField
              label="종료일"
              value={values.endDate}
              min={values.startDate || undefined}
              onChange={(d) => setValues((v) => ({ ...v, endDate: d }))}
            />
          </div>
        </section>

        {/* 자치구 */}
        <section>
          <SectionLabel
            action={
              values.district && (
                <button
                  type="button"
                  onClick={() => setValues((v) => ({ ...v, district: '' }))}
                  className="h-8 text-[13px] text-ink-500 hover:text-ink-900"
                >
                  선택 해제
                </button>
              )
            }
          >
            서울 자치구
          </SectionLabel>
          <div className="grid grid-cols-4 gap-2">
            {SEOUL_DISTRICTS.map((dist) => (
              <button
                key={dist}
                type="button"
                onClick={() => setValues((v) => ({ ...v, district: v.district === dist ? '' : dist }))}
                aria-pressed={values.district === dist}
                className={`h-10 px-1 rounded-full text-[13px] font-semibold border whitespace-nowrap transition-colors ${
                  values.district === dist
                    ? 'bg-ink-900 text-white border-ink-900'
                    : 'bg-white text-ink-700 border-line hover:bg-surface'
                }`}
              >
                {dist}
              </button>
            ))}
          </div>
        </section>

        {/* 관람 연령 */}
        <section>
          <SectionLabel>관람 연령</SectionLabel>
          <input
            type="text"
            placeholder="예: 누구나, 전연령, 대학생"
            value={values.age}
            onChange={(e) => setValues((v) => ({ ...v, age: e.target.value }))}
            className="w-full h-11 px-4 text-base rounded-xl border border-line bg-white text-ink-900 placeholder:text-ink-500 focus:outline-none focus:border-ink-900"
          />
        </section>

        {/* 하단 버튼 */}
        <div className="sticky bottom-0 -mx-5 px-5 pt-3 pb-1 bg-white border-t border-line flex items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="h-12 px-5 rounded-xl border border-line text-ink-700 text-[15px] font-semibold hover:bg-surface transition-colors"
          >
            초기화
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="flex-1 h-12 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-[16px] font-bold transition-all active:scale-[0.98]"
          >
            필터 적용하기
          </button>
        </div>
      </div>
    </BottomSheet>
  );
}

function SectionLabel({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between min-h-8 mb-2.5">
      <h4 className="text-[15px] font-bold text-ink-900">{children}</h4>
      {action}
    </div>
  );
}

/** "2026-12-05" → "2026.12.05 (토)" */
function formatDateLabel(d: string) {
  const date = new Date(`${d}T00:00:00`);
  if (Number.isNaN(date.getTime())) return d;
  const w = ['일', '월', '화', '수', '목', '금', '토'][date.getDay()];
  return `${d.replaceAll('-', '.')} (${w})`;
}

/**
 * 날짜 입력칸.
 * iOS Safari의 date input은 고유 최소 너비가 있어 grid/flex에서 넘치므로,
 * 보이는 부분은 직접 그리고 실제 input은 투명하게 위에 덮어 네이티브 날짜 선택기를 연다.
 */
function DateField({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: string;
  min?: string;
  max?: string;
  onChange: (value: string) => void;
}) {
  return (
    <label
      className={`relative flex-1 min-w-0 h-12 flex items-center gap-2 px-3 rounded-xl border transition-colors ${
        value ? 'border-ink-900' : 'border-line'
      } focus-within:border-ink-900`}
    >
      <Icon name="calendar" className="w-[18px] h-[18px] shrink-0 text-ink-500" />
      <span className="min-w-0 flex flex-col leading-tight">
        <span className="text-[11px] text-ink-500">{label}</span>
        <span className={`text-[14px] truncate ${value ? 'font-semibold text-ink-900' : 'text-ink-300'}`}>
          {value ? formatDateLabel(value) : '날짜 선택'}
        </span>
      </span>
      <input
        type="date"
        value={value}
        min={min}
        max={max}
        aria-label={label}
        onChange={(e) => onChange(e.target.value)}
        onClick={(e) => {
          // 데스크톱 크롬: 투명 input 클릭 시에도 달력 열기
          try {
            e.currentTarget.showPicker?.();
          } catch {
            /* 지원하지 않는 브라우저는 기본 동작 */
          }
        }}
        className="absolute inset-0 w-full h-full min-w-0 opacity-0 cursor-pointer appearance-none"
      />
    </label>
  );
}
