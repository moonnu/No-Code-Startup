/**
 * 이미지 URL을 https 프로토콜로 정규화하고 빈 값을 처리합니다.
 */
export function normalizeImageUrl(url?: string | null): string {
  if (!url || typeof url !== 'string' || !url.trim()) {
    return '';
  }

  const trimmed = url.trim();

  // http:// -> https:// 변환
  if (trimmed.startsWith('http://')) {
    return `https://${trimmed.slice(7)}`;
  }

  return trimmed;
}

/**
 * 카테고리별 기본 플레이스홀더 이미지 (인라인 SVG Data URI)
 */
export function getDefaultPlaceholderImage(category?: string): string {
  const label = category || '문화생활';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">
    <defs>
      <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#e0e7ff" />
        <stop offset="100%" stop-color="#c7d2fe" />
      </linearGradient>
    </defs>
    <rect width="400" height="300" fill="url(#g)" />
    <circle cx="200" cy="130" r="44" fill="#818cf8" opacity="0.3" />
    <path d="M185 140 L200 115 L215 140 Z" fill="#4f46e5" opacity="0.7" />
    <text x="200" y="195" font-family="-apple-system, BlinkMacSystemFont, sans-serif" font-size="18" font-weight="bold" fill="#3730a3" text-anchor="middle">
      ${label}
    </text>
    <text x="200" y="220" font-family="-apple-system, BlinkMacSystemFont, sans-serif" font-size="13" fill="#6366f1" text-anchor="middle">
      오늘뭐해 무료 문화생활
    </text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
