-- ==============================================================================
-- 대학생 무료 문화생활 앱 ("오늘뭐해") - Phase 1 초기 데이터베이스 스키마
-- 작성일: 2026-11-23
-- 용도: Phase 5에서 Supabase 연동 시 적용할 마이그레이션 DDL
-- ==============================================================================

-- 1. 사용자 프로필 테이블 (auth.users 확장)
create table if not exists public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  email text,
  nickname text,
  interests text[] default '{}'::text[], -- 관심 카테고리 (예: {'전시', '공연'})
  is_student_verified boolean default false not null, -- 대학생 인증 여부
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. 통합 행사 테이블 (수집·정규화된 Event)
create table if not exists public.events (
  id text primary key, -- source_originId (예: 'seoul_160198', 'kopis_PF307216')
  source text not null check (source in ('seoul', 'seoul_reservation', 'kcisa', 'kopis')),
  title text not null,
  category text not null check (category in ('전시', '공연', '축제', '교육', '체험', '기타')),
  start_date date not null,
  end_date date not null,
  venue text not null,
  district text not null,
  lat double precision not null,
  lng double precision not null,
  target_age text,
  price_type text not null default 'free' check (price_type in ('free', 'paid', 'unknown')),
  price_text text,
  is_free boolean default true not null,
  original_url text,
  reservation_url text,
  image_url text,
  description text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 인덱스 생성
create index if not exists idx_events_dates on public.events (start_date, end_date);
create index if not exists idx_events_category on public.events (category);
create index if not exists idx_events_district on public.events (district);
create index if not exists idx_events_is_free on public.events (is_free);
create index if not exists idx_events_lat_lng on public.events (lat, lng);

-- 3. 찜한 행사 테이블 (favorites)
create table if not exists public.favorites (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  event_id text references public.events(id) on delete cascade not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  constraint unique_user_event_favorite unique (user_id, event_id)
);

create index if not exists idx_favorites_user_id on public.favorites (user_id);
create index if not exists idx_favorites_event_id on public.favorites (event_id);

-- 4. 후기 및 별점 테이블 (reviews)
create table if not exists public.reviews (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  event_id text references public.events(id) on delete cascade not null,
  rating smallint not null check (rating between 1 and 5),
  comment text not null, -- 한 줄 후기
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create index if not exists idx_reviews_event_id on public.reviews (event_id);
create index if not exists idx_reviews_user_id on public.reviews (user_id);

-- ==============================================================================
-- Row Level Security (RLS) 정책
-- ==============================================================================

-- 1. profiles RLS
alter table public.profiles enable row level security;

create policy "사용자는 본인 프로필을 조회할 수 있다."
  on public.profiles for select
  using (auth.uid() = id);

create policy "사용자는 본인 프로필을 생성/수정할 수 있다."
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "사용자는 본인 프로필을 업데이트할 수 있다."
  on public.profiles for update
  using (auth.uid() = id);

-- 2. events RLS (비로그인 사용자도 자유롭게 조회 가능, 관리는 서버 서비스롤만)
alter table public.events enable row level security;

create policy "누구나 행사를 조회할 수 있다."
  on public.events for select
  using (true);

create policy "서버 서비스 롤만 행사를 삽입/수정/삭제할 수 있다."
  on public.events for all
  using (auth.role() = 'service_role');

-- 3. favorites RLS (본인 찜 목록만 제어)
alter table public.favorites enable row level security;

create policy "사용자는 본인의 찜 목록만 조회할 수 있다."
  on public.favorites for select
  using (auth.uid() = user_id);

create policy "사용자는 본인 계정으로 찜을 추가할 수 있다."
  on public.favorites for insert
  with check (auth.uid() = user_id);

create policy "사용자는 본인의 찜을 취소할 수 있다."
  on public.favorites for delete
  using (auth.uid() = user_id);

-- 4. reviews RLS (누구나 조회 가능, 작성을 본인만)
alter table public.reviews enable row level security;

create policy "누구나 행사 후기를 조회할 수 있다."
  on public.reviews for select
  using (true);

create policy "로그인한 사용자는 본인 명의로 후기를 작성할 수 있다."
  on public.reviews for insert
  with check (auth.uid() = user_id);

create policy "사용자는 본인이 작성한 후기를 수정할 수 있다."
  on public.reviews for update
  using (auth.uid() = user_id);

create policy "사용자는 본인이 작성한 후기를 삭제할 수 있다."
  on public.reviews for delete
  using (auth.uid() = user_id);
