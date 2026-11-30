-- ==============================================================================
-- "오늘뭐해" 2차 스키마: 신청 내역 + 인기도(찜·조회 수)
-- Supabase SQL Editor에 전체를 붙여넣고 Run 하세요. 여러 번 실행해도 안전합니다.
-- (관심사는 기존 profiles.interests 컬럼을 그대로 사용합니다)
-- ==============================================================================

-- 1. 신청 내역 (신청하기 버튼으로 외부 예약 페이지로 이동한 기록)
create table if not exists public.applications (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  event_id text not null,
  url text not null,
  event_snapshot jsonb not null default '{}'::jsonb,
  applied_at timestamp with time zone default timezone('utc'::text, now()) not null,
  constraint unique_user_event_application unique (user_id, event_id)
);

create index if not exists idx_applications_user_id on public.applications (user_id);

alter table public.applications enable row level security;

drop policy if exists "사용자는 본인 신청 내역만 조회할 수 있다." on public.applications;
create policy "사용자는 본인 신청 내역만 조회할 수 있다."
  on public.applications for select using (auth.uid() = user_id);

drop policy if exists "사용자는 본인 명의로 신청 내역을 추가할 수 있다." on public.applications;
create policy "사용자는 본인 명의로 신청 내역을 추가할 수 있다."
  on public.applications for insert with check (auth.uid() = user_id);

drop policy if exists "사용자는 본인 신청 내역을 수정할 수 있다." on public.applications;
create policy "사용자는 본인 신청 내역을 수정할 수 있다."
  on public.applications for update using (auth.uid() = user_id);

drop policy if exists "사용자는 본인 신청 내역을 삭제할 수 있다." on public.applications;
create policy "사용자는 본인 신청 내역을 삭제할 수 있다."
  on public.applications for delete using (auth.uid() = user_id);

grant select, insert, update, delete on public.applications to authenticated;

-- 2. 행사 조회 수 (상세 페이지 열람 횟수, 개인 정보 없이 행사별 숫자만 저장)
create table if not exists public.event_views (
  event_id text primary key,
  view_count bigint not null default 0,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 직접 읽기/쓰기는 막고, 아래 함수로만 접근한다
alter table public.event_views enable row level security;
revoke all on public.event_views from anon, authenticated;

-- 조회 수 1 증가 (누구나 호출 가능)
create or replace function public.increment_event_view(p_event_id text)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.event_views (event_id, view_count, updated_at)
  values (left(p_event_id, 200), 1, now())
  on conflict (event_id)
  do update set view_count = public.event_views.view_count + 1, updated_at = now();
$$;

-- 3. 행사별 인기도: 찜 수 + 조회 수 (누가 찜했는지는 노출하지 않고 숫자만 돌려준다)
create or replace function public.event_popularity()
returns table (event_id text, favorite_count bigint, view_count bigint)
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(f.event_id, v.event_id) as event_id,
         coalesce(f.cnt, 0) as favorite_count,
         coalesce(v.view_count, 0) as view_count
  from (select event_id, count(*) as cnt from public.favorites group by event_id) f
  full outer join public.event_views v on v.event_id = f.event_id;
$$;

grant execute on function public.increment_event_view(text) to anon, authenticated;
grant execute on function public.event_popularity() to anon, authenticated;
