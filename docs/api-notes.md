# 외부 API 공식 명세 검증 및 호출 분석 보고서 (api-notes.md)

이 문서는 `AGENTS.md`의 규칙과 최신 공식 문서에 따라 6개 외부 공공/문화 API를 실제로 호출하고, 응답 스키마와 데이터 특이점(좌표 순서, 빈 값, 인코딩, 이상 징후 등)을 정밀 분석한 결과입니다.

---

## 1. 6개 외부 API 프로브 결과 요약

| # | 서비스명 | 환경변수 | 엔드포인트 (최신 공식) | 호출 결과 | 채택 여부 / 특이사항 |
|---|---|---|---|:---:|---|
| 1 | 서울시 문화행사 정보 | `SEOUL_OPEN_API_KEY_CULTURE` | `http://openapi.seoul.go.kr:8088/{KEY}/json/culturalEventInfo/` | **성공 (200 OK)** | `LOT`=경도, `LAT`=위도 역명명 주의 |
| 2 | 서울시 공공서비스예약 | `SEOUL_OPEN_API_KEY_RESERVATION` | `http://openapi.seoul.go.kr:8088/{KEY}/json/ListPublicReservationCulture/` | **성공 (200 OK)** | `X`=경도, `Y`=위도. HTML 엔티티 정제 필수 |
| 3 | 기상청 단기예보 (초단기실황) | `DATA_GO_KR_KEY` | `http://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/getUltraSrtNcst` | **성공 (200 OK)** | LCC 격자변환(서울시청 nx=60, ny=127) 검증 완료 |
| 4 | 한국문화정보원 문화정보 | `DATA_GO_KR_KEY` | `http://apis.data.go.kr/B553457/cultureinfo/period2` | **성공 (200 OK)** | 전국 데이터 반환(`area='서울'` 필터 필요), 빈 좌표 존재 |
| 5 | 한국관광공사 국문관광정보 | `DATA_GO_KR_KEY` | `https://apis.data.go.kr/B551011/KorService2/areaBasedList2` | **성공 (200 OK)** | **KorService2 채택** (`KorService1`은 서비스 폐기/에러 12) |
| 6 | KOPIS 공연예술통합전산망 | `KOPIS_API_KEY` | `https://www.kopis.or.kr/openApi/restful/pblprfr` | **성공 (200 OK)** | **반드시 HTTPS 사용**. 무료 여부는 상세 API에서 확인 |

---

## 2. API별 세부 분석 및 특이점

