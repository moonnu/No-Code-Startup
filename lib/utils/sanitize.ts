/**
 * 문자열 및 HTML 태그/특수문자 정제 유틸리티
 */

const HTML_ENTITIES: Record<string, string> = {
  '&nbsp;': ' ',
  '&middot;': '·',
  '&bull;': '•',
  '&rarr;': '→',
  '&larr;': '←',
  '&ldquo;': '“',
  '&rdquo;': '”',
  '&lsquo;': '‘',
  '&rsquo;': '’',
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
};

/**
 * HTML 태그 제거 및 대표적인 HTML 엔티티를 일반 텍스트로 치환
 */
export function stripHtml(input?: string | null): string {
  if (!input) return '';

  let text = String(input);

  // 1. 엔티티 치환
  for (const [entity, replacement] of Object.entries(HTML_ENTITIES)) {
    text = text.replaceAll(entity, replacement);
  }

  // 숫자형 엔티티 (&#1234; 등) 치환
  text = text.replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)));
  text = text.replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));

  // 2. HTML 태그 제거 (<script>, <style> 포함)
  text = text.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, ' ');
  text = text.replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, ' ');
  text = text.replace(/<[^>]+>/g, ' ');

  // 3. 중복 공백 및 양끝 공백 정제
  text = text.replace(/[\r\n\t]+/g, ' ');
  text = text.replace(/\s{2,}/g, ' ');

  return text.trim();
}
