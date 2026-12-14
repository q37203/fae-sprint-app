import type { Sm2Rating, Sm2State } from '../types';
import { addDays, getTodayStr } from './schedule';

const MIN_EASE_FACTOR = 1.3;
const INITIAL_EASE_FACTOR = 2.5;

function clampEaseFactor(value: number): number {
  const rounded = Math.round(value * 100) / 100;
  return Math.max(MIN_EASE_FACTOR, rounded);
}

/**
 * 创建初始 SM-2 记忆状态（默认当天到期）。
 */
export function createInitialSm2(todayStr?: string): Sm2State {
  const today = todayStr ?? getTodayStr();
  return {
    interval: 0,
    repetitions: 0,
    easeFactor: INITIAL_EASE_FACTOR,
    dueDate: today,
  };
}

/**
 * 基于标准 SM-2 规则计算下一次复习间隔与难度系数。
 * 评分映射：
 * - 1（忘了）：重置 repetitions=0，interval=1，easeFactor - 0.2（下限 1.3）
 * - 2（模糊）：难度系数 -0.14，间隔保守递增（1 -> 3 -> ~0.8*EF）
 * - 3（认识）：标准 SM-2（1 -> 6 -> interval * EF）
 * - 4（秒答）：难度系数 +0.10，间隔加速递增（4 -> 8 -> ~1.3*EF）
 */
export function reviewSm2(
  prev: Sm2State | undefined,
  rating: Sm2Rating,
  todayStr?: string,
): Sm2State {
  const today = todayStr ?? getTodayStr();
  const base = prev ?? createInitialSm2(today);

  let repetitions = base.repetitions;
  let interval = base.interval;
  let easeFactor = base.easeFactor;

  if (rating === 1) {
    repetitions = 0;
    interval = 1;
    easeFactor = clampEaseFactor(easeFactor - 0.2);
  } else if (rating === 2) {
    // 对应标准 SM-2 q = 3: 0.1 - 2 * (0.08 + 2 * 0.02) = -0.14
    easeFactor = clampEaseFactor(easeFactor - 0.14);
    if (repetitions === 0) {
      interval = 1;
    } else if (repetitions === 1) {
      interval = 3;
    } else {
      interval = Math.max(
        base.interval + 1,
        Math.round(base.interval * Math.max(1.2, easeFactor * 0.8)),
      );
    }
    repetitions += 1;
  } else if (rating === 3) {
    // 对应标准 SM-2 q = 4: 0.1 - 1 * (0.08 + 1 * 0.02) = 0
    easeFactor = clampEaseFactor(easeFactor);
    if (repetitions === 0) {
      interval = 1;
    } else if (repetitions === 1) {
      interval = 6;
    } else {
      interval = Math.max(
        base.interval + 1,
        Math.round(base.interval * easeFactor),
      );
    }
    repetitions += 1;
  } else {
    // rating === 4，对应标准 SM-2 q = 5: +0.10
    easeFactor = clampEaseFactor(easeFactor + 0.1);
    if (repetitions === 0) {
      interval = 4;
    } else if (repetitions === 1) {
      interval = 8;
    } else {
      interval = Math.max(
        base.interval + 2,
        Math.round(base.interval * easeFactor * 1.3),
      );
    }
    repetitions += 1;
  }

  return {
    interval,
    repetitions,
    easeFactor,
    dueDate: addDays(today, interval),
    lastReviewed: today,
  };
}

/**
 * 判断卡片是否待复习：未学过或 dueDate <= todayStr 返回 true。
 */
export function isDue(state: Sm2State | undefined, todayStr?: string): boolean {
  if (!state) {
    return true;
  }
  const today = todayStr ?? getTodayStr();
  return state.dueDate <= today;
}

/**
 * 预览选择某个评分后的下次复习时间友好中文文案（如“明天”、“3 天后”、“6 天后”、“2 周后”）。
 */
export function previewNextInterval(
  prev: Sm2State | undefined,
  rating: Sm2Rating,
): string {
  const next = reviewSm2(prev, rating);
  const days = next.interval;

  if (days <= 1) {
    return '明天';
  }
  if (days < 14) {
    return `${days} 天后`;
  }
  if (days < 30) {
    const weeks = Math.round(days / 7);
    return `${weeks} 周后`;
  }
  if (days < 365) {
    const months = Math.max(1, Math.round(days / 30));
    return `${months} 个月后`;
  }
  const years = Math.round((days / 365) * 10) / 10;
  return `${years} 年后`;
}
