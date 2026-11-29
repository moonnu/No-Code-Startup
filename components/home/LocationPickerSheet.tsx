'use client';

import React from 'react';
import { BottomSheet } from '@/components/common/BottomSheet';
import { Icon } from '@/components/common/Icon';
import { SEOUL_DISTRICTS } from '@/lib/constants';
import { setManualLocation } from '@/hooks/useGeolocation';

interface LocationPickerSheetProps {
  isOpen: boolean;
  onClose: () => void;
  /** 지금 직접 골라 둔 자치구 (GPS 기준이면 null) */
  currentDistrict: string | null;
  /** GPS로 실제 위치를 쓰는 중인지 */
  usingGps: boolean;
}

/** 홈 상단 위치 이름을 누르면 열리는 기준 위치 선택 시트 */
export function LocationPickerSheet({ isOpen, onClose, currentDistrict, usingGps }: LocationPickerSheetProps) {
  const choose = (district: string | null) => {
    setManualLocation(district);
    onClose();
  };

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title="어디서 찾을까요?">
      <div className="space-y-6">
        <button
          type="button"
          onClick={() => choose(null)}
          aria-pressed={usingGps}
          className={`w-full h-14 flex items-center gap-3 px-4 rounded-2xl border text-left transition-colors ${
            usingGps ? 'border-brand-600 bg-brand-50' : 'border-line hover:bg-surface'
          }`}
        >
          <span
            className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
              usingGps ? 'bg-brand-600 text-white' : 'bg-surface text-ink-700'
            }`}
          >
            <Icon name="locate" className="w-5 h-5" />
          </span>
          <span className="flex-1">
            <span className={`block text-[15px] font-bold ${usingGps ? 'text-brand-700' : 'text-ink-900'}`}>
              현재 위치로 찾기
            </span>
            <span className="block text-[12px] text-ink-500">위치 권한을 허용하면 가까운 행사부터 보여드려요</span>
          </span>
        </button>

        <section>
          <h4 className="text-[15px] font-bold text-ink-900 mb-2.5">서울 자치구에서 고르기</h4>
          <div className="grid grid-cols-4 gap-2">
            {SEOUL_DISTRICTS.map((d) => {
              const active = currentDistrict === d;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => choose(d)}
                  aria-pressed={active}
                  className={`h-10 px-1 rounded-full text-[13px] font-semibold border whitespace-nowrap transition-colors ${
                    active ? 'bg-ink-900 text-white border-ink-900' : 'bg-white text-ink-700 border-line hover:bg-surface'
                  }`}
                >
                  {d}
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </BottomSheet>
  );
}