### 2.1. 서울시 문화행사 정보 (culturalEventInfo)
- **최신 엔드포인트:** `http://openapi.seoul.go.kr:8088/{KEY}/json/culturalEventInfo/{START}/{END}/`
- **응답 형식:** JSON
- **샘플 파일:** [docs/samples/seoul_culture.json](file:///Users/soyeon/Desktop/학교/대학교/2학기/1. 노코드스타트업/기말프로젝트/AI/docs/samples/seoul_culture.json)

#### 주요 필드
- `CODENAME`: 행사 카테고리 (예: '무용', '국악', '연극', '전시/미술', '콘서트' 등)
- `GUNAME`: 서울시 자치구명 (예: '서초구', '종로구')
- `TITLE`: 행사명
- `DATE`: 날짜 범위 텍스트 (예: '2027-02-12~2027-02-28')
- `STRTDATE`, `END_DATE`: 시작/종료 일시 (예: '2027-02-12 00:00:00.0')
- `PLACE`: 개최 장소 (예: '한전아트센터')
- `USE_TRGT`: 관람 연령 대상 (예: '초등학생 이상 관람가')
- `USE_FEE`: 이용 요금 텍스트 (예: 'R 90,000원 / S 70,000원 / A 50,000원')
- `IS_FREE`: 유/무료 구분 문자열 (**'무료'** 또는 **'유료'**)
- `MAIN_IMG`: 포스터 이미지 URL
- `ORG_LINK`: 주최/원문 웹사이트 링크
- `HMPG_ADDR`: 서울문화포털 상세 페이지 링크
- `LOT`: **경도 (Longitude)** - 약 126.8 ~ 127.2 (예: `127.028078834421`)
- `LAT`: **위도 (Latitude)** - 약 37.4 ~ 37.7 (예: `37.4856046634033`)

#### 이상한 점 및 주의사항
1. **좌표 필드 역전 주의**: 필드명이 `LOT`, `LAT`로 되어 있는데, `LOT`가 경도(lng, 127.xx)이고 `LAT`가 위도(lat, 37.xx)입니다. 일반적인 Lat/Lng 순서와 반대이므로 매핑 시 주의해야 합니다.
2. **날짜 문자열 포맷**: `STRTDATE`와 `END_DATE` 뒤에 `.0` 밀리초가 붙어 있으므로 `new Date()` 파싱 시 정제가 권장됩니다.
3. **요금 정보 정규화**: `IS_FREE === '무료'`일 때도 `USE_FEE`에 세부 내용(예: '무료 (사전예약)')이 들어갈 수 있으므로, `isFree` 플래그는 `IS_FREE === '무료'`로 판별하고 `priceText`에 `USE_FEE`를 보존합니다.

---

### 2.2. 서울시 문화행사 공공서비스예약 정보 (ListPublicReservationCulture)
- **최신 엔드포인트:** `http://openapi.seoul.go.kr:8088/{KEY}/json/ListPublicReservationCulture/{START}/{END}/`
- **응답 형식:** JSON
- **샘플 파일:** [docs/samples/seoul_reservation.json](file:///Users/soyeon/Desktop/학교/대학교/2학기/1. 노코드스타트업/기말프로젝트/AI/docs/samples/seoul_reservation.json)

#### 주요 필드
- `SVCID`: 서비스 고유 식별자 (예: `S261020095302613204`)
- `SVCNM`: 예약 서비스명 (예: `2026 백인제가옥 전시해설 예약`)
- `MAXCLASSNM` / `MINCLASSNM`: 대분류('문화체험'), 소분류('전시/관람')
- `SVCSTATNM`: 접수 상태 (예: '접수중', '마감', '접수예정')
- `PAYATNM`: 유/무료 구분 (**'무료'** 또는 **'유료'**)
- `PLACENM`: 장소명 (예: `서울역사박물관>백인제가옥`)
- `AREANM`: 자치구명 (예: '종로구')
- `SVCURL`: 공공서비스예약 신청 링크 (사용자 신청하기 버튼에 직결)
- `RCPTBGNDT`, `RCPTENDDT`: 접수 시작/종료 일시
- `SVCOPNBGNDT`, `SVCOPNENDDT`: 서비스 이용 시작/종료 일시
- `IMGURL`: 대표 이미지 URL
- `X`: **경도 (Longitude)** - 약 126.98...
- `Y`: **위도 (Latitude)** - 약 37.58...
- `DTLCONT`: 상세 내용 텍스트 (HTML 엔티티 및 스타일 포함)

#### 이상한 점 및 주의사항
1. **좌표 체계**: `X`가 경도(Longitude), `Y`가 위도(Latitude)입니다.
2. **HTML 태그 및 엔티티 혼입**: `DTLCONT` 필드에 `&nbsp;`, `&rarr;`, `&ldquo;`, `\r\n`, `\t` 등 포맷 문자열이 대량 포함되어 있습니다. 앱 렌더링 시 HTML 태그 제거 및 텍스트 정제(Strip HTML) 처리가 반드시 필요합니다.
3. **공백 문자 포함**: `USETGTINFO`에 `' 제한없음'`과 같이 선행 공백이 존재하므로 `.trim()` 처리가 필요합니다.

---

### 2.3. 기상청 단기예보 조회서비스 (VilageFcstInfoService_2.0)
- **최신 엔드포인트:**
  - 초단기실황: `http://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/getUltraSrtNcst`
  - 단기예보: `http://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/getVilageFcst`
- **응답 형식:** JSON (`dataType=JSON`)
- **샘플 파일:** [docs/samples/weather.json](file:///Users/soyeon/Desktop/학교/대학교/2학기/1. 노코드스타트업/기말프로젝트/AI/docs/samples/weather.json)

#### 주요 관측 카테고리 (초단기실황)
- `T1H`: 기온 (℃, 예: `6.8`)
- `RN1`: 1시간 강수량 (mm, 예: `0`)
- `PTY`: 강수형태 (`0`: 없음, `1`: 비, `2`: 비/눈, `3`: 눈, `5`: 빗방울, `6`: 빗방울눈날림, `7`: 눈날림)
- `REH`: 습도 (%, 예: `69`)
- `WSD`: 풍속 (m/s, 예: `1.7`)

#### 주요 예보 카테고리 (단기예보 getVilageFcst)
- `TMP`: 1시간 기온 (℃, 예: `10`)
- `SKY`: 하늘상태 (`1`: 맑음, `3`: 구름많음, `4`: 흐림)
- `PTY`: 강수형태 (`0`: 없음, `1`: 비, `2`: 비/눈, `3`: 눈, `4`: 소나기)
- `POP`: 강수확률 (%, 예: `60`)
- `PCP`: 1시간 강수량 (mm)
- `fcstDate`, `fcstTime`: 예보 일자 및 시각 (예: `20261123`, `1500`, `1600`...)
- **샘플 파일:** [docs/samples/weather_forecast.json](file:///Users/soyeon/Desktop/학교/대학교/2학기/1. 노코드스타트업/기말프로젝트/AI/docs/samples/weather_forecast.json)

#### 격자 변환 및 발표 시각 검증
1. **LCC 격자 변환 공식 (Lambert Conformal Conic)**:
   - 위경도(37.5665, 126.9780) 서울시청 기준 -> `nx = 60, ny = 127` 도출 확인 완료.
2. **발표 시각(base_time) 규칙**:
   - `getUltraSrtNcst`(초단기실황): 매시 40분에 발표됩니다. (안전하게 `현재시각 - 45분`의 정시로 계산)
   - `getVilageFcst`(단기예보): 1일 8회(0200, 0500, 0800, 1100, 1400, 1700, 2000, 2300) 발표되며, 발표시각 + 10분 후부터 API 제공됩니다.
3. **추위/비 판정 규칙 (추천 알고리즘 연계)**:
   - 비/눈: `PTY !== '0'` (또는 예보 강수확률 `POP >= 60%`) 이면 실내 행사(전시·박물관 등) 가산점 부여.
   - 추위: `Number(TMP || T1H) <= 5` 이면 실내 행사 우선 가산점 부여.

---

### 2.4. 한국문화정보원 한눈에보는문화정보조회서비스 (cultureinfo)
- **최신 엔드포인트:** `http://apis.data.go.kr/B553457/cultureinfo/period2`
- **응답 형식:** XML (fast-xml-parser로 정규화)
- **샘플 파일:** [docs/samples/kcisa_culture.json](file:///Users/soyeon/Desktop/학교/대학교/2학기/1. 노코드스타트업/기말프로젝트/AI/docs/samples/kcisa_culture.json)

#### 주요 필드
- `seq`: 문화행사 고유 ID (예: `366683`)
- `title`: 행사 제목 (예: `종로구립 박노수미술관 개관12주년 기념전시 「산수&middot;격물」`)
- `startDate`, `endDate`: 시작/종료일 (예: `20250919`, `20261206` YYYYMMDD 형태)
- `place`: 장소명 (예: `종로구립 박노수미술관`, 빈 문자열인 경우 있음)
- `realmName`: 분야 (예: '전시', '교육/체험', '공연' 등)
- `area`: 지역 (전국 단위: '서울', '대구', '부산' 등)
- `sigungu`: 시군구명 (예: '종로구')
- `thumbnail`: 이미지 URL
- `gpsX`: 경도 (예: `126.9667...` 또는 빈 문자열)
- `gpsY`: 위도 (예: `37.5813...` 또는 빈 문자열)

#### 이상한 점 및 주의사항
1. **전국 데이터 반환**: `area` 필드가 제공되므로, 서울 지역 대학생 타겟 앱에서는 **`area === '서울'`** 필터링이 필수적입니다.
2. **좌표 누락(빈 문자열)**: 행사 중 일부는 `gpsX`, `gpsY`가 `""`(빈 문자열)입니다. 좌표가 없을 경우 장소(`place`) 명칭 또는 자치구(`sigungu`) 기본 좌표로 보정하거나 지도 표시에서 제외하는 방어 코드가 필요합니다.
3. **HTML 특수문자**: 제목(`title`)에 `&middot;` 등 HTML 특수문자가 포함되어 있어 디코딩이 필요합니다.

---

### 2.5. 한국관광공사 국문 관광정보 서비스 (KorService1 vs KorService2 비교 분석)
- **검증 엔드포인트:**
  - `KorService1`: `https://apis.data.go.kr/B551011/KorService1/areaBasedList1`
  - `KorService2`: `https://apis.data.go.kr/B551011/KorService2/areaBasedList2`
- **샘플 파일:**
  - 비교 데이터: [docs/samples/kto_tour_comparison.json](file:///Users/soyeon/Desktop/학교/대학교/2학기/1. 노코드스타트업/기말프로젝트/AI/docs/samples/kto_tour_comparison.json)
  - 채택 샘플: [docs/samples/kto_tour.json](file:///Users/soyeon/Desktop/학교/대학교/2학기/1. 노코드스타트업/기말프로젝트/AI/docs/samples/kto_tour.json)

#### KorService1 vs KorService2 호출 비교 결과
| 항목 | KorService1 (areaBasedList1) | KorService2 (areaBasedList2) |
|---|---|---|
| **HTTP 상태 코드** | **400 Bad Request** | **200 OK** |
| **결과 코드 (resultCode)** | `12` (`errMsg: NO_OPENAPI_SERVICE_ERROR`) | `0000` (`resultMsg: OK`) |
| **에러/안내 메시지** | `"해당 오픈API 서비스가 없거나 폐기됨"` | 정상 데이터 반환 (서울 지역 총 648건) |
| **채택 여부** | ❌ 미채택 (폐기/미인가) | **✅ 채택 (최신 표준)** |

#### KorService2 주요 필드
- `contentid`: 관광정보 고유 ID
- `contenttypeid`: 콘텐츠 타입 (12: 관광지, 14: 문화시설, 39: 음식점 등)
- `title`: 시설/상호명 (예: `가막골흑염소요리전문점`)
- `addr1`: 도로명/지번 주소
- `areacode`: 지역코드 (`1`: 서울)
- `sigungucode`: 시군구 코드 (예: `4`)
- `mapx`: **경도 (Longitude)** (예: `126.8518857611`)
- `mapy`: **위도 (Latitude)** (예: `37.5516842628`)
- `firstimage`, `firstimage2`: 썸네일 이미지 (비어있는 경우 있음)

#### 주의사항
- `firstimage`가 비어있는 경우가 빈번하므로 기본 플레이스홀더 이미지가 준비되어야 합니다.
- 행사 주변 제휴/추천 정보 연동 시 `locationBasedList2` 오퍼레이션을 통해 행사 위경도 반경(1~2km) 내 음식점(`contentTypeId=39`) 및 문화시설(`contentTypeId=14`)을 필터링하기에 최적입니다.

---

### 2.6. KOPIS 공연예술통합전산망 (pblprfr)
- **최신 엔드포인트:**
  - 공연 목록: `https://www.kopis.or.kr/openApi/restful/pblprfr`
  - 공연 상세: `https://www.kopis.or.kr/openApi/restful/pblprfr/{mt20id}`
- **응답 형식:** XML
- **샘플 파일:** [docs/samples/kopis.json](file:///Users/soyeon/Desktop/학교/대학교/2학기/1. 노코드스타트업/기말프로젝트/AI/docs/samples/kopis.json)

#### 주요 필드 (목록 & 상세)
- `mt20id`: 공연 고유 ID (예: `PF307130`)
- `prfnm`: 공연명 (예: `T와 F의 로맨스 [대학로]`)
- `genrenm`: 장르 (예: '연극', '대중음악', '서양음악(클래식)')
- `fcltynm`: 공연 시설명 (예: `나인진홀 (구.청년극장)`)
- `prfpdfrom`, `prfpdto`: 공연 기간 (예: `2026.12.23`, `2027.02.27`)
- `poster`: 포스터 이미지 URL
- `pcseguidance` (상세): 가격 정보 안내 (예: `전석 50,000원`, `전석 무료`)

#### 이상한 점 및 주의사항
1. **HTTP 프로토콜 실패 (HTTPS 필수)**: `http://www.kopis.or.kr`로 fetch 시 서버단에서 연결 거부 또는 `fetch failed`가 발생합니다. **반드시 `https://` 보안 프로토콜을 사용**해야 정상 통신이 가능합니다.
2. **무료 공연 판별 구조 및 0건 조회 이유 (중요)**:
   - 공연 목록 API(`pblprfr`)에는 가격 정보가 포함되어 있지 않습니다.
   - 따라서 상세 API(`pblprfr/{mt20id}`)를 호출하여 **`pcseguidance` 문자열 내에 '무료' 또는 '0원'이 포함되어 있는지** 확인해야 합니다.
   - **KOPIS 수집 건수가 기본 목록에서 0건으로 나오는 이유**: 대학생 타겟 문화생활 앱의 기본 필터는 `free=true`입니다. KOPIS에 등록되는 대다수 공연(콘서트, 뮤지컬, 연극 등)은 유료 티켓 판매 공연이므로, 상세 조회를 거치면 `isFree: false`, `priceType: 'paid'`로 분류되어 기본 무료 필터에서 정상적으로 제외됩니다. 이는 오류가 아닌 정상적인 데이터 특성이며, 무료 공연이 등록된 경우에만 정상 노출됩니다.
   - 실시간 상세 N회 호출은 성능 저하를 야기하므로, 서버 배치/캐싱 단계에서 상세 정보를 사전 수집하여 `isFree: true`인 데이터만 필터링하는 파이프라인 설계가 필수적입니다.

---

## 3. 통합 Event 모델 정규화 매핑 규칙

`AGENTS.md`의 표준 `Event` 스키마와 6개 API 데이터 간의 매핑 가이드입니다.

```typescript
export interface Event {
  id: string; // `${source}_${originId}` (예: 'seoul_160198', 'kopis_PF307130')
  source: 'seoul' | 'seoul_reservation' | 'kcisa' | 'kopis';
  title: string;
  category: '전시' | '공연' | '축제' | '교육' | '체험' | '기타';
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  venue: string;
  district: string; // 서울시 자치구 (예: '종로구')
  lat: number; // 위도 (37.4 ~ 37.7)
  lng: number; // 경도 (126.7 ~ 127.2)
  targetAge?: string;
  priceType: 'free' | 'paid' | 'unknown';
  priceText?: string;
  isFree: boolean;
  originalUrl?: string;
  reservationUrl?: string;
  imageUrl?: string;
  description?: string;
}
```

| Event 필드 | 서울시 문화행사 | 서울시 공공예약 | KCISA 문화정보 | KOPIS 공연 |
|---|---|---|---|---|
| **id** | `seoul_${RGSTDATE}_${TITLE}` | `seoul_reservation_${SVCID}` | `kcisa_${seq}` | `kopis_${mt20id}` |
| **lat (위도)** | `Number(item.LAT)` | `Number(item.Y)` | `Number(item.gpsY)` | 시설 API 또는 지오코딩 |
| **lng (경도)** | `Number(item.LOT)` | `Number(item.X)` | `Number(item.gpsX)` | 시설 API 또는 지오코딩 |
| **isFree** | `item.IS_FREE === '무료'` | `item.PAYATNM === '무료'` | 요금조회(상세) | `pcseguidance.includes('무료')` |
| **reservationUrl** | - | `item.SVCURL` | - | - |
| **originalUrl** | `item.ORG_LINK \|\| item.HMPG_ADDR` | `item.SVCURL` | - | - |


---

## 4. 캐싱 아키텍처 및 한계점 (Phase 1 기준)

### 4.1. 서버 인메모리 캐시 적용 현황
- **행사 데이터 (Events)**: `lib/events.ts`에서 서울시 문화행사, 공공예약, 한국문화정보원, KOPIS 4개 소스 병합 데이터를 **6시간 TTL**로 메모리에 캐싱.
- **날씨 데이터 (Weather)**: `lib/sources/kmaWeather.ts`에서 격자(nx, ny)별 기상청 실황 데이터를 **30분 TTL**로 메모리에 캐싱.
- **KOPIS 상세 데이터**: `lib/sources/kopis.ts`에서 상세 가격/무료 판별 결과를 **6시간 TTL**로 메모리에 캐싱하고 동시 요청을 5개 이하로 제한.

### 4.2. 현재 아키텍처의 한계 및 교체 지점
- **서버 재시작/인스턴스 분산 시 초기화**: 현재는 Node.js 런타임의 힙 메모리(`Map`, 전역 변수)에 캐시가 상주하므로, 서버 재시작, 배포, Vercel/서버리스 환경의 다중 컨테이너 환경에서는 캐시가 유지되지 않거나 인스턴스 간 불일치가 발생합니다.
- **배포 및 상용화 시 전환 계획 (Phase 5)**:
  - **Supabase DB 연동 (`events` 테이블)**: Phase 5에서 배치 작업(스케줄러 또는 주기적 크론 함수)을 통해 외부 API를 주기적으로 크롤링하여 `events` 테이블에 UPSERT 저장.
  - **외부 캐시 계층 도입**: 기상청 단기예보 및 빈번한 위치 쿼리는 Supabase Postgres 캐시 테이블 또는 Redis(Upstash Redis)로 전환하여 서버 무상태성(Stateless)과 캐시 지속성을 확보할 예정입니다.
  - 코드 내 교체 지점: `lib/events.ts`의 `fetchAllEvents()`, `getEventById()`, `lib/sources/kmaWeather.ts`의 `getWeather()`.


## 서울시 실시간 도시데이터 — 장소 혼잡도 (2026-11-30 확인)
- 키: `SEOUL_OPEN_API_KEY_CITYDATA` (서버 전용). 공식 샘플 키 `sample`은 광화문·덕수궁만 조회 가능
- 요청: `http://openapi.seoul.go.kr:8088/{KEY}/json/citydata_ppltn/1/5/{AREA_CD 또는 AREA_NM}` — 1회 1개 장소
  - 전체 데이터는 서비스명 `citydata` (교통·주차·지하철 등 포함, 응답 큼). 앱은 가벼운 `citydata_ppltn`만 사용
- 응답(`SeoulRtd.citydata_ppltn[0]`): `AREA_NM`, `AREA_CD`(POI001~), `AREA_CONGEST_LVL`(여유/보통/약간 붐빔/붐빔), `AREA_CONGEST_MSG`, `AREA_PPLTN_MIN/MAX`, `PPLTN_TIME`, `FCST_YN`, `FCST_PPLTN[]`(`FCST_TIME`, `FCST_CONGEST_LVL`, `FCST_PPLTN_MIN/MAX`, 12시간)
- 샘플: `docs/samples/seoul_citydata_ppltn.json`, `docs/samples/seoul_citydata.json`
- 장소 목록: 공식 xlsx 대신 `scripts/build-citydata-places.mjs`로 POI001부터 호출해 이름 + 중심 좌표(지하철역·주차장 좌표 중앙값)를 `lib/data/citydataPlaces.json`에 저장 (116곳, POI128 홍제폭포는 좌표 없어 제외)
- 행사 좌표에서 1.2km 안의 가장 가까운 장소만 표시 → 좌표 있는 행사의 약 68%
- 갱신 5분 → 서버 캐시 5분, 실패 시 직전 값
