import fs from 'fs';
import path from 'path';

/**
 * 텍스트나 URL에서 민감한 API 키를 마스킹합니다.
 */
export function maskSensitive(text: string, keys: string[]): string {
  let masked = text;
  for (const k of keys) {
    if (k && k.length > 5) {
      masked = masked.split(k).join('***MASKED_KEY***');
      // URL 인코딩된 버전도 마스킹
      const encoded = encodeURIComponent(k);
      if (encoded !== k) {
        masked = masked.split(encoded).join('***MASKED_KEY***');
      }
    }
  }
  return masked;
}

/**
 * 샘플 응답 데이터를 docs/samples 디렉토리에 안전하게 저장합니다.
 */
export function saveSample(filename: string, data: any, keysToMask: string[] = []): void {
  const dir = path.resolve(process.cwd(), 'docs/samples');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const filePath = path.join(dir, filename);
  let content = JSON.stringify(data, null, 2);
  content = maskSensitive(content, keysToMask);
  fs.writeFileSync(filePath, content, 'utf-8');
  console.log(`[Sample Saved] ${filePath}`);
}
