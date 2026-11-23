# Supabase 연동 및 소셜 로그인 설정 가이드 (auth-setup.md)

이 문서는 "오늘뭐해" 앱에서 찜하기, 후기 작성, 대학생 인증 기능을 사용하기 위해 **Supabase 프로젝트를 생성하고 구글/카카오 소셜 로그인을 연동하는 전체 단계**를 초보자도 쉽게 따라 할 수 있도록 정리한 가이드입니다.

---

## 1단계: Supabase 프로젝트 생성하기

1. [Supabase 공식 홈페이지](https://supabase.com/)에 접속하여 가입 후 로그인합니다.
2. 대시보드 우측 상단의 **[New Project]** 버튼을 클릭합니다.
3. 프로젝트 생성 정보를 입력합니다:
   - **Name**: `oneulmwohae` (또는 원하는 이름)
   - **Database Password**: 안전한 비밀번호 입력 (메모해 두세요)
   - **Region**: `Northeast (Seoul)` 선택 (가장 빠릅니다)
   - **Pricing Plan**: `Free` 선택
4. **[Create new project]** 버튼을 클릭하고 약 1~2분 정도 데이터베이스 생성이 완료될 때까지 대기합니다.

---

## 2단계: 데이터베이스 테이블 생성 (SQL 실행)

1. Supabase 좌측 사이드바 메뉴에서 **[SQL Editor]** 아이콘을 클릭합니다.
2. 상단의 **[+ New query]** 버튼을 누릅니다.
3. 프로젝트 내 `supabase/migrations/20261123_init_schema.sql` 파일의 전체 내용을 복사하여 SQL 입력 창에 붙여넣습니다.
4. 우측 하단의 **[Run]** (또는 Ctrl+Enter / Cmd+Enter) 버튼을 클릭합니다.
5. 하단에 `Success. No rows returned` 메시지가 뜨면 `profiles`, `favorites`, `reviews` 테이블과 RLS(Row Level Security) 정책이 정상 등록된 것입니다.

---

## 3단계: 소셜 로그인(OAuth) 설정하기

### 3.1 Google 소셜 로그인 설정

1. [Google Cloud Console](https://console.cloud.google.com/)에 접속하여 새 프로젝트를 만듭니다.
2. **API 및 서비스 > OAuth 동의 화면**으로 이동하여 앱 이름(`오늘뭐해`), 사용자 지원 이메일을 입력하고 저장합니다.
3. **API 및 서비스 > 사용자 인증 정보**로 이동하여 **[+ 사용자 인증 정보 만들기] > [OAuth 클라이언트 ID]**를 선택합니다.
   - 애플리케이션 유형: **웹 애플리케이션**
   - 승인된 리디렉션 URI(Authorized redirect URIs):
     - Supabase 대시보드의 **Authentication > Providers > Google** 항목에서 제공하는 **Callback URL (for OAuth)**을 복사하여 붙여넣습니다.
       (형식: `https://<YOUR-PROJECT-REF>.supabase.co/auth/v1/callback`)
4. 발급된 **클라이언트 ID**와 **클라이언트 보안 비밀번호**를 복사합니다.
5. Supabase 대시보드의 **Authentication > Providers > Google**로 이동:
   - Google 활성화 토글 켜기 (Enable)
   - **Client ID**와 **Client Secret**에 복사한 값을 입력 후 **[Save]**를 누릅니다.

---

### 3.2 Kakao 소셜 로그인 설정

1. [카카오 개발자 센터(Kakao Developers)](https://developers.kakao.com/)에 로그인하고 **[내 애플리케이션] > [애플리케이션 추가하기]**를 클릭합니다.
2. **앱 설정 > 플랫폼**으로 이동:
   - **Web 플랫폼 등록** 클릭
   - 사이트 도메인에 `http://localhost:3000` (배포 시 운영 도메인 추가) 입력 후 저장
3. **제품 설정 > 카카오 로그인**으로 이동:
   - 활성화 상태를 **[ON]**으로 변경
   - **Redirect URI 등록** 버튼 클릭:
     - Supabase 대시보드의 **Authentication > Providers > Kakao**에 있는 **Callback URL (for OAuth)**을 붙여넣습니다.
       (형식: `https://<YOUR-PROJECT-REF>.supabase.co/auth/v1/callback`)
4. **제품 설정 > 카카오 로그인 > 동의항목**으로 이동:
   - 닉네임: **[필수 동의]** 설정
   - 카카오계정(이메일): **[선택 동의]** 또는 **[권한 신청]** 설정
5. **앱 설정 > 요약 정보**에서 **REST API 키**를 복사하고, **제품 설정 > 카카오 로그인 > 보안**에서 **Client Secret(코드 생성)**을 발급받습니다.
6. Supabase 대시보드의 **Authentication > Providers > Kakao**로 이동:
   - Kakao 활성화 토글 켜기 (Enable)
   - **REST API Key**를 `Client ID`에 입력
   - 발급받은 `Client Secret` 입력 후 **[Save]**를 누릅니다.

---

## 4단계: Supabase 리다이렉트 URL 등록

1. Supabase 좌측 메뉴에서 **Authentication > URL Configuration**으로 이동합니다.
2. **Site URL**에 `http://localhost:3000`을 입력합니다.
3. **Redirect URLs** 섹션에 다음 URL을 추가하고 **[Save]**를 누릅니다:
   - `http://localhost:3000/auth/callback`
   - `http://127.0.0.1:3000/auth/callback`
   - (실제 Vercel 등으로 배포할 경우 배포 도메인의 `https://<YOUR-DOMAIN>/auth/callback`도 추가)

---

## 5단계: 환경변수(.env.local) 등록 및 확인

1. Supabase 좌측 하단의 **Project Settings (톱니바퀴) > API** 메뉴로 이동합니다.
2. 다음 두 가지 값을 확인합니다:
   - **Project URL**
   - **Project API Keys**의 `anon` `public` 키
3. 프로젝트 루트의 `.env.local` 파일에 아래와 같이 붙여넣습니다:

```bash
# Supabase 환경변수
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxxxxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

4. 개발 서버를 재실행합니다:
```bash
npm run dev
```

이제 로그인 버튼을 누르면 구글/카카오 로그인 후 원래 화면으로 정상 복귀되며, 찜하기와 후기 작성, 대학생 이메일 인증 기능이 모두 활성화됩니다!
