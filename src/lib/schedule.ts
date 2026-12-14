import type { DayCheckIn, ScheduleConfig } from '../types';

export const TOTAL_PLAN_DAYS = 56;
export const DAYS_PER_WEEK = 7;
export const TOTAL_WEEKS = 8;

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

/**
 * 获取本地时区 YYYY-MM-DD 格式日期字符串（仅供 SM-2 内部复习到期计算使用，不在界面展示）。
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

/**
 * 在本地日历日期上增减指定天数（仅供 SM-2 内部复习到期计算使用）。
 */
export function addDays(dateStr: string, days: number): string {
  const [year, month, day] = parseDateParts(dateStr);
  const date = new Date(year, month - 1, day, 12, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return getTodayStr(date);
}

/**
 * 将计划天数钳制在 [1, totalDays] 范围内。
 */
export function clampPlanDay(day: number, totalDays: number = TOTAL_PLAN_DAYS): number {
  const maxDays =
    Number.isFinite(totalDays) && totalDays >= 1
      ? Math.floor(totalDays)
      : TOTAL_PLAN_DAYS;
  if (!Number.isFinite(day)) {
    return 1;
  }
  return Math.min(maxDays, Math.max(1, Math.floor(day)));
}

/**
 * 返回指定计划天数的存储键（day-1 .. day-56）。
 */
export function getDayKey(day: number): string {
  return `day-${clampPlanDay(day)}`;
}

/**
 * 计算计划第 N 天对应的周次（1..8）。
 */
export function getWeekForDay(day: number): number {
  const clamped = clampPlanDay(day);
  return Math.min(TOTAL_WEEKS, Math.max(1, Math.ceil(clamped / DAYS_PER_WEEK)));
}

/**
 * 计算计划第 N 天在所在周内的第几天（1..7）。
 */
export function getDayInWeek(day: number): number {
  const clamped = clampPlanDay(day);
  return ((clamped - 1) % DAYS_PER_WEEK) + 1;
}

/**
 * 根据周内序号给出推荐学习模式：每周第 6、7 天推荐周末 3 小时模式，其余推荐工作日 90 分钟模式。
 */
export function getRecommendedModeForDay(day: number): 'weekday' | 'weekend' {
  return getDayInWeek(day) >= 6 ? 'weekend' : 'weekday';
}

/**
 * 返回指定周次（1..8）对应的起止计划天数（W1 -> 1..7，W8 -> 50..56）。
 */
export function getWeekDayRange(week: number): { startDay: number; endDay: number } {
  const safeWeek = Number.isFinite(week)
    ? Math.min(TOTAL_WEEKS, Math.max(1, Math.floor(week)))
    : 1;
  const startDay = (safeWeek - 1) * DAYS_PER_WEEK + 1;
  const endDay = safeWeek * DAYS_PER_WEEK;
  return { startDay, endDay };
}

/**
 * 判断计划第 N 天是否已完成打卡（手动打卡或至少完成 1 个学习步骤）。
 */
export function isPlanDayCheckedIn(
  dayCheckIns: Record<string, DayCheckIn>,
  day: number,
): boolean {
  const entry = dayCheckIns[getDayKey(day)];
  if (!entry) {
    return false;
  }
  return Boolean(
    entry.checkedIn ||
      (Array.isArray(entry.completedStepIds) && entry.completedStepIds.length > 0),
  );
}

export interface PlanSummary {
  totalDays: number;
  currentDay: number;
  currentWeek: number;
  dayInWeek: number;
  checkedInDaysCount: number;
  completionPercent: number;
  totalMinutesLogged: number;
  getWeekCheckedCount: (week: number) => number;
}

/**
 * 汇总 8 周 56 天学习计划的当前进度、累计打卡天数、完成率与累计学习时长。
 */
export function computePlanSummary(
  config: ScheduleConfig,
  dayCheckIns: Record<string, DayCheckIn>,
): PlanSummary {
  const totalDays =
    Number.isFinite(config.totalDays) && config.totalDays >= 1
      ? Math.floor(config.totalDays)
      : TOTAL_PLAN_DAYS;
  const currentDay = clampPlanDay(config.currentDay, totalDays);
  const currentWeek = getWeekForDay(currentDay);
  const dayInWeek = getDayInWeek(currentDay);

  let checkedInDaysCount = 0;
  let totalMinutesLogged = 0;

  for (let day = 1; day <= totalDays; day++) {
    const key = `day-${day}`;
    const entry = dayCheckIns[key];
    if (isPlanDayCheckedIn(dayCheckIns, day)) {
      checkedInDaysCount += 1;
    }
    if (
      entry &&
      typeof entry.minutesLogged === 'number' &&
      Number.isFinite(entry.minutesLogged) &&
      entry.minutesLogged > 0
    ) {
      totalMinutesLogged += entry.minutesLogged;
    }
  }

  const completionPercent =
    totalDays > 0
      ? Math.min(100, Math.round((checkedInDaysCount / totalDays) * 100))
      : 0;

  const getWeekCheckedCount = (week: number): number => {
    const { startDay, endDay } = getWeekDayRange(week);
    const upper = Math.min(endDay, totalDays);
    let count = 0;
    for (let day = startDay; day <= upper; day++) {
      if (isPlanDayCheckedIn(dayCheckIns, day)) {
        count += 1;
      }
    }
    return count;
  };

  return {
    totalDays,
    currentDay,
    currentWeek,
    dayInWeek,
    checkedInDaysCount,
    completionPercent,
    totalMinutesLogged,
    getWeekCheckedCount,
  };
}
