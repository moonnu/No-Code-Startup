/**
 * 서버 타임존에 상관없이 항상 Asia/Seoul (KST, UTC+9) 기준으로 날짜/시간을 계산하는 유틸리티
 */

export interface KSTDateTime {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  dateString: string; // YYYY-MM-DD
  dateCompact: string; // YYYYMMDD
  timeCompact: string; // HHmm
}

/**
 * 주어진 Date 객체(기본값: 현재 시각)를 KST 기준으로 분해하여 반환
 */
export function getKSTDateTime(date: Date = new Date()): KSTDateTime {
  // Intl.DateTimeFormat을 사용하여 타임존 'Asia/Seoul'의 로컬 파트 추출
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const partMap: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      partMap[part.type] = part.value;
    }
  }

  const year = parseInt(partMap.year, 10);
  const month = parseInt(partMap.month, 10);
  const day = parseInt(partMap.day, 10);
  let hour = parseInt(partMap.hour, 10);
  if (hour === 24) hour = 0; // en-US hour12: false의 24시 케이스 방어
  const minute = parseInt(partMap.minute, 10);
  const second = parseInt(partMap.second, 10);

  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  const hh = String(hour).padStart(2, '0');
  const min = String(minute).padStart(2, '0');

  return {
    year,
    month,
    day,
    hour,
    minute,
    second,
    dateString: `${year}-${mm}-${dd}`,
    dateCompact: `${year}${mm}${dd}`,
    timeCompact: `${hh}${min}`,
  };
}

/**
 * 기상청 초단기실황 (getUltraSrtNcst) base_date, base_time 계산
 * - 매시 정각 발표, 10분 후 제공 (매시 10분부터 해당 시간 00분 데이터 조회 가능)
 * - 현재 분이 10분 미만이면 1시간 전 정각(HH00)을 조회 (00시 00~09분이면 전날 2300)
 */
export function getUltraSrtNcstBaseDateTime(now: Date = new Date()): {
  base_date: string;
  base_time: string;
} {
  // 10분 전 시점을 기준으로 정각(00분)을 취하면 정확히 매시 10분 제공 규칙 충족
  const d = new Date(now.getTime() - 10 * 60 * 1000);
  const kst = getKSTDateTime(d);
  const hh = String(kst.hour).padStart(2, '0');
  return {
    base_date: kst.dateCompact,
    base_time: `${hh}00`,
  };
}

/**
 * 기상청 단기예보 (getVilageFcst) base_date, base_time 계산
 * - 발표시각: 02, 05, 08, 11, 14, 17, 20, 23시 정각
 * - 제공시각: 발표시각 + 10분 후 (예: 02:10, 05:10, 08:10 ...)
 * - 현재 시각 기준 10분 차감 후 가장 최근의 발표 시각을 사용
 */
export function getVilageFcstBaseDateTime(now: Date = new Date()): {
  base_date: string;
  base_time: string;
} {
  // 10분 전 시점 계산
  const adjusted = new Date(now.getTime() - 10 * 60 * 1000);
  const kst = getKSTDateTime(adjusted);

  const forecastHours = [2, 5, 8, 11, 14, 17, 20, 23];
  let targetHour = -1;

  for (let i = forecastHours.length - 1; i >= 0; i--) {
    if (kst.hour >= forecastHours[i]) {
      targetHour = forecastHours[i];
      break;
    }
  }

  if (targetHour !== -1) {
    return {
      base_date: kst.dateCompact,
      base_time: `${String(targetHour).padStart(2, '0')}00`,
    };
  }

  // 00:00 ~ 02:09 사이인 경우 전날 23:00 발표분 사용
  const yesterday = new Date(adjusted.getTime() - 24 * 60 * 60 * 1000);
  const yKst = getKSTDateTime(yesterday);
  return {
    base_date: yKst.dateCompact,
    base_time: '2300',
  };
}

/**
 * 종료된 행사 판별: 종료일(endDate)이 오늘 KST 날짜보다 이전이면 true
 */
export function isPastEvent(endDateStr?: string, todayKST?: string): boolean {
  if (!endDateStr) return false;
  const today = todayKST || getKSTDateTime().dateString;

  // 다양한 포맷(YYYY.MM.DD, YYYYMMDD, YYYY-MM-DD HH:mm:ss 등)을 YYYY-MM-DD로 정규화
  const cleaned = normalizeDateString(endDateStr);
  if (!cleaned) return false;

  return cleaned < today;
}

/**
 * 날짜 문자열을 YYYY-MM-DD 형태로 정규화
 */
export function normalizeDateString(rawDate?: string | number): string {
  if (!rawDate) return '';
  const str = String(rawDate).trim();

  // YYYYMMDD
  if (/^\d{8}$/.test(str)) {
    return `${str.slice(0, 4)}-${str.slice(4, 6)}-${str.slice(6, 8)}`;
  }

  // YYYY.MM.DD
  if (/^\d{4}\.\d{2}\.\d{2}/.test(str)) {
    return str.slice(0, 10).replace(/\./g, '-');
  }

  // YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    return str.slice(0, 10);
  }

  return '';
}
