# 프로젝트: 대학생 무료 문화생활 앱 (가칭 "오늘뭐해")

## 한 줄 정의
"오늘 뭐 하지?"의 답을, 돈 한 푼 안 들이고 내 위치·날씨에 맞춰 바로 찾아주는 서울 대학생용 무료 문화생활 큐레이션 웹앱.

## 타겟
서울 지역 대학생(20대 초중반). 용돈이 부족해 무료 전시·공연·행사를 찾는 사람, 데이트 코스·주말 나들이를 즉흥적으로 찾는 사람. 모바일 사용이 압도적이므로 **모바일 퍼스트 반응형**으로 만든다.

## 핵심 가치
- 흩어진 무료 행사 정보를 한곳에서 검색
- 위치·날씨·관심사를 반영한 추천 행사 3개 (메인 홈 노출)
- 후기·별점·장소 혼잡도·제휴 쿠폰을 상세 페이지에서 확인
- **로그인 없이도 조회/검색/추천 이용 가능**. 찜·공유·신청·후기 쓰기를 누를 때만 로그인 요구하고, 로그인 후 원래 화면/기능으로 복귀.

## 기술 스택 (변경하지 말 것)
- Next.js (App Router) + TypeScript + Tailwind CSS
- 지도: Leaflet + OpenStreetMap (API 키 불필요). 지도 컴포넌트는 교체 가능하도록 분리
- 백엔드/DB/인증: Supabase (소셜 로그인: 카카오·구글, Postgres)
- 외부 API 호출은 **반드시 서버(Route Handler `app/api/*`)에서만** 한다. 브라우저에서 외부 API/키를 직접 호출하지 않는다.
- 외부 API 응답은 Supabase 테이블 또는 서버 메모리 캐시에 저장(캐싱)하고, 앱은 우리가 정규화한 데이터만 사용한다.

## 보안 규칙 (절대 준수)
- API 키는 `.env.local`에만 둔다. 소스코드·로그·README·커밋에 키를 절대 쓰지 않는다.
- `.gitignore`에 `.env*`를 반드시 포함한다. `.env.example`에는 키 이름만 두고 값은 비운다.
- 클라이언트에 노출되는 변수(NEXT_PUBLIC_*)에는 외부 공공 API 키를 넣지 않는다.

## 환경변수 이름
SEOUL_OPEN_API_KEY_CULTURE=         # 서울 열린데이터광장 - 서울시 문화행사 정보
SEOUL_OPEN_API_KEY_RESERVATION=     # 서울 열린데이터광장 - 문화행사 공공서비스예약 정보
DATA_GO_KR_KEY=                     # 공공데이터포털(기상청 단기예보, 한눈에보는문화정보, 한국관광공사 국문관광정보 공통)
KOPIS_API_KEY=                      # 공연예술통합전산망(KOPIS)
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=          # 서버 전용

## 외부 API 정의
1. 서울시 문화행사 정보 (서울 열린데이터광장, 서비스명 culturalEventInfo)
   - 형식: http://openapi.seoul.go.kr:8088/{KEY}/json/culturalEventInfo/{START}/{END}/
   - 주요 필드: CODENAME(분류), GUNAME(자치구), TITLE, DATE, PLACE, ORG_NAME, USE_TRGT(대상), USE_FEE(요금), ORG_LINK(원문 링크), MAIN_IMG, STRTDATE, END_DATE, IS_FREE(유무료), LOT/LAT(좌표 — 위도/경도 순서가 헷갈리므로 실제 응답을 보고 서울 범위(위도≈37.4~37.7, 경도≈126.7~127.2)에 맞게 검증·보정할 것)
   - 1회 최대 1000건. 페이지를 나눠 수집.
2. 서울시 문화행사 공공서비스예약 정보 (서울 열린데이터광장, 서비스명 ListPublicReservationCulture)
   - 주요 필드: SVCID, SVCNM, PAYATNM(유무료), PLACENM, SVCURL(신청 링크), RCPTBGNDT/RCPTENDDT(접수기간), X/Y(좌표), IMGURL, USETGTINFO
   - 용도: "신청하기" 버튼 연결, 예약이 필요한 무료 행사 보강
