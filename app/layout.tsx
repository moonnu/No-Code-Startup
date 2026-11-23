import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "오늘뭐해 - 서울 대학생 무료 문화생활 큐레이션",
  description: "돈 한 푼 안 들이고 내 위치·날씨에 맞춰 바로 찾아주는 서울 대학생용 무료 문화생활 큐레이션 웹앱",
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
      <body className="min-h-full flex flex-col font-sans bg-slate-50 text-slate-800">
        {children}
      </body>
    </html>
  );
}
