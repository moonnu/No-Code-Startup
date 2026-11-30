# 개발 진행 현황 (PROGRESS.md)

- 최종 업데이트: 2026-11-23
- 진행 방식: 계획서 작성 없이 즉시 순차 구현, 각 섹션 완료 시 git commit, npm test & npm run build 검증

---

## 1. 공통 UI와 홈 화면
- [x] 모바일 퍼스트 레이아웃 (max-w-[430px] 중앙 정렬, Pretendard 폰트 CDN, 터치 영역 44px 이상)
- [x] 상단 헤더 및 하단 탭 네비게이션 (홈, 행사 찾기, 지도, 내 활동 / 인라인 SVG)
- [x] 공통 컴포넌트: EventCard, PriceBadge, Badge, Chip, Skeleton, EmptyState, ErrorState, Toast, BottomSheet
- [x] 이미지 fallback 및 http -> https 정규화, 일반 img 사용
- [x] 위치 훅 useGeolocation (실패/거부 시 서울시청 폴백)
- [x] 홈 화면 (날씨 한 줄, 위치 폴백 배너, 추천 3개(/api/recommend), 직접 검색하기 버튼, 날씨 실패 시 폴백)

## 2. 행사 찾기 (/events)와 지도 (/map)
- [x] 검색창 (키워드) + 최근 검색어 (localStorage 최대 5개, 개별 삭제)
- [x] 필터 바텀시트 (가격 무료만 기본 ON/요금 미확인 토글, 날짜, 관람 연령, 자치구, 분야) 및 적용 필터 칩
- [x] 행사 목록 (정렬: 거리순/인기순/별점순, 무한 스크롤 IntersectionObserver, 쿼리스트링 연동, 0건 시 제안)
- [x] 목록 ↔ 지도 뷰 전환 토글
- [x] Leaflet + OpenStreetMap dynamic import (SSR 방지, divIcon, 내 위치/행사 마커, 미니 카드)
- [x] 교체 가능한 EventMap 인터페이스 (components/map/EventMap.tsx)
- [x] /map 전체화면 지도 탭

## 3. 행사 상세 (/events/[id])
- [x] 서버 컴포넌트 상세 조회 (lib/events getEventById, generateMetadata OG 태그, notFound)
- [x] 행사 정보 (이미지, 배지, 제목, 일정, 장소, 대상, 이용요금, 원문 링크, 정제된 설명)
- [x] 부가 정보 (미니맵 Leaflet, 좌표 기반 날씨 /api/weather, 혼잡도 '준비 중', 주변 식당·카페 /api/nearby + '제휴 쿠폰 준비 중')
- [x] 후기 목록 (최신/별점순), 평균 별점, 비슷한 행사 추천 (/api/events)
- [x] 하단 고정 액션 바 (찜하기 토글, 링크 복사 공유하기, 신청하기 링크, 후기 쓰기 바텀시트) + requireAuth 연동

## 4. 로그인·회원가입 (Supabase Auth)
- [x] 패키지 설치 (@supabase/supabase-js, @supabase/ssr) 및 lib/supabase 클라이언트/서버 유틸
- [x] Supabase 미설정 시에도 조회/검색/추천 정상 동작 + 액션 시 안내 토스트
- [x] requireAuth (sessionStorage에 {returnTo, action, eventId} 저장 후 소셜 로그인 바텀시트 열기)
- [x] 소셜 로그인 (/auth/callback 세션 교환, 신규 profiles 생성 -> /onboarding 또는 returnTo)
- [x] /onboarding (닉네임 확인 + .ac.kr 대학생 인증 pending 처리 + 이전 액션 자동 실행 복귀)
- [x] useAuth 전역 인증 훅

## 5. 데이터·내 활동
- [x] supabase/migrations 수정 (favorites, reviews에 event_snapshot jsonb 컬럼 추가, RLS 정책)
- [x] 찜 및 후기 CRUD API 라우트 및 집계 (평균 별점, 후기 수)
- [x] /events 인기순/별점순 Supabase 연동 (미연동 시 fallback)
- [x] /me 화면 (비로그인 유도, 찜한 행사 목록, 내 후기/별점 관리, 알림 '준비 중', 로그아웃, 프로필/대학생 인증 상태)

