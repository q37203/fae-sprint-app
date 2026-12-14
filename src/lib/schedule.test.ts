import { describe, expect, it } from 'vitest';
import type { DayCheckIn, ScheduleConfig } from '../types';
import {
  addDays,
  computeScheduleInfo,
  computeStreak,
  getTodayStr,
  isSpringFestivalDate,
  isWeekendDate,
} from './schedule';

describe('日程与 2027 春节顺延引擎', () => {
  it('getTodayStr 与 addDays 严格按本地日历计算', () => {
    const localMidnight = new Date(2026, 11, 14, 0, 5, 0);
    expect(getTodayStr(localMidnight)).toBe('2026-12-14');

    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01');
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
  });

  it('isWeekendDate 与 isSpringFestivalDate 准确识别周末与 2027 春节 7 天', () => {
    expect(isWeekendDate('2026-12-14')).toBe(false); // 周一
    expect(isWeekendDate('2026-12-18')).toBe(false); // 周五
    expect(isWeekendDate('2026-12-19')).toBe(true); // 周六
    expect(isWeekendDate('2026-12-20')).toBe(true); // 周日

    expect(isSpringFestivalDate('2027-02-04')).toBe(false);
    expect(isSpringFestivalDate('2027-02-05')).toBe(true);
    expect(isSpringFestivalDate('2027-02-06')).toBe(true); // 春节正日
    expect(isSpringFestivalDate('2027-02-11')).toBe(true);
    expect(isSpringFestivalDate('2027-02-12')).toBe(false);
  });

  it('computeScheduleInfo 正确计算常规周次、边界钳制与入职倒计时', () => {
    const config: ScheduleConfig = {
      startDate: '2026-12-14',
      onboardingDate: '2027-02-08',
      skipSpringFestival: false,
    };

    // 开学前一天：钳制在 W1，学习日为 0
    const beforeStart = computeScheduleInfo(config, '2026-12-13');
    expect(beforeStart.currentWeek).toBe(1);
    expect(beforeStart.studyDayIndex).toBe(0);
    expect(beforeStart.daysToOnboarding).toBe(57);

    // 第 1 天与第 7 天均为 W1，第 8 天进入 W2
    const day1 = computeScheduleInfo(config, '2026-12-14');
    expect(day1.currentWeek).toBe(1);
    expect(day1.studyDayIndex).toBe(1);
    expect(day1.daysToOnboarding).toBe(56);

    const day7 = computeScheduleInfo(config, '2026-12-20');
    expect(day7.currentWeek).toBe(1);
    expect(day7.studyDayIndex).toBe(7);

    const day8 = computeScheduleInfo(config, '2026-12-21');
    expect(day8.currentWeek).toBe(2);
    expect(day8.studyDayIndex).toBe(8);

    // 入职当天与入职之后：倒计时为 0，周次钳制在 8
    const onboarding = computeScheduleInfo(config, '2027-02-08');
    expect(onboarding.daysToOnboarding).toBe(0);
    expect(onboarding.currentWeek).toBe(8);

    const afterAll = computeScheduleInfo(config, '2027-03-15');
    expect(afterAll.daysToOnboarding).toBe(0);
    expect(afterAll.currentWeek).toBe(8);
  });

  it('computeScheduleInfo 对比 2027 春节顺延开启与关闭', () => {
    const baseConfig: ScheduleConfig = {
      startDate: '2026-12-14',
      onboardingDate: '2027-02-08',
      skipSpringFestival: true,
    };

    const withSkip = computeScheduleInfo(baseConfig, '2027-02-06');
    const withoutSkip = computeScheduleInfo(
      { ...baseConfig, skipSpringFestival: false },
      '2027-02-06',
    );

    expect(withSkip.isSpringBreak).toBe(true);
    expect(withoutSkip.isSpringBreak).toBe(false);

    // W8 起于 2027-02-01：关闭顺延止于 2027-02-07；开启顺延跳过 2/5-2/11 止于 2027-02-14
    expect(withoutSkip.weekDateRanges).toHaveLength(8);
    expect(withoutSkip.weekDateRanges[7]).toEqual({
      week: 8,
      start: '2027-02-01',
      end: '2027-02-07',
    });
    expect(withSkip.weekDateRanges[7]).toEqual({
      week: 8,
      start: '2027-02-01',
      end: '2027-02-14',
    });

    // 若从 2027-01-01 启动，2027-02-12 开启顺延时处于 W6（第 36 天），关闭时处于 W7（第 43 天）
    const janConfig: ScheduleConfig = {
      startDate: '2027-01-01',
      onboardingDate: '2027-03-05',
      skipSpringFestival: true,
    };
    const janSkip = computeScheduleInfo(janConfig, '2027-02-12');
    const janNoSkip = computeScheduleInfo(
      { ...janConfig, skipSpringFestival: false },
      '2027-02-12',
    );

    expect(janSkip.studyDayIndex).toBe(36);
    expect(janSkip.currentWeek).toBe(6);
    expect(janSkip.weekDateRanges[5]).toEqual({
      week: 6,
      start: '2027-02-12',
      end: '2027-02-18',
    });

    expect(janNoSkip.studyDayIndex).toBe(43);
    expect(janNoSkip.currentWeek).toBe(7);
    expect(janNoSkip.weekDateRanges[5]).toEqual({
      week: 6,
      start: '2027-02-05',
      end: '2027-02-11',
    });
  });

  it('computeStreak 正确处理连续打卡与各种边界情况', () => {
    const mk = (date: string, steps: string[]): DayCheckIn => ({
      date,
      mode: 'weekday',
      completedStepIds: steps,
      minutesLogged: steps.length * 20,
    });

    // 空记录
    expect(computeStreak({}, '2026-12-20')).toBe(0);

    // 连续打卡截至今天（含跨月/跨年）
    const crossYear: Record<string, DayCheckIn> = {
      '2026-12-30': mk('2026-12-30', ['s1']),
      '2026-12-31': mk('2026-12-31', ['s1', 's2']),
      '2027-01-01': mk('2027-01-01', ['s1']),
    };
    expect(computeStreak(crossYear, '2027-01-01')).toBe(3);

    // 今天未打卡（或仅空步骤记录），昨天连续打卡仍保留 streak
    const endedYesterday: Record<string, DayCheckIn> = {
      '2026-12-17': mk('2026-12-17', ['s1']),
      '2026-12-18': mk('2026-12-18', ['s1']),
      '2026-12-19': mk('2026-12-19', ['s1']),
      '2026-12-20': mk('2026-12-20', []), // 0 步骤不算有效打卡
    };
    expect(computeStreak(endedYesterday, '2026-12-20')).toBe(3);

    // 中间断卡一天则中断连续计数
    const withGap: Record<string, DayCheckIn> = {
      '2026-12-16': mk('2026-12-16', ['s1']),
      '2026-12-18': mk('2026-12-18', ['s1']),
      '2026-12-19': mk('2026-12-19', ['s1']),
      '2026-12-20': mk('2026-12-20', ['s1']),
    };
    expect(computeStreak(withGap, '2026-12-20')).toBe(3);

    // 昨天和今天都未打卡则归零
    const broken: Record<string, DayCheckIn> = {
      '2026-12-17': mk('2026-12-17', ['s1']),
      '2026-12-18': mk('2026-12-18', ['s1']),
    };
    expect(computeStreak(broken, '2026-12-20')).toBe(0);
  });
});
