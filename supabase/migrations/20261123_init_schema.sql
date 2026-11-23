-- ==============================================================================
-- 대학생 무료 문화생활 앱 ("오늘뭐해") - 데이터베이스 스키마
-- ==============================================================================

-- 1. 사용자 프로필 테이블 (auth.users 확장)
create table if not exists public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  email text,
  nickname text,
  interests text[] default '{}'::text[], -- 관심 카테고리 (예: {'전시', '공연'})
  student_verified text default 'none' check (student_verified in ('none', 'pending', 'verified')), -- 대학생 인증 상태
  school_email text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. 찜한 행사 테이블 (favorites)
-- 행사 데이터는 서버 메모리 캐시에서 오므로 foreign key 없이 event_id(text)와 표시용 event_snapshot(jsonb) 저장
create table if not exists public.favorites (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  event_id text not null,
  event_snapshot jsonb not null default '{}'::jsonb, -- 제목, 이미지, 기간, 장소, 카테고리, 무료여부 등
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  constraint unique_user_event_favorite unique (user_id, event_id)
);

create index if not exists idx_favorites_user_id on public.favorites (user_id);
create index if not exists idx_favorites_event_id on public.favorites (event_id);

-- 3. 후기 및 별점 테이블 (reviews)
create table if not exists public.reviews (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  event_id text not null,
  rating smallint not null check (rating between 1 and 5),
  content text not null, -- 한 줄 후기
  event_snapshot jsonb not null default '{}'::jsonb, -- 표시용 스냅샷
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  constraint unique_user_event_review unique (user_id, event_id)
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

create policy "사용자는 본인 프로필을 생성할 수 있다."
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "사용자는 본인 프로필을 업데이트할 수 있다."
  on public.profiles for update
  using (auth.uid() = id);

-- 2. favorites RLS (본인 행만 쓰기/수정/삭제)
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

-- 3. reviews RLS (후기 조회는 모두 가능, 본인 행만 쓰기/수정/삭제)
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