## 6. 데이터 품질 수정 (기존 서버 코드 개선)
- [x] lib/recommend.ts 추천 이유 문구 개선 (야외 행사만 '야외', 전시/공연/교육은 중립 문구) + 단위 테스트
- [x] lib/events.ts kcisa, kopis 소스 0건 원인 분석 및 수정 (오류 로깅, 필터링 점검, api-notes.md 갱신)
- [x] lib/sources/tourApi.ts: tong.visitkorea.or.kr 이미지 https 정규화
- [x] 단위 테스트 전체(10개 + 신규) 통과 확인

## 7. 문서·환경
- [x] .env.example 정리 (NEXT_PUBLIC_SUPABASE_* 추가, 불필요한 키 검토)
- [x] docs/auth-setup.md 초보자용 단계별 가이드 작성
- [x] README.md 최신화 (실행 방법, 환경변수, 폴더 구조, 한계점)

## 8. 마무리 검증
- [x] npm test 전체 통과 (13개 테스트 전원 통과)
- [x] npm run build 성공 (모든 정적/동적 라우트 정상 생성)
- [x] 개발 서버 실행 후 curl로 /, /events, /map, /me, /events/[실제 id] HTTP 200 검증 완료

## 9. UI 리디자인 (2026-11-30)
레퍼런스(동네 생활 앱의 깔끔한 리스트형 UI)를 참고해 표현 레이어만 다시 만들었다. 기능·API·데이터 흐름은 그대로.
- [x] 디자인 토큰 정리 (`app/globals.css`): 브랜드 색 1개(`brand-*`), 무채색 `ink-*`/`line`/`surface`
- [x] 이모지 아이콘 → 라인 SVG 아이콘 (`components/common/Icon.tsx`, 외부 패키지 없음)
- [x] 플로팅 필 하단 탭, 큰 제목 헤더, 사진 위 오버레이 헤더 버튼
- [x] EventCard 가로 리스트형(기본) / 추천용 큰 카드(featured) / 지도 플로팅 카드(floating), D-n 마감·신청 가능 태그
- [x] 홈: 기준 위치 헤더, 날씨 필, 분야 바로가기 그리드, 추천 3개 가로 스크롤, 가까운 무료 행사, "행사 찾기" 플로팅 버튼
- [x] 행사 찾기: 검색바 + 분야 칩 + 필터, 정렬 텍스트 토글, 검색창 포커스 시 최근 검색 목록
- [x] 상세: 정사각 대표 이미지, 정보 목록, 섹션 구분, 하단 고정 바(찜 / 후기 쓰기 / 신청하기)
- [x] 지도: 전체 화면 지도 + 상단 검색 필, 흰색 필 마커(선택 시 검정)
- [x] 내 활동: 회색 배경 위 흰 카드 묶음(프로필 / 찜·후기·알림 / 설정)
- [x] 확인: `tsc` 통과, `npm test` 13개 통과, `npm run build` 성공, 개발 서버 + 헤드리스 크롬 모바일 스크린샷(`docs/screenshots/redesign/`)

## 10. 아이폰 Safe Area 대응 (2026-11-30)
- [x] `viewport-fit=cover` + `themeColor`, 홈 화면 추가 시 앱처럼 열리도록 `appleWebApp` 설정 (`app/layout.tsx`)
- [x] Safe Area 변수(`--safe-top/bottom/left/right`)와 레이아웃 변수(`--header-h`, `--nav-space`, `--action-bar-space`), 유틸리티(`pt-safe`, `pb-safe`, `px-safe`, `pb-nav`, `top-below-header`) 추가 (`app/globals.css`)
- [x] 헤더(상단 노치/다이내믹 아일랜드), 하단 탭·플로팅 버튼·토스트·상세 하단 바(홈 인디케이터), 지도 오버레이와 Leaflet 컨트롤, 바텀시트 높이·여백에 적용
- [x] iOS 입력창 자동 확대 방지(입력 글자 16px 이상), `100vh` → `dvh`, 더블탭 확대 지연 제거
- [x] 확인: iPhone 15 Pro(393×852) 에뮬레이션 + safe area(위 59px/아래 34px) 주입 스크린샷(`docs/screenshots/iphone/`, 분홍 띠 = safe area), `tsc`·`npm test`·`npm run build` 통과

