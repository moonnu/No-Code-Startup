'use client';

import React, { useEffect, useState } from 'react';
import { Icon } from '@/components/common/Icon';
import { Skeleton } from '@/components/common/Skeleton';
import type { CongestionInfo, CongestionLevel } from '@/lib/sources/seoulCitydata';

const TONE: Record<CongestionLevel, { chip: string; dot: string }> = {
  여유: { chip: 'bg-emerald-50 text-emerald-700', dot: 'bg-emerald-500' },
  보통: { chip: 'bg-sky-50 text-sky-700', dot: 'bg-sky-500' },
  '약간 붐빔': { chip: 'bg-amber-50 text-amber-800', dot: 'bg-amber-500' },
  붐빔: { chip: 'bg-rose-50 text-rose-700', dot: 'bg-rose-500' },
};

const LEVEL_ORDER: CongestionLevel[] = ['여유', '보통', '약간 붐빔', '붐빔'];

/** 40000 → "4만", 42500 → "4.3만", 8000 → "8천" */
function formatPeople(n: number) {
  if (n >= 10000) return `${Math.round(n / 1000) / 10}만`;
  if (n >= 1000) return `${Math.round(n / 1000)}천`;
  return `${n}`;
}

/** "2026-11-30 19:00" → "19시" */
const hourLabel = (t: string) => `${Number(t.slice(11, 13))}시`;

/**
 * 행사 상세: 근처 "서울 주요 장소"의 실시간 혼잡도 (서울시 실시간 도시데이터)
 * 근처에 주요 장소가 없거나 데이터를 못 받으면 섹션 전체를 숨긴다.
 */
export function CongestionSection({ lat, lng, divider }: { lat?: number; lng?: number; divider: React.ReactNode }) {
  const [state, setState] = useState<{ loading: boolean; data: CongestionInfo | null }>({ loading: true, data: null });

  useEffect(() => {
    if (!lat || !lng) return;
    let ignore = false;
    fetch(`/api/congestion?lat=${lat}&lng=${lng}`)
      .then((r) => (r.ok ? r.json() : { congestion: null }))
      .then((j) => !ignore && setState({ loading: false, data: j.congestion ?? null }))
      .catch(() => !ignore && setState({ loading: false, data: null }));
    return () => {
      ignore = true;
    };
  }, [lat, lng]);

  if (!lat || !lng || (!state.loading && !state.data)) return null;

  const d = state.data;
  const tone = d ? TONE[d.level] : null;
  // 앞으로 몇 시간 예보 (최대 6개)
  const forecast = d?.forecast.slice(0, 6) ?? [];
  // 지금보다 덜 붐비는 첫 시간대 (지금이 '여유'면 지금 가기 좋다고 안내)
  const rank = (l: CongestionLevel) => LEVEL_ORDER.indexOf(l);
  const calmer = d ? forecast.find((f) => rank(f.level) < rank(d.level)) : undefined;
  const tip = !d
    ? ''
    : d.level === '여유'
    ? '지금 가기 좋은 때예요'
    : calmer
    ? `${hourLabel(calmer.time)}쯤 가면 덜 붐벼요`
    : '앞으로 몇 시간 예상';

  return (
    <>
      <section className="px-5 py-6">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div>
            <h2 className="text-[18px] font-bold text-ink-900">장소 혼잡도</h2>
            {d && (
              <p className="text-[13px] text-ink-500 mt-0.5">
                {d.placeName} 일대 · 행사장에서 {d.distanceKm < 1 ? `${Math.max(100, Math.round(d.distanceKm * 10) * 100)}m` : `${d.distanceKm}km`}
              </p>
            )}
          </div>
          {d && <span className="text-[12px] text-ink-500 shrink-0 mt-1">{d.updatedAt.slice(11)} 기준</span>}
        </div>

        {state.loading || !d || !tone ? (
          <Skeleton className="w-full h-28 rounded-2xl" />
        ) : (
          <div className="rounded-2xl bg-surface p-4 space-y-3">
            <div className="flex items-center gap-2.5">
              <span className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-[15px] font-bold ${tone.chip}`}>
                <span className={`w-2 h-2 rounded-full ${tone.dot}`} aria-hidden />
                {d.level}
              </span>
              {d.populationMax > 0 && (
                <span className="flex items-center gap-1 text-[13px] text-ink-700">
                  <Icon name="people" className="w-4 h-4 text-ink-500" />약 {formatPeople(d.populationMin)}~{formatPeople(d.populationMax)}명
                </span>
              )}
            </div>
            {d.message && <p className="text-[13px] text-ink-700 leading-relaxed">{d.message}</p>}

            {forecast.length > 0 && (
              <div>
                <p className="text-[12px] font-semibold text-ink-500 mb-1.5">
                  {tip}
                </p>
                <ul className="grid grid-cols-6 gap-1" aria-label="시간대별 혼잡도 예보">
                  {forecast.map((f) => (
                    <li key={f.time} className="flex flex-col items-center gap-1">
                      <span className={`w-full h-1.5 rounded-full ${TONE[f.level].dot}`} aria-hidden />
                      <span className="text-[11px] text-ink-500">{hourLabel(f.time)}</span>
                      <span className="sr-only">{f.level}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
        <p className="mt-2 text-[11px] text-ink-300">출처: 서울시 실시간 도시데이터</p>
      </section>
      {divider}
    </>
  );
}