3. 기상청 단기예보 조회서비스 (공공데이터포털, 엔드포인트 base: http://apis.data.go.kr/1360000/VilageFcstInfoService_2.0)
   - 사용: getUltraSrtNcst(초단기실황), getVilageFcst(단기예보)
   - 위경도 → 기상청 격자(nx, ny) 변환 함수(Lambert Conformal Conic, DFS 방식)를 직접 구현할 것
   - base_date/base_time 규칙(발표시각 기준)을 정확히 지킬 것. 비·추위 판정: PTY(강수형태)≠0 이면 비/눈, T1H/TMP ≤ 5℃ 이면 추위
4. 한눈에보는문화정보조회서비스 (한국문화정보원, 공공데이터포털, 예: http://apis.data.go.kr/B553457/cultureinfo 의 기간별/지역별/분야별/상세 조회)
   - 용도: 서울시 데이터에 없는 전시·공연 보강, 분야(realm) 필터
5. 한국관광공사 국문 관광정보 서비스 (공공데이터포털, 예: http://apis.data.go.kr/B551011/KorService2)
   - 사용: locationBasedList(위치기반), areaBasedList, searchFestival(행사), detailCommon
   - 용도: 행사 주변 카페·식당·관광지 추천(제휴 쿠폰 영역의 1차 데이터)
6. KOPIS 공연예술통합전산망 (http://www.kopis.or.kr/openApi/restful/pblprfr, XML 응답)
   - 사용: 공연 목록(pblprfr), 공연 상세(pblprfr/{mt20id}), 지역코드 서울=11
   - 무료 공연 판별: 상세의 pcseguidance(가격 정보)에 "무료"가 포함된 것만 무료로 분류
   - XML → JSON 파싱 필요

※ 위 엔드포인트·파라미터는 기억에 기반한 것이므로, 구현 전에 각 API의 최신 공식 문서를 웹에서 확인하고 다르면 공식 문서를 따른다. 확인 결과를 `docs/api-notes.md`에 정리한다.

## 데이터 모델 (통합 Event 스키마)
모든 외부 API 응답을 아래 형태로 정규화한다.
Event {
  id (source + 원본ID), source('seoul'|'seoul_reservation'|'kcisa'|'kopis'),
  title, category('전시'|'공연'|'축제'|'교육'|'체험'|'기타'), 
  startDate, endDate, venue, district(자치구), lat, lng,
  targetAge, priceType('free'|'paid'|'unknown'), priceText,
  isFree(boolean), originalUrl, reservationUrl, imageUrl, description
}
- 중복 행사(제목+기간+장소 유사)는 병합한다.
- 무료 앱이므로 기본 목록은 priceType='free'만. 'unknown'은 "요금 미확인" 라벨로 구분 노출(사용자 필터로 포함 가능).
- 종료된 행사는 제외.

## 화면/기능 구조 (IA)
- 비로그인 영역: 홈(추천 3개) · 행사 찾기(검색/필터/목록/지도) · 행사 상세
- 로그인 영역: 내 활동(찜한 행사, 내 후기·별점, 알림, 설정, 프로필, 대학생 인증[선택])
- 공통: 행사 상세(여러 메뉴에서 연결) · 로그인/회원가입(소셜) · 원래 화면 복귀
- 하단 탭 네비게이션: 홈 / 행사 찾기 / 지도 / 내 활동

## 핵심 플로우
앱 실행 → 홈(추천 행사 3개, 비로그인 가능) → [직접 검색 | 추천 행사 선택] → 행사 목록(정렬: 거리순·인기순·별점순) ↔ 지도 보기 → 행사 상세 → (찜/공유/신청/후기 쓰기 시도) → 로그인 여부 확인 → 미로그인이면 소셜 로그인 → 신규 회원이면 회원가입(소셜 정보로 계정 생성)+대학생 인증(선택·건너뛰기 가능) → 로그인 완료 → **원래 기능으로 복귀** → 기능 실행 → 완료 안내 → 내 활동에 저장
- 소셜 인증 실패 시 "인증에 실패했어요. 다시 시도해 주세요" 안내 후 소셜 로그인 선택 화면으로 복귀.
- 찜/공유/신청/후기 모두 "열람만"일 때는 로그인을 요구하지 않는다.

## 추천 로직 (홈 3개)
점수 = 관심사 일치 + 인기도(찜·조회) + 현재 위치와의 거리 + 날씨 적합도
- 비/추위(예보 기준) → 실내 행사(전시·박물관 등) 가산점
- 맑음 → 야외 행사 가산점
- 위치 권한 거부 시 서울 시청 기준 + "위치를 켜면 더 정확해요" 안내
- 관심사 미설정 시 인기/무료/날씨만으로 추천
- 추천 이유를 한 줄로 표시 (예: "비 오는 날, 가까운 실내 전시")

## 디자인 원칙
- 20대 대학생 감성: 밝고 깔끔, 카드형 UI, 큰 썸네일, 둥근 모서리
- "무료" 배지를 눈에 띄게, 요금 미확인은 회색 배지
- 한글 폰트는 Pretendard 사용. 다크모드는 이번 범위에서 제외.
- 접근성: 터치 영역 44px 이상, 이미지 alt 필수, 대비 4.5:1 이상

## 작업 규칙
- 큰 작업 전에는 Implementation Plan을 먼저 작성하고, 내가 승인한 뒤에 구현한다.
- 각 Phase 종료 시 Walkthrough(무엇을 만들었고 어떻게 확인했는지)와 스크린샷을 남긴다.
- 실제 API 응답을 확인하지 않고 필드명을 추측해 코딩하지 않는다. 먼저 호출해 샘플 응답을 저장(`docs/samples/`)하고 확인한 뒤 타입을 만든다.
- API 실패/한도초과 시 앱이 죽지 않도록 캐시 데이터 또는 빈 상태 UI로 폴백한다.
- 쿠폰·혼잡도 등 아직 데이터 소스가 없는 기능은 **목(mock) 데이터 + "준비 중" 라벨**로 만들고, 실제 연동 지점을 `TODO(integration)` 주석으로 남긴다.
- 모든 화면 문구는 한국어.

## API 확정 사항 (Phase 0 검증 결과)
- 한국관광공사: KorService2 사용 (KorService1은 서비스 오류로 사용 불가)
- KOPIS: https 필수, 무료 여부는 상세 조회(mt20id)로 판별
- 서울시 문화행사: LOT=경도, LAT=위도 (이름과 반대)
- 서울시 공공서비스예약: X=경도, Y=위도, DTLCONT는 HTML 제거 필요
- 한눈에보는문화정보: 전국 데이터이므로 서울 필터링 필수, gpsX/gpsY가 빈 값인 경우 있음
- 기상청: 초단기실황(getUltraSrtNcst)과 단기예보(getVilageFcst) 모두 호출 성공, 서울시청 격자 nx=60, ny=127