## 11. 피드백 반영 (2026-11-30)
- [x] 상세 필터 날짜 범위: iOS date input 고유 너비로 넘치던 문제 → 직접 그린 날짜 칸 + 투명 네이티브 input(달력 선택기 유지), 요일 표시·날짜 지우기
- [x] 상세 필터 자치구: 회색 배경 박스 제거, 분야와 같은 테두리 버튼(선택 시 검정)
- [x] 홈 상단: 검색 버튼·"근처" 문구 제거, 위치 이름을 누르면 위치 선택 시트(현재 위치 / 25개 자치구). 선택은 localStorage에 저장되어 홈·행사 찾기·지도에 함께 적용
- [x] 홈 날씨: 날씨별 색 카드(아이콘·기온·하늘상태·한 줄 추천·습도/강수)
- [x] 지도: 목록 버튼 제거, "가까운 무료 행사 N개" 칩 → 가까운 순 바텀시트, 내 위치 버튼(GPS 위치로 이동), 모바일 지도에선 확대 버튼 숨김
- [x] 거리 표시 개선: 1km 미만은 m 단위, 거리를 메타 정보 맨 앞에 표시
- [x] 데이터 보정: 좌표가 없어 시청 좌표로 채워진 행사는 거리순 정렬에서 맨 뒤, 거리 미표시, 지도 마커 제외(`hasRealCoords`)
- [x] 확인: iPhone 15 Pro 에뮬레이션 스크린샷(필터·위치 선택·지도 목록), 자치구 선택 후 홈 반영 확인, `tsc`·`npm test`·`npm run build` 통과

## 12. 검색창·내 활동 배경·임시 로그인 (2026-11-30)
- [x] 행사 찾기 검색창 포커스 시 윗부분 잘림: 바깥쪽 포커스 링이 위 sticky 헤더(z-40)에 2px 가려지던 문제 → 안쪽 링(ring-inset) + 위 여백
- [x] 내 활동 Safe Area 배경: 페이지별로 `<html>` 배경과 `theme-color`를 회색으로 맞추는 `usePageBackground` 훅 (페이지 이탈 시 원복)
- [x] 임시 로그인(체험 모드): Supabase 미설정 시 로그인 시트에 "임시 로그인" 버튼, 찜·후기·프로필은 `lib/demoStore.ts`(localStorage)에 저장, 로그인 전에 누른 기능으로 바로 복귀, 내 활동에 "임시 로그인 · 이 기기에만 저장돼요" 표시, 로그아웃 지원
  - TODO(integration): 소셜 로그인 연결 후 `AuthContext`의 `showDemoLogin` 조건으로 끄기
- [x] 확인: 상세에서 찜 → 로그인 시트 → 임시 로그인 → 찜 채워짐 → 내 활동에 찜 1개 표시까지 자동 테스트, `tsc`·`npm test`·`npm run build` 통과

---

## 13. 관심사 설정 (2026-11-30)
- 정보구조도·린 캔버스의 "관심사 반영 추천"을 채움. 로그인 없이 쓸 수 있도록 이 기기(localStorage)에 저장.
- 관심사 목록: 분야(전시·공연·축제·교육·체험) + 주제(미술·사진·음악·클래식·국악·연극·뮤지컬·영화·역사·독서·공예·과학) — `lib/interests.ts`
- 홈 "오늘의 추천" 아래에 관심사 칩 + 바꾸기 버튼, 미설정 시 "관심사를 고르면 더 잘 맞춰드려요" 버튼 → `InterestPickerSheet`
- 내 활동 설정에 "관심사" 행 추가 (같은 시트 사용)
- 홈이 `/api/recommend?interests=...`로 전달 → 추천 이유에 "관심사(미술) 일치" 표시
- 추천 이유의 거리 표기를 `formatDistance`로 통일하고, 좌표 없는 행사는 거리 생략
- 확인: 관심사 없음/미술·사진/공연·음악으로 API 결과가 바뀌는 것 확인, tsc·테스트 13개·빌드 통과, 스크린샷 `docs/screenshots/interests/`
- TODO(integration): Supabase 연결 후 profiles.interests에 저장해 기기 간 동기화

