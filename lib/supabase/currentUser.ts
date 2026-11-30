import type { SupabaseClient } from '@supabase/supabase-js';
import { createClient } from './client';

/** 브라우저에서 지금 로그인한 Supabase 사용자와 클라이언트. 미연결·비로그인이면 null */
export async function getSupabaseSession(): Promise<{ supabase: SupabaseClient; userId: string } | null> {
  const supabase = createClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  const userId = data.session?.user?.id;
  return userId ? { supabase, userId } : null;
}
