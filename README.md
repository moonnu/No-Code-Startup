# 오늘뭐해 (OneulMwohae)
> "오늘 뭐 하지?"의 답을, 돈 한 푼 안 들이고 내 위치·날씨에 맞춰 바로 찾아주는 서울 대학생용 무료 문화생활 큐레이션 웹앱

---

## 1. 프로젝트 소개
- **타겟**: 서울 지역 대학생(20대 초중반), 용돈 부담 없이 알찬 데이트/문화생활을 즐기고 싶은 분
- **모바일 퍼스트 반응형**: 스마트폰 환경(390px 기준) 최적화 및 데스크톱 중앙 정렬 뷰
- **핵심 가치**:
  - 흩어진 서울시/공공 무료 행사 정보를 한곳에서 검색
  - 사용자 위치와 실시간 날씨를 반영한 스마트 추천 행사 3개
  - 로그인 없이도 모든 행사 검색, 추천, 지도 확인 가능
  - 찜하기, 후기 작성, 대학생 인증을 통한 맞춤형 내 활동 관리

---

## 2. 기술 스택
- **프론트엔드/풀스택**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4
- **지도**: Leaflet + OpenStreetMap (divIcon 기반 커스텀 핀, SSR 방지 동적 로딩)
- **백엔드/인증/DB**: Supabase (Postgres, Google/Kakao OAuth, Row Level Security)
- **외부 공공 API (Server-Only)**:
  - 서울시 문화행사 정보 (`culturalEventInfo`)
  - 서울시 공공서비스예약 (`ListPublicReservationCulture`)
  - 기상청 단기예보 및 초단기실황 (`VilageFcstInfoService_2.0`)
  - 한국문화정보원 문화정보 (`cultureinfo`)
  - 한국관광공사 국문관광정보 (`KorService2`)
  - 공연예술통합전산망 (`KOPIS`)

---

## 3. 시작하기 (실행 방법)

### 3.1 패키지 설치
```bash
npm install
```

### 3.2 환경변수 설정
`.env.example`을 참고하여 루트 경로에 `.env.local` 파일을 생성하고 키를 입력합니다.
```bash
# 서울 열린데이터광장
SEOUL_OPEN_API_KEY_CULTURE=your_key
SEOUL_OPEN_API_KEY_RESERVATION=your_key

# 공공데이터포털
DATA_GO_KR_KEY=your_key

# 공연예술통합전산망
KOPIS_API_KEY=your_key

# Supabase (소셜 로그인 및 찜/후기 연동)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
```
> ※ Supabase 설정의 구체적인 절차는 [docs/auth-setup.md](docs/auth-setup.md) 가이드를 참고하세요.

### 3.3 실행 및 테스트
```bash
# 단위 테스트 실행
npm test

# 프로덕션 빌드 검증
npm run build

# 로컬 개발 서버 실행
npm run dev
```

---

## 4. 프로젝트 폴더 구조
```
├── app/
│   ├── api/                 # 서버 전용 Route Handlers (events, weather, nearby, recommend, favorites, reviews)
│   ├── auth/callback/       # Supabase OAuth 콜백 라우트
│   ├── events/              # 행사 찾기 목록 (/events) 및 상세 (/events/[id])
│   ├── map/                 # 내 주변 지도 전체화면 (/map)
│   ├── me/                  # 내 활동 (/me)
│   ├── onboarding/          # 신규 회원 닉네임 및 대학생 인증 온보딩 (/onboarding)
│   ├── layout.tsx           # 루트 레이아웃 (Pretendard CDN, 반응형)
│   └── page.tsx             # 홈 화면
├── components/
│   ├── auth/                # 로그인 바텀시트, 온보딩, AuthContext
│   ├── common/              # EventCard, PriceBadge, Badge, Chip, Skeleton, EmptyState, Toast, BottomSheet 등
│   ├── events/              # 행사 필터, 최근검색어, 후기 바텀시트, 상세 클라이언트
│   ├── home/                # 홈 큐레이션 컨텐츠
│   ├── layout/              # AppHeader, BottomNav, AppShell
│   └── map/                 # EventMap (Leaflet 기반 교체 가능 지도 컴포넌트)
├── docs/
│   ├── api-notes.md         # 외부 API 명세 및 0건 원인 분석 보고서
│   ├── auth-setup.md        # Supabase 및 소셜 로그인 단계별 설정 가이드
│   └── PROGRESS.md          # 기능 개발 진척도 체크리스트
├── hooks/
│   └── useGeolocation.ts    # 위치 감지 및 서울시청 자동 폴백 훅
├── lib/
│   ├── events.ts            # 행사 수집·중복제거·검색·캐싱 코어
│   ├── recommend.ts         # 날씨/위치/관심사 기반 추천 알고리즘
│   ├── sources/             # 외부 API별 전용 클라이언트 (seoul, kma, kto, kcisa, kopis)
│   ├── supabase/            # Supabase 브라우저/서버 클라이언트 유틸
│   ├── types.ts             # 통합 Event 및 데이터 타입 정의
│   └── utils/               # 날씨 격자 변환, 거리 계산, 이미지 정규화, 날짜 유틸
├── supabase/
│   └── migrations/          # Postgres 스키마 및 RLS DDL (20261123_init_schema.sql)
└── test/                    # 단위 테스트 (날씨, 거리 변환, 추천 로직, 이미지 정규화 등)
```

---

## 5. 알려진 한계 및 추후 고도화 지점 (Known Limitations)
1. **서버 인메모리 캐시**: 현재 행사 수집 데이터는 서버의 메모리(RAM)에 6시간 TTL로 캐시되므로, 서버 프로세스 재시작 시 최초 1회 외부 API 병렬 재수집 시간이 소요될 수 있습니다. (추후 Redis 또는 Supabase cron 배치 테이블로 이전 가능)
2. **장소 혼잡도 분석**: 서울시 실시간 인구혼잡도 데이터 연동을 위한 UI 및 TODO 주석이 마련되어 있으며, 현재는 "준비 중" 라벨이 노출됩니다.
3. **제휴 쿠폰 시스템**: 대학생 대상 주변 상권 할인 쿠폰 바우처 연동을 위한 UI가 마련되어 있으며, 현재는 "제휴 쿠폰 준비 중" 라벨로 안내됩니다.
4. **대학생 이메일 인증**: 현재 단계에서는 대학교 공식 이메일(`.ac.kr`) 정규식 형식 검증 후 `pending` 상태로 등록되며, 실제 메일함으로 6자리 인증 코드를 발송하는 SMTP/발송 시스템은 추후 연동 지점(`TODO(integration)`)으로 남겨져 있습니다.