## 14. 날씨 필터·신청 로그인/기록 (2026-11-30)
- 날씨 맞춤 필터: 상세 필터에 "상관없음 / 실내 / 야외" 추가 → `/api/events?place=indoor|outdoor`. 판별은 추천과 같은 `isIndoorEvent`/`isOutdoorEvent` 사용 (실내는 야외 판정 행사 제외)
  - 확인: 무료 419건 → 실내 238건 / 야외 163건
- 신청하기: 예약 링크가 있는 행사는 로그인 확인 → 내 활동 "신청" 탭에 기록 → 신청 페이지 열기 (정보구조도의 로그인 지점과 일치)
  - 로그인 직후에는 브라우저 팝업 차단을 피하려고 "신청 페이지 열기" 버튼이 있는 안내 시트를 띄움
  - 예약 링크가 없는 행사의 "원문 보기"는 열람이므로 로그인 없이 바로 이동
- 공유하기: 사용자 결정에 따라 로그인 없이 링크 복사 유지
- 내 활동 탭: 찜 / 후기 / 신청 / 알림 (4개). 신청 기록에서 신청 페이지 다시 열기·기록 삭제 가능
- TODO(integration): 신청 기록은 이 기기(localStorage) 저장 → Supabase applications 테이블로 이전
- 스크린샷 `docs/screenshots/apply-weather/`

## 15. Supabase 연결 + 이메일 로그인 (2026-11-30)
- Supabase 프로젝트 생성·스키마 실행·`.env.local` 연결 완료 (anon/publishable 키로 profiles·favorites·reviews 접근 확인)
- 소셜 로그인 대신 이메일 + 비밀번호 로그인을 먼저 도입 (사용자 결정). 카카오·구글 버튼은 "SNS 로그인 (준비 중)"으로 남김 — `SOCIAL_LOGIN_READY` (TODO(integration))
- 로그인 시트(`components/auth/LoginSheet.tsx`): 로그인 / 회원가입(닉네임·이메일·비밀번호) / 대학생 인증(선택·건너뛰기) / 비밀번호 찾기
  - 로그인·가입 후 로그인 전에 누르던 기능(찜·후기·신청)을 이어서 실행 → 정보구조도의 "원래 기능으로 복귀" 유지
  - 가입 직후 profiles 행 생성(`ensureProfile`) — 찜·후기 FK 때문에 필수
  - Supabase "Confirm email"이 켜져 있으면 "메일을 확인해 주세요" 안내 → 메일 링크 → `/auth/callback` → 신규면 `/onboarding`
- 비밀번호 재설정: 메일 링크 → `/auth/callback?next=/auth/reset` → `/auth/reset`에서 새 비밀번호 저장
- `/auth/callback`의 `next`를 앱 내부 경로만 허용 (외부 사이트로 리다이렉트 방지)
- Supabase가 연결되면 남아 있던 임시 로그인(체험 모드) 세션은 자동 종료
- 미확인: 실제 가입·로그인 (계정 생성은 사용자가 직접 확인)

## 16. 관심사·신청 내역 DB 저장 + 진짜 인기도 (2026-11-30)
- 새 SQL: `supabase/migrations/20261130_applications_popularity.sql` (Supabase SQL Editor에서 실행)
  - `applications` 테이블 + RLS(본인 것만)
  - `event_views` 테이블(행사별 조회 수, 직접 접근 차단) + `increment_event_view(event_id)` 함수
  - `event_popularity()` 함수: 행사별 찜 수·조회 수만 반환 (누가 찜했는지는 노출 안 함)
- 관심사: 로그인하면 `profiles.interests`에 저장, 로그인 시 계정 값으로 맞춤(계정이 비어 있으면 기기 값을 올림)
- 신청 내역: 로그인 계정이면 `applications` 테이블, 임시 로그인이면 기기. 기기에 남은 기록은 로그인 후 계정으로 이동
- 인기도: 찜 1개 = 조회 3회. 행사 상세를 열 때 조회 수 +1(같은 탭에서 한 번만)
  - 인기순 정렬: 인기 점수 → 시작일 가까운 순 → 출처 우선순위 (기존엔 Supabase 연결 시 정렬이 안 되던 문제도 해결)
  - 홈 추천: 인기도 가산점 최대 15점, 찜 2명 이상이면 이유에 "· 찜 N명"
  - 서버에서 1분 캐시 (`lib/popularity.ts`)
