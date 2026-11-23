export default function Home() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-slate-800">
      <header className="max-w-md w-full text-center space-y-4">
        <span className="inline-block px-3 py-1 bg-emerald-100 text-emerald-800 rounded-full text-sm font-semibold">
          대학생 무료 문화생활 큐레이션
        </span>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          오늘뭐해
        </h1>
        <p className="text-slate-600 text-sm leading-relaxed">
          돈 한 푼 안 들이고 내 위치·날씨에 맞춰 바로 찾아주는 서울 무료 문화생활
        </p>
      </header>

      <main className="max-w-md w-full mt-8 p-6 bg-white rounded-2xl shadow-sm border border-slate-100 text-center space-y-3">
        <p className="text-sm text-slate-500">
          외부 API 데이터 수집 및 연동 준비 중입니다.
        </p>
      </main>
    </div>
  );
}
