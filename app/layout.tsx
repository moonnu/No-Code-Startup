import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "오늘뭐해 - 서울 대학생 무료 문화생활 큐레이션",
  description: "돈 한 푼 안 들이고 내 위치·날씨에 맞춰 바로 찾아주는 서울 대학생용 무료 문화생활 큐레이션 웹앱",
  // 아이폰 "홈 화면에 추가" 시 앱처럼 전체 화면으로 열리게
  appleWebApp: {
    capable: true,
    title: "오늘뭐해",
    // default: 흰 배경 상태바 + 검정 글자 (밝은 UI와 어울림)
    statusBarStyle: "default",
  },
  formatDetection: { telephone: false },
};

// viewport-fit=cover: 화면 끝까지 그리고, 노치·홈 인디케이터 영역은 safe-area 변수로 직접 피한다.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko" className="h-full antialiased">
      <head>
        <link
          rel="stylesheet"
          as="style"
          crossOrigin="anonymous"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css"
        />
      </head>
      <body className="min-h-full flex flex-col font-sans bg-white text-ink-900">
        {children}
      </body>
    </html>
  );
}
