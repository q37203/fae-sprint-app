import type { DayCheckIn, ScheduleConfig } from '../types';

export const SPRING_FESTIVAL_START = '2027-02-05';
export const SPRING_FESTIVAL_END = '2027-02-11';
const TOTAL_WEEKS = 8;
const DAYS_PER_WEEK = 7;

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

/**
 * 获取本地时区 YYYY-MM-DD 格式日期字符串，避免 toISOString() 引起的 UTC 跨日偏移。
 */
export function getTodayStr(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = pad2(now.getMonth() + 1);
  const day = pad2(now.getDate());
  return `${year}-${month}-${day}`;
}

function parseDateParts(dateStr: string): [number, number, number] {
  const match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(dateStr.trim());
  if (!match) {
    const fallback = new Date();
    return [fallback.getFullYear(), fallback.getMonth() + 1, fallback.getDate()];
  }
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function normalizeDateStr(dateStr: string): string {
  const [year, month, day] = parseDateParts(dateStr);
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

/**
 * 在本地日历日期上增减指定天数，使用正午 12:00 避免夏令时切换导致跨日误差。
 */
export function addDays(dateStr: string, days: number): string {
  const [year, month, day] = parseDateParts(dateStr);
  const date = new Date(year, month - 1, day, 12, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return getTodayStr(date);
}

/**
 * 计算两个 YYYY-MM-DD 日期之间的精确自然日差值（toStr - fromStr）。
 */
function diffCalendarDays(fromStr: string, toStr: string): number {
  const [y1, m1, d1] = parseDateParts(fromStr);
  const [y2, m2, d2] = parseDateParts(toStr);
  const utc1 = Date.UTC(y1, m1 - 1, d1);
  const utc2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((utc2 - utc1) / 86_400_000);
}

/**
 * 判断指定日期是否为周末（周六或周日）。
 */
export function isWeekendDate(dateStr: string): boolean {
  const [year, month, day] = parseDateParts(dateStr);
  const weekday = new Date(year, month - 1, day, 12, 0, 0, 0).getDay();
  return weekday === 0 || weekday === 6;
}

/**
 * 判断指定日期是否处于 2027 春节假期（2027-02-05 至 2027-02-11，含首尾共 7 天，覆盖 2 月 6 日春节）。
 */
export function isSpringFestivalDate(dateStr: string): boolean {
  const normalized = normalizeDateStr(dateStr);
  return normalized >= SPRING_FESTIVAL_START && normalized <= SPRING_FESTIVAL_END;
}

export interface WeekDateRange {
  week: number;
  start: string;
  end: string;
}

export interface ScheduleInfo {
  currentWeek: number;
  studyDayIndex: number;
  daysToOnboarding: number;
  isSpringBreak: boolean;
  weekDateRanges: WeekDateRange[];
}

/**
 * 计算当前学习周次、累计有效学习日序号、距入职倒计时、是否处于春节顺延期，以及 8 周实际起止日期范围。
 */
export function computeScheduleInfo(
  config: ScheduleConfig,
  todayStr?: string,
): ScheduleInfo {
  const today = normalizeDateStr(todayStr ?? getTodayStr());
  const startDate = normalizeDateStr(config.startDate);
  const onboardingDate = normalizeDateStr(config.onboardingDate);
  const skipSpring = Boolean(config.skipSpringFestival);

  const isSpringBreak = skipSpring && isSpringFestivalDate(today);
  const daysToOnboarding = Math.max(0, diffCalendarDays(today, onboardingDate));

  // 生成 8 周实际起止日期（每有效周严格包含 7 个学习日）
  const weekDateRanges: WeekDateRange[] = [];
  let cursor = startDate;
  for (let week = 1; week <= TOTAL_WEEKS; week++) {
    let weekStart = '';
    let weekEnd = '';
    let collected = 0;

    while (collected < DAYS_PER_WEEK) {
      if (!(skipSpring && isSpringFestivalDate(cursor))) {
        if (collected === 0) {
          weekStart = cursor;
        }
        weekEnd = cursor;
        collected++;
      }
      cursor = addDays(cursor, 1);
    }

    weekDateRanges.push({
      week,
      start: weekStart,
      end: weekEnd,
    });
  }

  // O(1) 计算自 startDate 起截至 today 累计经过的有效学习天数
  let studyDayIndex = 0;
  if (today >= startDate) {
    const elapsedCalendarDays = diffCalendarDays(startDate, today) + 1;
    let skippedDays = 0;
    if (skipSpring) {
      const overlapStart =
        startDate > SPRING_FESTIVAL_START ? startDate : SPRING_FESTIVAL_START;
      const overlapEnd =
        today < SPRING_FESTIVAL_END ? today : SPRING_FESTIVAL_END;
      if (overlapStart <= overlapEnd) {
        skippedDays = diffCalendarDays(overlapStart, overlapEnd) + 1;
      }
    }
    studyDayIndex = Math.max(0, elapsedCalendarDays - skippedDays);
  }

  const rawWeek = studyDayIndex <= 0 ? 1 : Math.ceil(studyDayIndex / DAYS_PER_WEEK);
  const currentWeek = Math.min(TOTAL_WEEKS, Math.max(1, rawWeek));

  return {
    currentWeek,
    studyDayIndex,
    daysToOnboarding,
    isSpringBreak,
    weekDateRanges,
  };
}

function isCheckedIn(
  dayCheckIns: Record<string, DayCheckIn>,
  dateStr: string,
): boolean {
  const entry = dayCheckIns[dateStr];
  return Boolean(entry && Array.isArray(entry.completedStepIds) && entry.completedStepIds.length > 0);
}

/**
 * 计算截至今天或昨天的连续有效打卡天数（至少完成 1 个步骤视为有效打卡）。
 */
export function computeStreak(
  dayCheckIns: Record<string, DayCheckIn>,
  todayStr?: string,
): number {
  const today = normalizeDateStr(todayStr ?? getTodayStr());
  const yesterday = addDays(today, -1);

  let cursor: string;
  if (isCheckedIn(dayCheckIns, today)) {
    cursor = today;
  } else if (isCheckedIn(dayCheckIns, yesterday)) {
    cursor = yesterday;
  } else {
    return 0;
  }

  let streak = 0;
  while (isCheckedIn(dayCheckIns, cursor)) {
    streak++;
    cursor = addDays(cursor, -1);
  }
  return streak;
}
