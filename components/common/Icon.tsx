import React from 'react';

/**
 * 앱 전체에서 쓰는 라인 아이콘 모음 (외부 패키지 없이 인라인 SVG).
 * 24x24 그리드, stroke 1.8 기준. `filled`를 주면 채운 버전(탭 선택 상태 등)을 그린다.
 */
export type IconName =
  | 'home'
  | 'search'
  | 'map'
  | 'user'
  | 'bell'
  | 'heart'
  | 'share'
  | 'chevron-left'
  | 'chevron-right'
  | 'chevron-down'
  | 'x'
  | 'calendar'
  | 'pin'
  | 'sliders'
  | 'clock'
  | 'star'
  | 'list'
  | 'settings'
  | 'locate'
  | 'plus'
  | 'external'
  | 'sun'
  | 'cloud'
  | 'rain'
  | 'snow'
  | 'ticket'
  | 'chat'
  | 'gift'
  | 'people'
  | 'compass'
  | 'pencil'
  | 'trash'
  | 'school'
  | 'logout'
  | 'check';

interface IconProps {
  name: IconName;
  className?: string;
  filled?: boolean;
  strokeWidth?: number;
  title?: string;
}

const paths: Record<IconName, (filled: boolean) => React.ReactNode> = {
  home: (f) =>
    f ? (
      <path fill="currentColor" stroke="none" d="M11.3 2.7a1 1 0 0 1 1.4 0l8.6 8.1c.5.5.2 1.2-.5 1.2H19v7.5a1.5 1.5 0 0 1-1.5 1.5H15v-5.5a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1V21H6.5A1.5 1.5 0 0 1 5 19.5V12H3.2c-.7 0-1-.7-.5-1.2l8.6-8.1Z" />
    ) : (
      <path d="M4 10.5 12 3l8 7.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1v-9.5Z" />
    ),
  search: () => (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </>
  ),
  map: (f) =>
    f ? (
      <path fill="currentColor" stroke="none" d="M12 2a7.5 7.5 0 0 0-7.5 7.5c0 5.3 6.2 11.6 6.9 12.2a.9.9 0 0 0 1.2 0c.7-.6 6.9-6.9 6.9-12.2A7.5 7.5 0 0 0 12 2Zm0 10.5a3 3 0 1 1 0-6 3 3 0 0 1 0 6Z" />
    ) : (
      <>
        <path d="M12 21.5s-6.8-6.2-6.8-12A6.8 6.8 0 0 1 12 2.7a6.8 6.8 0 0 1 6.8 6.8c0 5.8-6.8 12-6.8 12Z" />
        <circle cx="12" cy="9.5" r="2.6" />
      </>
    ),
  user: (f) =>
    f ? (
      <>
        <circle cx="12" cy="7.5" r="4.5" fill="currentColor" stroke="none" />
        <path fill="currentColor" stroke="none" d="M3.5 20.2C4.4 16.1 7.8 13.5 12 13.5s7.6 2.6 8.5 6.7c.1.5-.3.8-.8.8H4.3c-.5 0-.9-.3-.8-.8Z" />
      </>
    ) : (
      <>
        <circle cx="12" cy="7.5" r="4" />
        <path d="M4 20.5c.8-3.9 4-6.5 8-6.5s7.2 2.6 8 6.5" />
      </>
    ),
  bell: () => (
    <>
      <path d="M6 16.5V11a6 6 0 1 1 12 0v5.5l1.5 2H4.5l1.5-2Z" />
      <path d="M10 21h4" />
    </>
  ),
  heart: (f) => (
    <path
      fill={f ? 'currentColor' : 'none'}
      d="M12 20.5s-8-4.7-8-10.6A4.6 4.6 0 0 1 8.6 5.3c1.4 0 2.6.7 3.4 1.8.8-1.1 2-1.8 3.4-1.8A4.6 4.6 0 0 1 20 9.9c0 5.9-8 10.6-8 10.6Z"
    />
  ),
  share: () => (
    <>
      <path d="M12 15V3.5" />
      <path d="m7.5 8 4.5-4.5L16.5 8" />
      <path d="M5 12.5V19a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-6.5" />
    </>
  ),
  'chevron-left': () => <path d="m15 5-7 7 7 7" />,
  'chevron-right': () => <path d="m9 5 7 7-7 7" />,
  'chevron-down': () => <path d="m5 9 7 7 7-7" />,
  x: () => <path d="M6 6l12 12M18 6 6 18" />,
  calendar: () => (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </>
  ),
  pin: () => (
    <>
      <path d="M12 21s-6.5-5.9-6.5-11.3a6.5 6.5 0 0 1 13 0C18.5 15.1 12 21 12 21Z" />
      <circle cx="12" cy="9.7" r="2.3" />
    </>
  ),
  sliders: () => (
    <>
      <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
      <circle cx="15" cy="7" r="2" />
      <circle cx="9" cy="17" r="2" />
    </>
  ),
  clock: () => (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  star: (f) => (
    <path
      fill={f ? 'currentColor' : 'none'}
      d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9L12 3.5Z"
    />
  ),
  list: () => <path d="M8 6.5h12M8 12h12M8 17.5h12M4 6.5h.01M4 12h.01M4 17.5h.01" />,
  settings: () => (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 13.5a7.6 7.6 0 0 0 0-3l2-1.6-2-3.4-2.4.9a7.5 7.5 0 0 0-2.6-1.5L14 2.5h-4l-.4 2.4A7.5 7.5 0 0 0 7 6.4l-2.4-.9-2 3.4 2 1.6a7.6 7.6 0 0 0 0 3l-2 1.6 2 3.4 2.4-.9a7.5 7.5 0 0 0 2.6 1.5l.4 2.4h4l.4-2.4a7.5 7.5 0 0 0 2.6-1.5l2.4.9 2-3.4-2-1.6Z" />
    </>
  ),
  locate: () => (
    <>
      <circle cx="12" cy="12" r="7" />
      <circle cx="12" cy="12" r="2.2" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
    </>
  ),
  plus: () => <path d="M12 5v14M5 12h14" />,
  external: () => (
    <>
      <path d="M14 4h6v6" />
      <path d="M20 4 11 13" />
      <path d="M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10" />
    </>
  ),
  sun: () => (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
    </>
  ),
  cloud: () => <path d="M7 18.5a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 9.6a4.5 4.5 0 0 1-.5 8.9H7Z" />,
  rain: () => (
    <>
      <path d="M7 15a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 6.1 4.5 4.5 0 0 1 17.5 15H7Z" />
      <path d="M8.5 18.5 7.5 21M12.5 18.5l-1 2.5M16.5 18.5l-1 2.5" />
    </>
  ),
  snow: () => (
    <>
      <path d="M7 14a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 5.1 4.5 4.5 0 0 1 17.5 14H7Z" />
      <path d="M8 18h.01M12 20h.01M16 18h.01M10 21.5h.01M14 21.5h.01" />
    </>
  ),
  ticket: () => (
    <>
      <path d="M3.5 8.5V6.5a1 1 0 0 1 1-1h15a1 1 0 0 1 1 1v2a2.5 2.5 0 0 0 0 5v2a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1v-2a2.5 2.5 0 0 0 0-5Z" />
      <path d="M14.5 5.5v11" strokeDasharray="2 2" />
    </>
  ),
  chat: () => (
    <path d="M4 11.5C4 7.4 7.6 4.5 12 4.5s8 2.9 8 7-3.6 7-8 7c-1 0-2-.1-2.9-.4L5 19.5l1-3.4c-1.3-1.2-2-2.8-2-4.6Z" />
  ),
  gift: () => (
    <>
      <rect x="3.5" y="8" width="17" height="4" rx="1" />
      <path d="M5 12v7.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V12M12 8v12.5" />
      <path d="M12 8S10.5 3.5 8 4.2C6 4.8 6.6 8 9 8h3Zm0 0s1.5-4.5 4-3.8c2 .6 1.4 3.8-1 3.8h-3Z" />
    </>
  ),
  people: () => (
    <>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 19.5c.6-3.2 3-5.2 6-5.2s5.4 2 6 5.2" />
      <path d="M15.5 5a3.2 3.2 0 0 1 0 6.2M17.5 14.6c1.8.7 3.1 2.4 3.5 4.9" />
    </>
  ),
  compass: () => (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" />
    </>
  ),
  pencil: () => (
    <>
      <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z" />
      <path d="m13.5 6.5 4 4" />
    </>
  ),
  trash: () => (
    <>
      <path d="M4.5 6.5h15M9.5 6.5V4.5h5v2M6.5 6.5l.8 13a1 1 0 0 0 1 1h7.4a1 1 0 0 0 1-1l.8-13" />
    </>
  ),
  school: () => (
    <>
      <path d="M2.5 9 12 4.5 21.5 9 12 13.5 2.5 9Z" />
      <path d="M6.5 11v5c1.5 1.5 3.4 2.3 5.5 2.3s4-.8 5.5-2.3v-5M21.5 9v5" />
    </>
  ),
  logout: () => (
    <>
      <path d="M14 4h4.5a1.5 1.5 0 0 1 1.5 1.5v13a1.5 1.5 0 0 1-1.5 1.5H14" />
      <path d="M10 8l-4 4 4 4M6 12h10" />
    </>
  ),
  check: () => <path d="m5 12.5 4.5 4.5L19 7.5" />,
};

export function Icon({ name, className = 'w-6 h-6', filled = false, strokeWidth = 1.8, title }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
    >
      {title && <title>{title}</title>}
      {paths[name](filled)}
    </svg>
  );
}
