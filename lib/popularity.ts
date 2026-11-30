/**
 * 행사 인기도 (서버 전용): Supabase의 찜 수 + 상세 조회 수.
 * event_popularity() 함수는 누가 찜했는지 없이 행사별 숫자만 돌려준다.
 * 요청마다 DB를 부르지 않도록 1분간 메모리에 캐시한다.
 */
import { createClient } from '@supabase/supabase-js';
import { isSupabaseConfigured } from './supabase/client';

export interface PopularityStat {
  favorites: number;
  views: number;
}

export type PopularityMap = Map<string, PopularityStat>;

const TTL = 60 * 1000;
let cache: { at: number; map: PopularityMap } | null = null;

/** 찜 1개 = 조회 3회로 본 인기 점수 */
export function popularityScore(stat?: PopularityStat): number {
  if (!stat) return 0;
  return stat.favorites * 3 + stat.views;
}

export async function getPopularityMap(): Promise<PopularityMap> {
  if (cache && Date.now() - cache.at < TTL) return cache.map;
  const map: PopularityMap = new Map();
  if (!isSupabaseConfigured()) return map;

  try {
    const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      auth: { persistSession: false },
    });
    const { data, error } = await supabase.rpc('event_popularity');
    if (error) throw error;
    for (const row of (data || []) as { event_id: string; favorite_count: number; view_count: number }[]) {
      map.set(row.event_id, { favorites: Number(row.favorite_count) || 0, views: Number(row.view_count) || 0 });
    }
    cache = { at: Date.now(), map };
  } catch (err) {
    // 아직 SQL을 실행하지 않았거나 일시 오류: 인기도 없이 동작
    console.warn('[popularity] 인기도 조회 실패:', err instanceof Error ? err.message : err);
  }
  return map;
}
