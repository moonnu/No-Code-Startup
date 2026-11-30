'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AppHeader } from '@/components/layout/AppHeader';
import { Skeleton } from '@/components/common/Skeleton';
import { Icon } from '@/components/common/Icon';
import { createClient } from '@/lib/supabase/client';

interface MetricsSummary {
  generated_at: string;
  users_total: number;
  users_new_7d: number;
  dau: number;
  wau: number;
  mau: number;
  d7_cohort: number;
  d7_returned: number;
  rec_impression_sessions: number;
  rec_click_sessions: number;
  search_sessions: number;
  search_reached_detail: number;
  favorites_total: number;
  reviews_total: number;
  reviews_sample: number;
  applies_30d: number;
  shares_30d: number;
  daily: { day: string; visitors: number; views: number }[] | null;
}

async function fetchSummary(): Promise<{ data: MetricsSummary | null; error: string | null }> {
  const supabase = createClient();
  if (!supabase) return { data: null, error: '데이터베이스가 연결되지 않았어요' };
  const { data, error } = await supabase.rpc('metrics_summary');
  if (error) return { data: null, error: '지표를 불러오지 못했어요. Supabase에 지표 SQL을 실행했는지 확인해 주세요.' };
  return { data: data as MetricsSummary, error: null };
}

const pct = (num: number, den: number) => (den > 0 ? `${Math.round((num / den) * 100)}%` : '–');

export function StatsContent() {
  const [data, setData] = useState<MetricsSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const apply = (r: { data: MetricsSummary | null; error: string | null }) => {
    setData(r.data);
    setError(r.error);
    setLoading(false);
  };

  useEffect(() => {
    let ignore = false;
    fetchSummary().then((r) => !ignore && apply(r));
    return () => {
      ignore = true;
    };
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    apply(await fetchSummary());
  }, []);

  const daily = data?.daily ?? [];
  const maxVisitors = Math.max(1, ...daily.map((d) => d.visitors));

  return (
    <div className="flex flex-col flex-1 bg-surface">
      <AppHeader
        title="핵심 지표"
        showBack
        rightAction={
          <button
            type="button"
            onClick={() => void load()}
            className="h-11 px-3 text-[14px] font-semibold text-brand-700"
            aria-label="새로고침"
          >
            새로고침
          </button>
        }
      />

      <div className="px-4 pb-10 space-y-3">
        <p className="px-1 pt-1 text-[13px] text-ink-500 leading-relaxed">
          린 캔버스의 핵심 지표를 실제 사용 기록으로 계산했어요. 개인을 알아볼 수 있는 정보 없이 숫자만 보여줘요.
        </p>

        {error && (
          <div className="rounded-2xl bg-white p-4 text-[14px] text-rose-700 font-medium">{error}</div>
        )}

        {loading && !data ? (
          <div className="space-y-3">
            <Skeleton className="w-full h-28 rounded-2xl" />
            <Skeleton className="w-full h-28 rounded-2xl" />
            <Skeleton className="w-full h-40 rounded-2xl" />
          </div>
        ) : data ? (
          <>
            <Group title="사용자">
              <Metric label="가입자 수" value={`${data.users_total}명`} sub={`최근 7일 +${data.users_new_7d}`} />
              <Metric label="DAU" value={`${data.dau}`} sub="최근 24시간 방문 기기" />
              <Metric label="WAU" value={`${data.wau}`} sub="최근 7일" />
              <Metric label="MAU" value={`${data.mau}`} sub="최근 30일" />
              <Metric
                label="D7 리텐션"
                value={data.d7_cohort > 0 ? pct(data.d7_returned, data.d7_cohort) : '집계 중'}
                sub={data.d7_cohort > 0 ? `${data.d7_returned}/${data.d7_cohort}대 재방문` : '첫 방문 후 7일이 지나면 계산돼요'}
                wide
              />
            </Group>

            <Group title="전환 (최근 30일)">
              <Metric
                label="추천 → 상세 전환율"
                value={pct(data.rec_click_sessions, data.rec_impression_sessions)}
                sub={`추천을 본 방문 ${data.rec_impression_sessions}회 중 ${data.rec_click_sessions}회 클릭`}
                wide
              />
              <Metric
                label="검색 후 상세 도달률"
                value={pct(data.search_reached_detail, data.search_sessions)}
                sub={`검색한 방문 ${data.search_sessions}회 중 ${data.search_reached_detail}회 상세 열람`}
                wide
              />
            </Group>

            <Group title="참여">
              <Metric
                label="찜"
                value={`${data.favorites_total}`}
                sub={data.users_total > 0 ? `1인당 ${(data.favorites_total / data.users_total).toFixed(1)}개` : ''}
              />
              <Metric
                label="후기"
                value={`${data.reviews_total}`}
                sub={data.reviews_sample > 0 ? `예시 후기 ${data.reviews_sample}개 제외` : data.users_total > 0 ? `1인당 ${(data.reviews_total / data.users_total).toFixed(1)}개` : ''}
              />
              <Metric label="신청하기" value={`${data.applies_30d}`} sub="최근 30일" />
              <Metric label="공유" value={`${data.shares_30d}`} sub="최근 30일" />
              <Metric label="제휴 쿠폰 사용" value="준비 중" sub="쿠폰 연동 후 집계" wide muted />
            </Group>

            <section className="rounded-2xl bg-white p-4">
              <h2 className="text-[15px] font-bold text-ink-900 mb-3">최근 14일 방문 기기 수</h2>
              <div className="flex items-end gap-1 h-28" role="img" aria-label="최근 14일 일별 방문 기기 수 막대그래프">
                {daily.map((d) => (
                  <div key={d.day} className="flex-1 flex flex-col items-center justify-end gap-1 h-full">
                    <span className="text-[10px] text-ink-500">{d.visitors || ''}</span>
                    <span
                      className="w-full rounded-t-md bg-brand-500"
                      style={{ height: `${Math.max(d.visitors > 0 ? 6 : 2, (d.visitors / maxVisitors) * 80)}%`, opacity: d.visitors > 0 ? 1 : 0.2 }}
                    />
                  </div>
                ))}
              </div>
              <div className="flex gap-1 mt-1">
                {daily.map((d, i) => (
                  <span key={d.day} className="flex-1 text-center text-[10px] text-ink-500">
                    {i % 2 === 0 ? `${Number(d.day.slice(8, 10))}일` : ''}
                  </span>
                ))}
              </div>
            </section>

            <p className="px-1 flex items-center gap-1 text-[12px] text-ink-500">
              <Icon name="clock" className="w-3.5 h-3.5" />
              {new Date(data.generated_at).toLocaleString('ko-KR')} 기준
            </p>
          </>
        ) : null}
      </div>
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-white p-4">
      <h2 className="text-[15px] font-bold text-ink-900 mb-3">{title}</h2>
      <div className="grid grid-cols-2 gap-2">{children}</div>
    </section>
  );
}

function Metric({ label, value, sub, wide, muted }: { label: string; value: string; sub?: string; wide?: boolean; muted?: boolean }) {
  return (
    <div className={`rounded-xl bg-surface p-3 ${wide ? 'col-span-2' : ''}`}>
      <p className="text-[12px] font-semibold text-ink-500">{label}</p>
      <p className={`mt-0.5 text-[22px] font-extrabold tracking-tight ${muted ? 'text-ink-300' : 'text-ink-900'}`}>{value}</p>
      {sub && <p className="text-[11px] text-ink-500 mt-0.5">{sub}</p>}
    </div>
  );
}
