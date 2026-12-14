import { describe, expect, it } from 'vitest';
import type { DayCheckIn, ScheduleConfig } from '../types';
import {
  DAYS_PER_WEEK,
  TOTAL_PLAN_DAYS,
  TOTAL_WEEKS,
  addDays,
  clampPlanDay,
  computePlanSummary,
  getDayInWeek,
  getDayKey,
  getRecommendedModeForDay,
  getTodayStr,
  getWeekDayRange,
  getWeekForDay,
  isPlanDayCheckedIn,
} from './schedule';

describe('纯计划天数与打卡进度引擎', () => {
  it('核心常量与内部日期辅助（供 SM-2 使用）准确', () => {
    expect(TOTAL_PLAN_DAYS).toBe(56);
    expect(DAYS_PER_WEEK).toBe(7);
    expect(TOTAL_WEEKS).toBe(8);

    const localMidnight = new Date(2026, 11, 14, 0, 5, 0);
    expect(getTodayStr(localMidnight)).toBe('2026-12-14');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01');
  });

  it('clampPlanDay 与 getDayKey 正确钳制边界值', () => {
    expect(clampPlanDay(0)).toBe(1);
    expect(clampPlanDay(-5)).toBe(1);
    expect(clampPlanDay(1)).toBe(1);
    expect(clampPlanDay(28.9)).toBe(28);
    expect(clampPlanDay(56)).toBe(56);
    expect(clampPlanDay(99)).toBe(56);
    expect(clampPlanDay(Number.NaN)).toBe(1);
    expect(clampPlanDay(12, 10)).toBe(10);

    expect(getDayKey(1)).toBe('day-1');
    expect(getDayKey(56)).toBe('day-56');
    expect(getDayKey(100)).toBe('day-56');
    expect(getDayKey(-2)).toBe('day-1');
  });

  it('周次换算、周内天数、推荐学习模式与周天区间准确无误', () => {
    expect(getWeekForDay(1)).toBe(1);
    expect(getWeekForDay(7)).toBe(1);
    expect(getWeekForDay(8)).toBe(2);
    expect(getWeekForDay(28)).toBe(4);
    expect(getWeekForDay(50)).toBe(8);
    expect(getWeekForDay(56)).toBe(8);

    expect(getDayInWeek(1)).toBe(1);
    expect(getDayInWeek(5)).toBe(5);
    expect(getDayInWeek(6)).toBe(6);
    expect(getDayInWeek(7)).toBe(7);
    expect(getDayInWeek(8)).toBe(1);
    expect(getDayInWeek(56)).toBe(7);

    // 每周第 1-5 天推荐工作日模式，第 6-7 天推荐周末模式
    expect(getRecommendedModeForDay(1)).toBe('weekday');
    expect(getRecommendedModeForDay(5)).toBe('weekday');
    expect(getRecommendedModeForDay(6)).toBe('weekend');
    expect(getRecommendedModeForDay(7)).toBe('weekend');
    expect(getRecommendedModeForDay(12)).toBe('weekday');
    expect(getRecommendedModeForDay(13)).toBe('weekend');
    expect(getRecommendedModeForDay(56)).toBe('weekend');

    expect(getWeekDayRange(1)).toEqual({ startDay: 1, endDay: 7 });
    expect(getWeekDayRange(4)).toEqual({ startDay: 22, endDay: 28 });
    expect(getWeekDayRange(8)).toEqual({ startDay: 50, endDay: 56 });
    expect(getWeekDayRange(0)).toEqual({ startDay: 1, endDay: 7 });
    expect(getWeekDayRange(99)).toEqual({ startDay: 50, endDay: 56 });
  });

  it('isPlanDayCheckedIn 支持手动打卡与步骤完成双判定', () => {
    const checkIns: Record<string, DayCheckIn> = {
      'day-1': {
        day: 1,
        mode: 'weekday',
        completedStepIds: [],
        minutesLogged: 0,
        checkedIn: true,
      },
      'day-2': {
        day: 2,
        mode: 'weekday',
        completedStepIds: ['w-vocab'],
        minutesLogged: 20,
        checkedIn: false,
      },
      'day-3': {
        day: 3,
        mode: 'weekday',
        completedStepIds: [],
        minutesLogged: 0,
        checkedIn: false,
      },
    };

    expect(isPlanDayCheckedIn(checkIns, 1)).toBe(true);
    expect(isPlanDayCheckedIn(checkIns, 2)).toBe(true);
    expect(isPlanDayCheckedIn(checkIns, 3)).toBe(false);
    expect(isPlanDayCheckedIn(checkIns, 4)).toBe(false);
  });

  it('computePlanSummary 准确汇总计划天数、打卡数、完成率、总分钟与按周打卡数', () => {
    const config: ScheduleConfig = {
      totalDays: 56,
      currentDay: 13,
    };

    const checkIns: Record<string, DayCheckIn> = {
      'day-1': { day: 1, mode: 'weekday', completedStepIds: ['s1', 's2'], minutesLogged: 50, checkedIn: true },
      'day-2': { day: 2, mode: 'weekday', completedStepIds: ['s1'], minutesLogged: 20, checkedIn: true },
      'day-6': { day: 6, mode: 'weekend', completedStepIds: [], minutesLogged: 180, checkedIn: true },
      'day-8': { day: 8, mode: 'weekday', completedStepIds: ['s1'], minutesLogged: 30, checkedIn: false },
      'day-9': { day: 9, mode: 'weekday', completedStepIds: [], minutesLogged: 0, checkedIn: false },
      'day-56': { day: 56, mode: 'weekend', completedStepIds: ['we1'], minutesLogged: 60, checkedIn: true },
    };

    const summary = computePlanSummary(config, checkIns);
    expect(summary.totalDays).toBe(56);
    expect(summary.currentDay).toBe(13);
    expect(summary.currentWeek).toBe(2);
    expect(summary.dayInWeek).toBe(6);
    expect(summary.checkedInDaysCount).toBe(5);
    expect(summary.completionPercent).toBe(Math.round((5 / 56) * 100));
    expect(summary.totalMinutesLogged).toBe(340);
    expect(summary.getWeekCheckedCount(1)).toBe(3);
    expect(summary.getWeekCheckedCount(2)).toBe(1);
    expect(summary.getWeekCheckedCount(3)).toBe(0);
    expect(summary.getWeekCheckedCount(8)).toBe(1);
  });
});
