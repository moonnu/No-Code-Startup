'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Icon } from '@/components/common/Icon';

interface AppHeaderProps {
  title?: string;
  showBack?: boolean;
  rightAction?: React.ReactNode;
  /** 탭 루트 화면용 큰 제목 (예: "내 활동") */
  large?: boolean;
  /** 배경 없이 이미지 위에 겹치는 헤더 (상세 화면) */
  transparent?: boolean;
}

/** 헤더 오른쪽에 넣는 44px 원형 아이콘 버튼 */
export function HeaderIconButton({
  children,
  label,
  onClick,
  href,
  className = '',
  overlay = false,
}: {
  children: React.ReactNode;
  label: string;
  onClick?: () => void;
  href?: string;
  className?: string;
  /** 사진 위에 올릴 때: 반투명 검정 원 + 흰 아이콘 */
  overlay?: boolean;
}) {
  const tone = overlay ? 'text-white bg-black/30 backdrop-blur-sm hover:bg-black/40' : 'text-ink-900 hover:bg-surface';
  const cls = `relative w-11 h-11 flex items-center justify-center rounded-full transition-colors ${tone} ${className}`;
  if (href) {
    return (
      <Link href={href} aria-label={label} className={cls}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} aria-label={label} className={cls}>
      {children}
    </button>
  );
}

export function AppHeader({ title, showBack = false, rightAction, large = false, transparent = false }: AppHeaderProps) {
  const router = useRouter();

  const handleBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) router.back();
    else router.push('/');
  };

  return (
    <header className={`sticky top-0 z-40 pt-safe select-none ${transparent ? 'bg-transparent' : 'bg-white'}`}>
      <div className={`h-[var(--header-h)] flex items-center justify-between ${transparent ? 'px-3' : 'px-2'}`}>
      <div className="flex items-center min-w-0 gap-0.5">
        {showBack ? (
          <>
            <HeaderIconButton
              label="뒤로가기"
              onClick={handleBack}
              overlay={transparent}
            >
              <Icon name="chevron-left" className="w-6 h-6" strokeWidth={2} />
            </HeaderIconButton>
            {title && <h1 className="text-[17px] font-bold text-ink-900 line-clamp-1 pr-2">{title}</h1>}
          </>
        ) : large && title ? (
          <h1 className="px-2 text-[22px] font-extrabold tracking-tight text-ink-900">{title}</h1>
        ) : (
          <Link href="/" className="flex items-center gap-1.5 px-2 py-2" aria-label="오늘뭐해 홈">
            <span className="text-[22px] font-extrabold tracking-tight text-ink-900">
              오늘<span className="text-brand-600">뭐해</span>
            </span>
            {title && <span className="text-[17px] font-bold text-ink-500">{title}</span>}
          </Link>
        )}
      </div>

      <div className={`flex items-center pr-1 ${transparent ? 'gap-2' : 'gap-0.5'}`}>{rightAction}</div>
      </div>
    </header>
  );
}
