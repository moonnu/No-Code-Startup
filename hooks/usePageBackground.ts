'use client';

import { useEffect } from 'react';

/**
 * 화면 배경색을 페이지 밖 영역까지 맞춘다.
 * - <html> 배경: 아이폰에서 당겨서 늘어나는 영역, 홈 인디케이터 아래 영역
 * - theme-color: Safari 상태바(노치) 영역 색
 * 페이지를 벗어나면 원래 값(흰색)으로 되돌린다.
 */
export function usePageBackground(color: string) {
  useEffect(() => {
    const html = document.documentElement;
    const prevBg = html.style.backgroundColor;
    html.style.backgroundColor = color;

    let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const created = !meta;
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'theme-color';
      document.head.appendChild(meta);
    }
    const prevTheme = meta.content;
    meta.content = color;

    return () => {
      html.style.backgroundColor = prevBg;
      if (created) meta?.remove();
      else if (meta) meta.content = prevTheme;
    };
  }, [color]);
}
