import { describe, expect, it } from 'vitest';
import {
  createInitialSm2,
  isDue,
  previewNextInterval,
  reviewSm2,
} from './sm2';

describe('SM-2 间隔重复算法', () => {
  it('createInitialSm2 返回正确的初始状态', () => {
    const init = createInitialSm2('2026-12-14');
    expect(init).toEqual({
      interval: 0,
      repetitions: 0,
      easeFactor: 2.5,
      dueDate: '2026-12-14',
    });
  });

  it('评分 3（认识）遵循标准 SM-2 递进（1 -> 6 -> interval * EF）', () => {
    const r1 = reviewSm2(undefined, 3, '2026-12-14');
    expect(r1.repetitions).toBe(1);
    expect(r1.interval).toBe(1);
    expect(r1.easeFactor).toBe(2.5);
    expect(r1.dueDate).toBe('2026-12-15');
    expect(r1.lastReviewed).toBe('2026-12-14');

    const r2 = reviewSm2(r1, 3, '2026-12-15');
    expect(r2.repetitions).toBe(2);
    expect(r2.interval).toBe(6);
    expect(r2.easeFactor).toBe(2.5);
    expect(r2.dueDate).toBe('2026-12-21');

    const r3 = reviewSm2(r2, 3, '2026-12-21');
    expect(r3.repetitions).toBe(3);
    expect(r3.interval).toBe(15);
    expect(r3.easeFactor).toBe(2.5);
    expect(r3.dueDate).toBe('2027-01-05');
  });

  it('评分 2（模糊）温和递增并降低 easeFactor', () => {
    const r1 = reviewSm2(undefined, 2, '2026-12-14');
    expect(r1.repetitions).toBe(1);
    expect(r1.interval).toBe(1);
    expect(r1.easeFactor).toBe(2.36);
    expect(r1.dueDate).toBe('2026-12-15');

    const r2 = reviewSm2(r1, 2, '2026-12-15');
    expect(r2.repetitions).toBe(2);
    expect(r2.interval).toBe(3);
    expect(r2.easeFactor).toBe(2.22);
    expect(r2.dueDate).toBe('2026-12-18');

    const r3 = reviewSm2(r2, 2, '2026-12-18');
    expect(r3.repetitions).toBe(3);
    expect(r3.interval).toBeGreaterThan(r2.interval);
    expect(r3.easeFactor).toBe(2.08);
  });

  it('评分 4（秒答）加速间隔并提升 easeFactor', () => {
    const r1 = reviewSm2(undefined, 4, '2026-12-30');
    expect(r1.repetitions).toBe(1);
    expect(r1.interval).toBe(4);
    expect(r1.easeFactor).toBe(2.6);
    // 跨年日期加天数校验
    expect(r1.dueDate).toBe('2027-01-03');

    const r2 = reviewSm2(r1, 4, '2027-01-03');
    expect(r2.repetitions).toBe(2);
    expect(r2.interval).toBe(8);
    expect(r2.easeFactor).toBe(2.7);
    expect(r2.dueDate).toBe('2027-01-11');

    const r3 = reviewSm2(r2, 4, '2027-01-11');
    expect(r3.repetitions).toBe(3);
    expect(r3.interval).toBeGreaterThan(r2.interval);
    expect(r3.easeFactor).toBe(2.8);
  });

  it('评分 1（忘了）重置 repetitions=0、interval=1 且 easeFactor 下限锁定在 1.3', () => {
    const matured = reviewSm2(reviewSm2(undefined, 3, '2026-12-14'), 3, '2026-12-15');
    expect(matured.repetitions).toBe(2);
    expect(matured.interval).toBe(6);

    const lapsed = reviewSm2(matured, 1, '2026-12-21');
    expect(lapsed.repetitions).toBe(0);
    expect(lapsed.interval).toBe(1);
    expect(lapsed.easeFactor).toBe(2.3);
    expect(lapsed.dueDate).toBe('2026-12-22');

    // 连续多次评 1，easeFactor 不得低于 1.3
    let state = lapsed;
    for (let i = 0; i < 10; i++) {
      state = reviewSm2(state, 1, '2026-12-22');
    }
    expect(state.repetitions).toBe(0);
    expect(state.interval).toBe(1);
    expect(state.easeFactor).toBe(1.3);
  });

  it('isDue 正确判断未学过、已到期、当天到期与未到期卡片', () => {
    expect(isDue(undefined, '2026-12-14')).toBe(true);

    const state = reviewSm2(undefined, 3, '2026-12-14'); // dueDate: 2026-12-15
    expect(isDue(state, '2026-12-14')).toBe(false);
    expect(isDue(state, '2026-12-15')).toBe(true);
    expect(isDue(state, '2026-12-18')).toBe(true);
  });

  it('previewNextInterval 生成友好的中文复习间隔预览', () => {
    expect(previewNextInterval(undefined, 1)).toBe('明天');
    expect(previewNextInterval(undefined, 3)).toBe('明天');
    expect(previewNextInterval(undefined, 4)).toBe('4 天后');

    const afterOne = reviewSm2(undefined, 3, '2026-12-14');
    expect(previewNextInterval(afterOne, 2)).toBe('3 天后');
    expect(previewNextInterval(afterOne, 3)).toBe('6 天后');
    expect(previewNextInterval(afterOne, 4)).toBe('8 天后');

    const afterTwo = reviewSm2(afterOne, 3, '2026-12-15');
    expect(previewNextInterval(afterTwo, 3)).toBe('2 周后');

    const longInterval = {
      interval: 20,
      repetitions: 4,
      easeFactor: 2.5,
      dueDate: '2027-01-10',
    };
    expect(previewNextInterval(longInterval, 3)).toBe('2 个月后');
  });
});
