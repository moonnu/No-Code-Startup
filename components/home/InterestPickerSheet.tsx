'use client';

import React, { useState } from 'react';
import { BottomSheet } from '@/components/common/BottomSheet';
import { Icon } from '@/components/common/Icon';
import { INTEREST_GROUPS, saveInterests } from '@/lib/interests';

interface InterestPickerSheetProps {
  isOpen: boolean;
  onClose: () => void;
  current: string[];
}

/** 관심사 고르기 시트 (홈 추천, 내 활동 설정에서 공통 사용) */
export function InterestPickerSheet({ isOpen, onClose, current }: InterestPickerSheetProps) {
  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title="어떤 걸 좋아하세요?">
      {/* 열릴 때마다 새로 마운트해 저장된 값으로 시작 */}
      {isOpen && <InterestPickerBody current={current} onClose={onClose} />}
    </BottomSheet>
  );
}

function InterestPickerBody({ current, onClose }: { current: string[]; onClose: () => void }) {
  const [selected, setSelected] = useState<string[]>(current);

  const toggle = (v: string) =>
    setSelected((prev) => (prev.includes(v) ? prev.filter((x) => x !== v) : [...prev, v]));

  const save = () => {
    saveInterests(selected);
    onClose();
  };

  return (
      <div className="space-y-6">
        <p className="text-[14px] text-ink-500 -mt-1">
          고른 관심사에 맞는 행사를 홈 추천에 먼저 보여드려요. 이 기기에만 저장돼요.
        </p>

        {INTEREST_GROUPS.map((group) => (
          <section key={group.title}>
            <h4 className="text-[15px] font-bold text-ink-900 mb-2.5">{group.title}</h4>
            <div className="flex flex-wrap gap-2">
              {group.options.map((opt) => {
                const active = selected.includes(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => toggle(opt)}
                    aria-pressed={active}
                    className={`h-11 px-4 rounded-full text-[14px] font-semibold border inline-flex items-center gap-1 transition-colors ${
                      active ? 'bg-ink-900 text-white border-ink-900' : 'bg-white text-ink-700 border-line hover:bg-surface'
                    }`}
                  >
                    {active && <Icon name="check" className="w-4 h-4 -ml-1" strokeWidth={2.4} />}
                    {opt}
                  </button>
                );
              })}
            </div>
          </section>
        ))}

        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={() => setSelected([])}
            disabled={selected.length === 0}
            className="h-12 px-5 rounded-xl border border-line text-[15px] font-bold text-ink-700 disabled:text-ink-300"
          >
            초기화
          </button>
          <button
            type="button"
            onClick={save}
            className="flex-1 h-12 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-[16px] font-bold transition-all active:scale-[0.99]"
          >
            {selected.length > 0 ? `${selected.length}개 저장하기` : '관심사 없이 저장하기'}
          </button>
        </div>
      </div>
  );
}
