-- ==============================================================================
-- 예시 후기(샘플 데이터) 넣기 — 발표·시연용
-- Supabase SQL Editor에 전체를 붙여넣고 Run 하세요. 여러 번 실행해도 중복으로 쌓이지 않습니다.
-- - 로그인할 수 없는 샘플 회원 6명(이메일 *@sample.oneulmwohae.invalid)을 만들고
--   진행 중인 실제 행사 11개에 후기 28개를 넣습니다.
-- - 앱에서는 is_sample = true 후기에 "예시 후기" 라벨이 붙습니다.
-- - 지우려면 remove_sample_reviews.sql 을 실행하세요.
-- ==============================================================================

-- 1. 예시 후기 표시용 컬럼
alter table public.reviews add column if not exists is_sample boolean not null default false;

-- 2. 샘플 회원 (비밀번호가 없어 로그인 불가)

insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change)
values ('00000000-0000-0000-0000-000000000000', '5a3e0000-0000-4000-8000-000000000001', 'authenticated', 'authenticated',
  'sample1@sample.oneulmwohae.invalid', '', now(),
  '{"provider":"email","providers":["email"]}', '{"nickname": "예시 새내기"}', now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into public.profiles (id, email, nickname, student_verified)
values ('5a3e0000-0000-4000-8000-000000000001', 'sample1@sample.oneulmwohae.invalid', '예시 새내기', 'none')
on conflict (id) do nothing;

insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change)
values ('00000000-0000-0000-0000-000000000000', '5a3e0000-0000-4000-8000-000000000002', 'authenticated', 'authenticated',
  'sample2@sample.oneulmwohae.invalid', '', now(),
  '{"provider":"email","providers":["email"]}', '{"nickname": "예시 전시러버"}', now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into public.profiles (id, email, nickname, student_verified)
values ('5a3e0000-0000-4000-8000-000000000002', 'sample2@sample.oneulmwohae.invalid', '예시 전시러버', 'none')
on conflict (id) do nothing;

insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change)
values ('00000000-0000-0000-0000-000000000000', '5a3e0000-0000-4000-8000-000000000003', 'authenticated', 'authenticated',
  'sample3@sample.oneulmwohae.invalid', '', now(),
  '{"provider":"email","providers":["email"]}', '{"nickname": "예시 주말탐방러"}', now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into public.profiles (id, email, nickname, student_verified)
values ('5a3e0000-0000-4000-8000-000000000003', 'sample3@sample.oneulmwohae.invalid', '예시 주말탐방러', 'none')
on conflict (id) do nothing;

insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change)
values ('00000000-0000-0000-0000-000000000000', '5a3e0000-0000-4000-8000-000000000004', 'authenticated', 'authenticated',
  'sample4@sample.oneulmwohae.invalid', '', now(),
  '{"provider":"email","providers":["email"]}', '{"nickname": "예시 공강러"}', now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into public.profiles (id, email, nickname, student_verified)
values ('5a3e0000-0000-4000-8000-000000000004', 'sample4@sample.oneulmwohae.invalid', '예시 공강러', 'none')
on conflict (id) do nothing;

insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change)
values ('00000000-0000-0000-0000-000000000000', '5a3e0000-0000-4000-8000-000000000005', 'authenticated', 'authenticated',
  'sample5@sample.oneulmwohae.invalid', '', now(),
  '{"provider":"email","providers":["email"]}', '{"nickname": "예시 자취생"}', now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into public.profiles (id, email, nickname, student_verified)
values ('5a3e0000-0000-4000-8000-000000000005', 'sample5@sample.oneulmwohae.invalid', '예시 자취생', 'none')
on conflict (id) do nothing;

insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change)
values ('00000000-0000-0000-0000-000000000000', '5a3e0000-0000-4000-8000-000000000006', 'authenticated', 'authenticated',
  'sample6@sample.oneulmwohae.invalid', '', now(),
  '{"provider":"email","providers":["email"]}', '{"nickname": "예시 데이트코스"}', now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into public.profiles (id, email, nickname, student_verified)
values ('5a3e0000-0000-4000-8000-000000000006', 'sample6@sample.oneulmwohae.invalid', '예시 데이트코스', 'none')
on conflict (id) do nothing;

-- 3. 예시 후기

insert into public.reviews (user_id, event_id, rating, content, event_snapshot, is_sample, created_at, updated_at)
values ('5a3e0000-0000-4000-8000-000000000001', 'seoul_159911', 5, '창포원 산책하다가 우연히 봤는데 작품이 공원이랑 잘 어울려요. 사진 찍기 좋아요', '{"title": "[서울시] 서울시 공공미술 작품전시 《평화의 잔상》", "imageUrl": "https://culture.seoul.go.kr/cmmn/file/getImage.do?atchFileId=4288a41a51cd4153b5d35893ab719984&thumb=Y", "startDate": "2026-10-24", "endDate": "2026-12-13", "venue": "서울창포원 일대", "district": "도봉구", "category": "전시", "isFree": true, "priceType": "free"}'::jsonb, true,
  now() - interval '3 days', now() - interval '3 days')
on conflict (user_id, event_id) do update set rating = excluded.rating, content = excluded.content, is_sample = true;

insert into public.reviews (user_id, event_id, rating, content, event_snapshot, is_sample, created_at, updated_at)
values ('5a3e0000-0000-4000-8000-000000000003', 'seoul_159911', 4, '야외라 날씨 좋은 날 가면 최고! 다 보는 데 40분 정도 걸렸어요', '{"title": "[서울시] 서울시 공공미술 작품전시 《평화의 잔상》", "imageUrl": "https://culture.seoul.go.kr/cmmn/file/getImage.do?atchFileId=4288a41a51cd4153b5d35893ab719984&thumb=Y", "startDate": "2026-10-24", "endDate": "2026-12-13", "venue": "서울창포원 일대", "district": "도봉구", "category": "전시", "isFree": true, "priceType": "free"}'::jsonb, true,
  now() - interval '6 days', now() - interval '6 days')
on conflict (user_id, event_id) do update set rating = excluded.rating, content = excluded.content, is_sample = true;

insert into public.reviews (user_id, event_id, rating, content, event_snapshot, is_sample, created_at, updated_at)
values ('5a3e0000-0000-4000-8000-000000000006', 'seoul_159911', 5, '데이트 코스로 강추. 무료인데 생각보다 규모가 커요', '{"title": "[서울시] 서울시 공공미술 작품전시 《평화의 잔상》", "imageUrl": "https://culture.seoul.go.kr/cmmn/file/getImage.do?atchFileId=4288a41a51cd4153b5d35893ab719984&thumb=Y", "startDate": "2026-10-24", "endDate": "2026-12-13", "venue": "서울창포원 일대", "district": "도봉구", "category": "전시", "isFree": true, "priceType": "free"}'::jsonb, true,
  now() - interval '9 days', now() - interval '9 days')
on conflict (user_id, event_id) do update set rating = excluded.rating, content = excluded.content, is_sample = true;

insert into public.reviews (user_id, event_id, rating, content, event_snapshot, is_sample, created_at, updated_at)
values ('5a3e0000-0000-4000-8000-000000000002', 'seoul_160249', 4, '시청역에서 바로라 공강 때 들르기 좋아요. 서울 지도 체험이 은근 재밌음', '{"title": "[서울갤러리] 내친구서울관 기획전시 《서울탐험대》", "imageUrl": "https://culture.seoul.go.kr/cmmn/file/getImage.do?atchFileId=5c1bc81279c747ffaf6193135a57c7c6&thumb=Y", "startDate": "2026-11-20", "endDate": "2027-02-28", "venue": "서울시청 지하1층 내친구서울관 1/2관 사이 로비", "district": "중구", "category": "전시", "isFree": true, "priceType": "free"}'::jsonb, true,
  now() - interval '2 days', now() - interval '2 days')
on conflict (user_id, event_id) do update set rating = excluded.rating, content = excluded.content, is_sample = true;

insert into public.reviews (user_id, event_id, rating, content, event_snapshot, is_sample, created_at, updated_at)
values ('5a3e0000-0000-4000-8000-000000000004', 'seoul_160249', 3, '아이들 위주 전시라 대학생한테는 살짝 짧게 느껴졌어요', '{"title": "[서울갤러리] 내친구서울관 기획전시 《서울탐험대》", "imageUrl": "https://culture.seoul.go.kr/cmmn/file/getImage.do?atchFileId=5c1bc81279c747ffaf6193135a57c7c6&thumb=Y", "startDate": "2026-11-20", "endDate": "2027-02-28", "venue": "서울시청 지하1층 내친구서울관 1/2관 사이 로비", "district": "중구", "category": "전시", "isFree": true, "priceType": "free"}'::jsonb, true,
  now() - interval '5 days', now() - interval '5 days')
on conflict (user_id, event_id) do update set rating = excluded.rating, content = excluded.content, is_sample = true;

insert into public.reviews (user_id, event_id, rating, content, event_snapshot, is_sample, created_at, updated_at)
values ('5a3e0000-0000-4000-8000-000000000005', 'seoul_160249', 4, '비 오는 날 실내에서 시간 보내기 괜찮았어요', '{"title": "[서울갤러리] 내친구서울관 기획전시 《서울탐험대》", "imageUrl": "https://culture.seoul.go.kr/cmmn/file/getImage.do?atchFileId=5c1bc81279c747ffaf6193135a57c7c6&thumb=Y", "startDate": "2026-11-20", "endDate": "2027-02-28", "venue": "서울시청 지하1층 내친구서울관 1/2관 사이 로비", "district": "중구", "category": "전시", "isFree": true, "priceType": "free"}'::jsonb, true,
  now() - interval '8 days', now() - interval '8 days')
on conflict (user_id, event_id) do update set rating = excluded.rating, content = excluded.content, is_sample = true;

insert into public.reviews (user_id, event_id, rating, content, event_snapshot, is_sample, created_at, updated_at)
values ('5a3e0000-0000-4000-8000-000000000002', 'seoul_160261', 5, '작품마다 설명이 친절해서 미술 잘 몰라도 재밌게 봤어요', '{"title": "[서울시립미술관 서소문본관] 요모조모 이슬기", "imageUrl": "https://culture.seoul.go.kr/cmmn/file/getImage.do?atchFileId=bd245910fb6b4757b46d634497cb3400&thumb=Y", "startDate": "2026-11-26", "endDate": "2027-02-28", "venue": "서울시립미술관 서소문본관 1층 전시실", "district": "중구", "category": "전시", "isFree": true, "priceType": "free"}'::jsonb, true,
  now() - interval '1 days', now() - interval '1 days')
on conflict (user_id, event_id) do update set rating = excluded.rating, content = excluded.content, is_sample = true;

insert into public.reviews (user_id, event_id, rating, content, event_snapshot, is_sample, created_at, updated_at)
values ('5a3e0000-0000-4000-8000-000000000001', 'seoul_160261', 5, '서소문본관은 늘 무료라 좋아요. 이번 전시 색감이 특히 예뻐요', '{"title": "[서울시립미술관 서소문본관] 요모조모 이슬기", "imageUrl": "https://culture.seoul.go.kr/cmmn/file/getImage.do?atchFileId=bd245910fb6b4757b46d634497cb3400&thumb=Y", "startDate": "2026-11-26", "endDate": "2027-02-28", "venue": "서울시립미술관 서소문본관 1층 전시실", "district": "중구", "category": "전시", "isFree": true, "priceType": "free"}'::jsonb, true,
  now() - interval '4 days', now() - interval '4 days')
on conflict (user_id, event_id) do update set rating = excluded.rating, content = excluded.content, is_sample = true;

insert into public.reviews (user_id, event_id, rating, content, event_snapshot, is_sample, created_at, updated_at)
values ('5a3e0000-0000-4000-8000-000000000006', 'seoul_160261', 4, '주말 오후엔 사람이 좀 많아요. 평일 추천!', '{"title": "[서울시립미술관 서소문본관] 요모조모 이슬기", "imageUrl": "https://culture.seoul.go.kr/cmmn/file/getImage.do?atchFileId=bd245910fb6b4757b46d634497cb3400&thumb=Y", "startDate": "2026-11-26", "endDate": "2027-02-28", "venue": "서울시립미술관 서소문본관 1층 전시실", "district": "중구", "category": "전시", "isFree": true, "priceType": "free"}'::jsonb, true,
  now() - interval '7 days', now() - interval '7 days')
on conflict (user_id, event_id) do update set rating = excluded.rating, content = excluded.content, is_sample = true;

insert into public.reviews (user_id, event_id, rating, content, event_snapshot, is_sample, created_at, updated_at)
values ('5a3e0000-0000-4000-8000-000000000003', 'seoul_160261', 5, '덕수궁 돌담길이랑 묶어서 가면 반나절 코스 완성', '{"title": "[서울시립미술관 서소문본관] 요모조모 이슬기", "imageUrl": "https://culture.seoul.go.kr/cmmn/file/getImage.do?atchFileId=bd245910fb6b4757b46d634497cb3400&thumb=Y", "startDate": "2026-11-26", "endDate": "2027-02-28", "venue": "서울시립미술관 서소문본관 1층 전시실", "district": "중구", "category": "전시", "isFree": true, "priceType": "free"}'::jsonb, true,
  now() - interval '10 days', now() - interval '10 days')
on conflict (user_id, event_id) do update set rating = excluded.rating, content = excluded.content, is_sample = true;

insert into public.reviews (user_id, event_id, rating, content, event_snapshot, is_sample, created_at, updated_at)
values ('5a3e0000-0000-4000-8000-000000000002', 'seoul_160113', 4, '광화문 교보 지하라 접근성 최고. 동양화 좋아하면 꼭 가보세요', '{"title": "[교보아트스페이스] 동양화에 기운 Hearts Inclined to Ink", "imageUrl": "https://culture.seoul.go.kr/cmmn/file/getImage.do?atchFileId=7951b5354d1946df8576ae18328ac8c8&thumb=Y", "startDate": "2026-11-03", "endDate": "2026-12-13", "venue": "교보아트스페이스", "district": "종로구", "category": "전시", "isFree": true, "priceType": "free"}'::jsonb, true,
  now() - interval '3 days', now() - interval '3 days')
on conflict (user_id, event_id) do update set rating = excluded.rating, content = excluded.content, is_sample = true;

insert into public.reviews (user_id, event_id, rating, content, event_snapshot, is_sample, created_at, updated_at)
values ('5a3e0000-0000-4000-8000-000000000004', 'seoul_160113', 4, '규모는 작지만 조용해서 쉬어 가기 좋았어요', '{"title": "[교보아트스페이스] 동양화에 기운 Hearts Inclined to Ink", "imageUrl": "https://culture.seoul.go.kr/cmmn/file/getImage.do?atchFileId=7951b5354d1946df8576ae18328ac8c8&thumb=Y", "startDate": "2026-11-03", "endDate": "2026-12-13", "venue": "교보아트스페이스", "district": "종로구", "category": "전시", "isFree": true, "priceType": "free"}'::jsonb, true,
  now() - interval '6 days', now() - interval '6 days')
on conflict (user_id, event_id) do update set rating = excluded.rating, content = excluded.content, is_sample = true;

insert into public.reviews (user_id, event_id, rating, content, event_snapshot, is_sample, created_at, updated_at)
values ('5a3e0000-0000-4000-8000-000000000006', 'seoul_160011', 5, '밤에 조명 켜지면 분위기 진짜 좋아요. 크리스마스 데이트 장소로 딱', '{"title": "[강서구] 2026 마곡위시빌리지", "imageUrl": "https://culture.seoul.go.kr/cmmn/file/getImage.do?atchFileId=0449aa10563b442c8a4bb7e5c4e87570&thumb=Y", "startDate": "2026-11-27", "endDate": "2026-12-28", "venue": "마곡문화거리(발산역 1번 출구 앞 광장)", "district": "강서구", "category": "축제", "isFree": true, "priceType": "free"}'::jsonb, true,
  now() - interval '1 days', now() - interval '1 days')
on conflict (user_id, event_id) do update set rating = excluded.rating, content = excluded.content, is_sample = true;

insert into public.reviews (user_id, event_id, rating, content, event_snapshot, is_sample, created_at, updated_at)
values ('5a3e0000-0000-4000-8000-000000000003', 'seoul_160011', 4, '포토존이 많아요. 발산역 1번 출구 바로 앞이라 찾기 쉬움', '{"title": "[강서구] 2026 마곡위시빌리지", "imageUrl": "https://culture.seoul.go.kr/cmmn/file/getImage.do?atchFileId=0449aa10563b442c8a4bb7e5c4e87570&thumb=Y", "startDate": "2026-11-27", "endDate": "2026-12-28", "venue": "마곡문화거리(발산역 1번 출구 앞 광장)", "district": "강서구", "category": "축제", "isFree": true, "priceType": "free"}'::jsonb, true,
  now() - interval '4 days', now() - interval '4 days')
on conflict (user_id, event_id) do update set rating = excluded.rating, content = excluded.content, is_sample = true;

insert into public.reviews (user_id, event_id, rating, content, event_snapshot, is_sample, created_at, updated_at)
values ('5a3e0000-0000-4000-8000-000000000005', 'seoul_160011', 3, '주말 저녁엔 사람이 많아서 사진 찍으려면 기다려야 해요', '{"title": "[강서구] 2026 마곡위시빌리지", "imageUrl": "https://culture.seoul.go.kr/cmmn/file/getImage.do?atchFileId=0449aa10563b442c8a4bb7e5c4e87570&thumb=Y", "startDate": "2026-11-27", "endDate": "2026-12-28", "venue": "마곡문화거리(발산역 1번 출구 앞 광장)", "district": "강서구", "category": "축제", "isFree": true, "priceType": "free"}'::jsonb, true,
  now() - interval '2 days', now() - interval '2 days')
on conflict (user_id, event_id) do update set rating = excluded.rating, content = excluded.content, is_sample = true;

insert into public.reviews (user_id, event_id, rating, content, event_snapshot, is_sample, created_at, updated_at)
values ('5a3e0000-0000-4000-8000-000000000001', 'seoul_160229', 4, '작은 갤러리인데 작가님이 직접 설명해 주셔서 좋았어요', '{"title": "전시 [보늬]", "imageUrl": "https://culture.seoul.go.kr/cmmn/file/getImage.do?atchFileId=9f404e27b55743e1a8c2012064c4ab4a&thumb=Y", "startDate": "2026-11-30", "endDate": "2026-12-05", "venue": "갤러리 지하", "district": "마포구", "category": "전시", "isFree": true, "priceType": "free"}'::jsonb, true,
  now() - interval '0 days', now() - interval '0 days')
on conflict (user_id, event_id) do update set rating = excluded.rating, content = excluded.content, is_sample = true;

insert into public.reviews (user_id, event_id, rating, content, event_snapshot, is_sample, created_at, updated_at)
values ('5a3e0000-0000-4000-8000-000000000004', 'seoul_160229', 5, '공강 시간에 잠깐 보기 딱 좋은 크기예요', '{"title": "전시 [보늬]", "imageUrl": "https://culture.seoul.go.kr/cmmn/file/getImage.do?atchFileId=9f404e27b55743e1a8c2012064c4ab4a&thumb=Y", "startDate": "2026-11-30", "endDate": "2026-12-05", "venue": "갤러리 지하", "district": "마포구", "category": "전시", "isFree": true, "priceType": "free"}'::jsonb, true,
  now() - interval '1 days', now() - interval '1 days')
on conflict (user_id, event_id) do update set rating = excluded.rating, content = excluded.content, is_sample = true;

insert into public.reviews (user_id, event_id, rating, content, event_snapshot, is_sample, created_at, updated_at)
values ('5a3e0000-0000-4000-8000-000000000003', 'seoul_reservation_S261120094235570725', 5, '해설 들으니까 한옥이 완전 다르게 보여요. 예약 필수!', '{"title": "2026 백인제가옥 전시해설 예약", "imageUrl": "https://yeyak.seoul.go.kr/web/common/file/FileDown.do?file_id=1795135382767OCXEBG8T9YJD3K87PE9CGAET9", "startDate": "2026-12-01", "endDate": "2026-12-31", "venue": "서울역사박물관>백인제가옥", "district": "종로구", "category": "전시", "isFree": true, "priceType": "free"}'::jsonb, true,
  now() - interval '5 days', now() - interval '5 days')
on conflict (user_id, event_id) do update set rating = excluded.rating, content = excluded.content, is_sample = true;

insert into public.reviews (user_id, event_id, rating, content, event_snapshot, is_sample, created_at, updated_at)
values ('5a3e0000-0000-4000-8000-000000000002', 'seoul_reservation_S261120094235570725', 5, '북촌 가는 길에 들렀는데 해설사님 설명이 재밌어요', '{"title": "2026 백인제가옥 전시해설 예약", "imageUrl": "https://yeyak.seoul.go.kr/web/common/file/FileDown.do?file_id=1795135382767OCXEBG8T9YJD3K87PE9CGAET9", "startDate": "2026-12-01", "endDate": "2026-12-31", "venue": "서울역사박물관>백인제가옥", "district": "종로구", "category": "전시", "isFree": true, "priceType": "free"}'::jsonb, true,
  now() - interval '8 days', now() - interval '8 days')
on conflict (user_id, event_id) do update set rating = excluded.rating, content = excluded.content, is_sample = true;

insert into public.reviews (user_id, event_id, rating, content, event_snapshot, is_sample, created_at, updated_at)
values ('5a3e0000-0000-4000-8000-000000000005', 'seoul_reservation_S261120094235570725', 4, '시간 맞춰 가야 해서 조금 일찍 도착하는 걸 추천해요', '{"title": "2026 백인제가옥 전시해설 예약", "imageUrl": "https://yeyak.seoul.go.kr/web/common/file/FileDown.do?file_id=1795135382767OCXEBG8T9YJD3K87PE9CGAET9", "startDate": "2026-12-01", "endDate": "2026-12-31", "venue": "서울역사박물관>백인제가옥", "district": "종로구", "category": "전시", "isFree": true, "priceType": "free"}'::jsonb, true,
  now() - interval '12 days', now() - interval '12 days')
on conflict (user_id, event_id) do update set rating = excluded.rating, content = excluded.content, is_sample = true;

insert into public.reviews (user_id, event_id, rating, content, event_snapshot, is_sample, created_at, updated_at)
values ('5a3e0000-0000-4000-8000-000000000002', 'seoul_reservation_S261121095141967694', 5, '딜쿠샤 이야기가 흥미로워요. 무료 해설이라니 감사할 따름', '{"title": "딜쿠샤 전시해설 사전예약 (12월)", "imageUrl": "https://yeyak.seoul.go.kr/web/common/file/FileDown.do?file_id=17952224753071SM2NDUPDZQ8GLEYYC4LP5WDM", "startDate": "2026-12-01", "endDate": "2026-12-31", "venue": "딜쿠샤", "district": "종로구", "category": "전시", "isFree": true, "priceType": "free"}'::jsonb, true,
  now() - interval '4 days', now() - interval '4 days')
on conflict (user_id, event_id) do update set rating = excluded.rating, content = excluded.content, is_sample = true;

insert into public.reviews (user_id, event_id, rating, content, event_snapshot, is_sample, created_at, updated_at)
values ('5a3e0000-0000-4000-8000-000000000006', 'seoul_reservation_S261121095141967694', 4, '언덕길이라 편한 신발 꼭 신고 가세요', '{"title": "딜쿠샤 전시해설 사전예약 (12월)", "imageUrl": "https://yeyak.seoul.go.kr/web/common/file/FileDown.do?file_id=17952224753071SM2NDUPDZQ8GLEYYC4LP5WDM", "startDate": "2026-12-01", "endDate": "2026-12-31", "venue": "딜쿠샤", "district": "종로구", "category": "전시", "isFree": true, "priceType": "free"}'::jsonb, true,
  now() - interval '9 days', now() - interval '9 days')
on conflict (user_id, event_id) do update set rating = excluded.rating, content = excluded.content, is_sample = true;

insert into public.reviews (user_id, event_id, rating, content, event_snapshot, is_sample, created_at, updated_at)
values ('5a3e0000-0000-4000-8000-000000000004', 'seoul_reservation_S261111104932355493', 5, 'VR 체험 퀄리티가 생각보다 좋아요. 친구랑 같이 가면 더 재밌음', '{"title": "[서울퓨처랩] 12월 | VR 우주 탐험대", "imageUrl": "https://yeyak.seoul.go.kr/web/common/file/FileDown.do?file_id=17943617968168RHEHZW1Y7DN2ZW68X6A9MJ0A", "startDate": "2026-12-01", "endDate": "2026-12-31", "venue": "서울퓨처랩 체험관", "district": "강서구", "category": "교육", "isFree": true, "priceType": "free"}'::jsonb, true,
  now() - interval '2 days', now() - interval '2 days')
on conflict (user_id, event_id) do update set rating = excluded.rating, content = excluded.content, is_sample = true;

insert into public.reviews (user_id, event_id, rating, content, event_snapshot, is_sample, created_at, updated_at)
values ('5a3e0000-0000-4000-8000-000000000001', 'seoul_reservation_S261111104932355493', 4, '예약 경쟁이 좀 있어요. 열리자마자 신청하세요', '{"title": "[서울퓨처랩] 12월 | VR 우주 탐험대", "imageUrl": "https://yeyak.seoul.go.kr/web/common/file/FileDown.do?file_id=17943617968168RHEHZW1Y7DN2ZW68X6A9MJ0A", "startDate": "2026-12-01", "endDate": "2026-12-31", "venue": "서울퓨처랩 체험관", "district": "강서구", "category": "교육", "isFree": true, "priceType": "free"}'::jsonb, true,
  now() - interval '6 days', now() - interval '6 days')
on conflict (user_id, event_id) do update set rating = excluded.rating, content = excluded.content, is_sample = true;

insert into public.reviews (user_id, event_id, rating, content, event_snapshot, is_sample, created_at, updated_at)
values ('5a3e0000-0000-4000-8000-000000000005', 'seoul_reservation_S261124121421814869', 4, '도심에서 새 관찰이라니 신선했어요. 망원경도 빌려줘요', '{"title": "여의샛강생태공원 깃털 탐사대", "imageUrl": "https://yeyak.seoul.go.kr/web/common/file/FileDown.do?file_id=1795490061396KHEO783JO4A8M5VZZX2196SC7", "startDate": "2026-12-01", "endDate": "2026-12-26", "venue": "여의샛강생태체험관(여의도샛강생태공원 방문자센터)", "district": "영등포구", "category": "체험", "isFree": true, "priceType": "free"}'::jsonb, true,
  now() - interval '3 days', now() - interval '3 days')
on conflict (user_id, event_id) do update set rating = excluded.rating, content = excluded.content, is_sample = true;

insert into public.reviews (user_id, event_id, rating, content, event_snapshot, is_sample, created_at, updated_at)
values ('5a3e0000-0000-4000-8000-000000000003', 'seoul_reservation_S261124121421814869', 3, '겨울이라 바람이 차요. 따뜻하게 입고 가세요', '{"title": "여의샛강생태공원 깃털 탐사대", "imageUrl": "https://yeyak.seoul.go.kr/web/common/file/FileDown.do?file_id=1795490061396KHEO783JO4A8M5VZZX2196SC7", "startDate": "2026-12-01", "endDate": "2026-12-26", "venue": "여의샛강생태체험관(여의도샛강생태공원 방문자센터)", "district": "영등포구", "category": "체험", "isFree": true, "priceType": "free"}'::jsonb, true,
  now() - interval '7 days', now() - interval '7 days')
on conflict (user_id, event_id) do update set rating = excluded.rating, content = excluded.content, is_sample = true;

insert into public.reviews (user_id, event_id, rating, content, event_snapshot, is_sample, created_at, updated_at)
values ('5a3e0000-0000-4000-8000-000000000004', 'seoul_160314', 5, '청소년극인데 어른이 봐도 생각할 거리가 많아요', '{"title": "[청소년극 단막극 연작] 동물X사람X공룡", "imageUrl": "https://culture.seoul.go.kr/cmmn/file/getImage.do?atchFileId=bbbb8bdc08be4674818c864340efa4c8&thumb=Y", "startDate": "2026-12-01", "endDate": "2026-12-13", "venue": "아르코꿈밭극장", "district": "종로구", "category": "공연", "isFree": true, "priceType": "free"}'::jsonb, true,
  now() - interval '1 days', now() - interval '1 days')
on conflict (user_id, event_id) do update set rating = excluded.rating, content = excluded.content, is_sample = true;

insert into public.reviews (user_id, event_id, rating, content, event_snapshot, is_sample, created_at, updated_at)
values ('5a3e0000-0000-4000-8000-000000000006', 'seoul_160314', 4, '대학로 데이트하면서 보기 좋았어요. 러닝타임이 짧아서 부담 없음', '{"title": "[청소년극 단막극 연작] 동물X사람X공룡", "imageUrl": "https://culture.seoul.go.kr/cmmn/file/getImage.do?atchFileId=bbbb8bdc08be4674818c864340efa4c8&thumb=Y", "startDate": "2026-12-01", "endDate": "2026-12-13", "venue": "아르코꿈밭극장", "district": "종로구", "category": "공연", "isFree": true, "priceType": "free"}'::jsonb, true,
  now() - interval '3 days', now() - interval '3 days')
on conflict (user_id, event_id) do update set rating = excluded.rating, content = excluded.content, is_sample = true;
