-- ==============================================================================
-- "오늘뭐해" 3차 스키마: 핵심 지표(린 캔버스) 기록
-- Supabase SQL Editor에 전체를 붙여넣고 Run 하세요. 여러 번 실행해도 안전합니다.
--
-- 기록하는 행동: app_open, recommend_impression, recommend_click, search, event_view,
--               favorite_add, review_submit, apply_click, share, signup, login
-- 개인정보: 이름·이메일·위치는 저장하지 않습니다. 기기마다 무작위로 만든 anon_id와
--          (로그인했다면) 회원 id만 저장합니다.
-- ==============================================================================

create table if not exists public.analytics_events (
  id bigint generated always as identity primary key,
  created_at timestamp with time zone default now() not null,
  event_name text not null check (char_length(event_name) <= 40),
  anon_id text not null check (char_length(anon_id) <= 64),     -- 기기별 무작위 id
  session_id text not null check (char_length(session_id) <= 64), -- 탭(방문)별 무작위 id
  user_id uuid references auth.users(id) on delete set null,     -- 로그인한 경우만
  event_id text check (char_length(event_id) <= 200),            -- 관련 행사 id
  props jsonb not null default '{}'::jsonb
);

create index if not exists idx_analytics_created_at on public.analytics_events (created_at);
create index if not exists idx_analytics_name_created on public.analytics_events (event_name, created_at);
create index if not exists idx_analytics_session on public.analytics_events (session_id);

alter table public.analytics_events enable row level security;

-- 누구나 기록(insert)만 가능, 읽기는 불가. 회원 id는 본인 것만 넣을 수 있다
drop policy if exists "누구나 행동 기록을 남길 수 있다." on public.analytics_events;
create policy "누구나 행동 기록을 남길 수 있다."
  on public.analytics_events for insert
  with check (user_id is null or user_id = auth.uid());

revoke all on public.analytics_events from anon, authenticated;
grant insert on public.analytics_events to anon, authenticated;

-- ------------------------------------------------------------------------------
-- 지표 요약: 숫자만 돌려준다 (개별 기록은 노출하지 않음)
-- 예시 후기용 샘플 회원(*@sample.oneulmwohae.invalid)은 회원 지표에서 제외
-- ------------------------------------------------------------------------------
create or replace function public.metrics_summary()
returns json
language sql
stable
security definer
set search_path = public
as $$
with
real_profiles as (
  select p.* from public.profiles p
  join auth.users u on u.id = p.id
  where u.email not like '%@sample.oneulmwohae.invalid'
),
opens as (
  select anon_id, session_id, created_at from public.analytics_events where event_name = 'app_open'
),
first_seen as (
  select anon_id, min(created_at) as first_at from opens group by anon_id
),
-- D7 리텐션: 처음 방문 후 7일이 지난 기기 중, 7~13일째에 다시 방문한 비율
d7_cohort as (
  select f.anon_id,
         exists (
           select 1 from opens o
           where o.anon_id = f.anon_id
             and o.created_at >= f.first_at + interval '7 days'
             and o.created_at <  f.first_at + interval '14 days'
         ) as returned
  from first_seen f
  where f.first_at <= now() - interval '7 days'
),
rec as (
  select
    count(distinct session_id) filter (where event_name = 'recommend_impression') as imp_sessions,
    count(distinct session_id) filter (where event_name = 'recommend_click') as click_sessions
  from public.analytics_events
  where created_at >= now() - interval '30 days'
),
-- 검색 후 상세 도달: 검색한 방문(세션) 중, 검색 이후 행사 상세를 연 비율
search_sessions as (
  select session_id, min(created_at) as first_search
  from public.analytics_events
  where event_name = 'search' and created_at >= now() - interval '30 days'
  group by session_id
),
search_reach as (
  select count(*) as searched,
         count(*) filter (where exists (
           select 1 from public.analytics_events v
           where v.session_id = s.session_id and v.event_name = 'event_view' and v.created_at >= s.first_search
         )) as reached
  from search_sessions s
),
daily as (
  select d::date as day,
         (select count(distinct anon_id) from opens o where o.created_at >= d and o.created_at < d + interval '1 day') as visitors,
         (select count(*) from public.analytics_events e where e.event_name = 'event_view' and e.created_at >= d and e.created_at < d + interval '1 day') as views
  from generate_series(date_trunc('day', now()) - interval '13 days', date_trunc('day', now()), interval '1 day') d
)
select json_build_object(
  'generated_at', now(),
  'users_total', (select count(*) from real_profiles),
  'users_new_7d', (select count(*) from real_profiles where created_at >= now() - interval '7 days'),
  'dau', (select count(distinct anon_id) from opens where created_at >= now() - interval '1 day'),
  'wau', (select count(distinct anon_id) from opens where created_at >= now() - interval '7 days'),
  'mau', (select count(distinct anon_id) from opens where created_at >= now() - interval '30 days'),
  'd7_cohort', (select count(*) from d7_cohort),
  'd7_returned', (select count(*) from d7_cohort where returned),
  'rec_impression_sessions', (select imp_sessions from rec),
  'rec_click_sessions', (select click_sessions from rec),
  'search_sessions', (select searched from search_reach),
  'search_reached_detail', (select reached from search_reach),
  'favorites_total', (select count(*) from public.favorites f join real_profiles p on p.id = f.user_id),
  'reviews_total', (select count(*) from public.reviews r join real_profiles p on p.id = r.user_id),
  'reviews_sample', (select count(*) from public.reviews r where not exists (select 1 from real_profiles p where p.id = r.user_id)),
  'applies_30d', (select count(*) from public.analytics_events where event_name = 'apply_click' and created_at >= now() - interval '30 days'),
  'shares_30d', (select count(*) from public.analytics_events where event_name = 'share' and created_at >= now() - interval '30 days'),
  'daily', (select json_agg(json_build_object('day', day, 'visitors', visitors, 'views', views) order by day) from daily)
);
$$;

grant execute on function public.metrics_summary() to anon, authenticated;