- SQL 실행 전에도 앱은 기존처럼 동작(인기도 0, 신청 내역은 기기 저장)하도록 폴백
- 테스트 14개 통과 (인기도 테스트 추가)

## 17. 예시 후기(샘플 데이터) (2026-11-30)
- `supabase/seed/sample_reviews.sql`: 로그인 불가 샘플 회원 6명(*@sample.oneulmwohae.invalid) + 진행 중인 실제 행사 11개에 후기 28개
  - `reviews.is_sample` 컬럼 추가, 상세 화면 후기에 회색 "예시 후기" 라벨
  - 여러 번 실행해도 중복으로 쌓이지 않음
- `supabase/seed/remove_sample_reviews.sql`: 샘플 회원 삭제 → 프로필·후기·찜이 함께 삭제 (실제 회원 데이터는 그대로)
- 후기 API는 `select('*')`로 바꿔 SQL 실행 전에도 오류 없이 동작

## 18. 장소 혼잡도 실연동 (2026-11-30)
- 서울시 실시간 도시데이터(citydata_ppltn) 연동 — 상세 "장소 혼잡도"의 "준비 중"을 실제 데이터로 교체
  - `/api/congestion?lat&lng` → 1.2km 안 가장 가까운 서울 주요 장소의 혼잡도·인구 범위·안내 문구·12시간 예보 (5분 캐시)
  - 화면: 단계 색상 칩, "약 4천~5천명", 시간대별 예보 막대, "지금 가기 좋은 때예요 / 20시쯤 가면 덜 붐벼요"
  - 근처에 주요 장소가 없거나 실패하면 섹션 숨김 (앱은 그대로)
- 장소 116곳 좌표: `scripts/build-citydata-places.mjs` → `lib/data/citydataPlaces.json`
- 새 환경변수 `SEOUL_OPEN_API_KEY_CITYDATA` (`.env.example`에 이름만 추가, Vercel에도 등록 필요)
- 스크린샷 `docs/screenshots/congestion/`

## 19. 핵심 지표 기록 (2026-12-01)
- 새 SQL: `supabase/migrations/20261201_analytics.sql`
  - `analytics_events` 테이블: 누구나 insert만 가능, 읽기 불가 (회원 id는 본인 것만)
  - `metrics_summary()` 함수: 지표 숫자만 반환 (샘플 회원 제외)
- 기록하는 행동 (`lib/analytics.ts` → `track()`): app_open(방문당 1회), recommend_impression·recommend_click(홈 추천), search(검색어·필터), event_view, favorite_add, review_submit, apply_click, share, signup, login
  - 이름·이메일·위치는 저장하지 않음. 기기별 무작위 anon_id + 방문별 session_id + (로그인 시) 회원 id
- 지표 화면 `/stats` (하단 탭에는 없음, 검색엔진 색인 제외)
  - 가입자 수, DAU/WAU/MAU, D7 리텐션(첫 방문 7~13일째 재방문), 추천 → 상세 전환율, 검색 후 상세 도달률, 찜·후기 수, 신청·공유, 14일 방문 그래프
  - 제휴 쿠폰 사용은 "준비 중"

## 막힘 / 이슈 기록
*(발생 시 원인 기록)*
- (해결, 2026-11-30) `npm run build`(`--webpack`) 결과물에 Tailwind 스타일이 빠지던 문제: Tailwind 로더가 Turbopack 규칙에만 등록돼 있었음. `postcss.config.mjs` + `@tailwindcss/postcss`로 교체해 빌드·개발 서버 모두 PostCSS로 처리. 빌드 CSS에 유틸리티 클래스 포함 및 `next start` 화면 확인.
- 일부 행사 제목에 `&middot;` 같은 HTML 엔티티가 그대로 노출됨 (원본 데이터 정규화 단계에서 디코딩 필요, 미수정)
