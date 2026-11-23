'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function BottomNav() {
  const pathname = usePathname();

  const navItems = [
    {
      label: '홈',
      href: '/',
      active: pathname === '/',
      icon: (active: boolean) => (
        <svg
          className={`w-6 h-6 transition-colors ${active ? 'text-indigo-600' : 'text-slate-400'}`}
          viewBox="0 0 24 24"
          fill={active ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth={active ? 0 : 2}
        >
          <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z" />
        </svg>
      ),
    },
    {
      label: '행사 찾기',
      href: '/events',
      active: pathname.startsWith('/events'),
      icon: (active: boolean) => (
        <svg
          className={`w-6 h-6 transition-colors ${active ? 'text-indigo-600' : 'text-slate-400'}`}
          viewBox="0 0 24 24"
          fill={active ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth={active ? 0 : 2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
          />
        </svg>
      ),
    },
    {
      label: '지도',
      href: '/map',
      active: pathname.startsWith('/map'),
      icon: (active: boolean) => (
        <svg
          className={`w-6 h-6 transition-colors ${active ? 'text-indigo-600' : 'text-slate-400'}`}
          viewBox="0 0 24 24"
          fill={active ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth={active ? 0 : 2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9 6.75V15m6-6v8.25m.503 3.498l4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934a1.12 1.12 0 01-1.006 0L9.503 3.31a1.125 1.125 0 00-1.006 0L3.623 5.748A1.125 1.125 0 003 6.754v11.427c0 .836.88 1.38 1.628 1.006l3.869-1.934a1.12 1.12 0 011.006 0l4.994 2.497a1.12 1.12 0 001.006 0z"
          />
        </svg>
      ),
    },
    {
      label: '내 활동',
      href: '/me',
      active: pathname.startsWith('/me'),
      icon: (active: boolean) => (
        <svg
          className={`w-6 h-6 transition-colors ${active ? 'text-indigo-600' : 'text-slate-400'}`}
          viewBox="0 0 24 24"
          fill={active ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth={active ? 0 : 2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"
          />
        </svg>
      ),
    },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-100 flex justify-center shadow-lg">
      <div className="w-full max-w-[430px] flex items-center justify-around h-16 px-2">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex flex-col items-center justify-center flex-1 h-full min-h-[44px] min-w-[44px] py-1 select-none active:scale-95 transition-transform"
          >
            {item.icon(item.active)}
            <span
              className={`text-[11px] font-medium mt-1 transition-colors ${
                item.active ? 'text-indigo-600 font-bold' : 'text-slate-500'
              }`}
            >
              {item.label}
            </span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
