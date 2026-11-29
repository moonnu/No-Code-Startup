'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon, IconName } from '@/components/common/Icon';

interface NavItem {
  label: string;
  href: string;
  icon: IconName;
  match: (path: string) => boolean;
}

const NAV_ITEMS: NavItem[] = [
  { label: '홈', href: '/', icon: 'home', match: (p) => p === '/' },
  { label: '행사 찾기', href: '/events', icon: 'search', match: (p) => p.startsWith('/events') },
  { label: '지도', href: '/map', icon: 'map', match: (p) => p.startsWith('/map') },
  { label: '내 활동', href: '/me', icon: 'user', match: (p) => p.startsWith('/me') },
];

/** 화면 아래에 떠 있는 둥근 필 형태의 탭 바 */
export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="하단 메뉴"
      className="fixed bottom-0 left-0 right-0 z-40 flex justify-center pointer-events-none pb-safe"
    >
      <div className="pointer-events-auto w-[calc(100%-24px-var(--safe-left)-var(--safe-right))] max-w-[406px] h-[var(--nav-h)] px-1.5 flex items-center rounded-full bg-white/95 backdrop-blur-md border border-line shadow-[0_8px_24px_rgba(17,24,39,0.12)]">
        {NAV_ITEMS.map((item) => {
          const active = item.match(pathname);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={`flex-1 h-14 mx-0.5 flex flex-col items-center justify-center gap-0.5 rounded-full select-none transition-colors active:scale-95 ${
                active ? 'bg-surface text-ink-900' : 'text-ink-700 hover:text-ink-900'
              }`}
            >
              <Icon name={item.icon} filled={active} className="w-6 h-6" strokeWidth={active ? 2.2 : 1.8} />
              <span className={`text-[11px] ${active ? 'font-bold' : 'font-medium'}`}>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
