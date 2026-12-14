import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Compass,
  Lightbulb,
  Mic,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  STUDY_PRINCIPLES,
  VOCAB_GROUP_LABELS,
  VOCAB_LIST,
  WEEKDAY_STEPS,
  WEEKEND_STEPS,
  WEEKS,
} from '../data';
import {
  computePlanSummary,
  getDayKey,
  getRecommendedModeForDay,
  getTodayStr,
  getWeekDayRange,
  isPlanDayCheckedIn,
} from '../lib/schedule';
import { isDue } from '../lib/sm2';
import type { DailyStep } from '../types';

function formatTimer(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function TodayPage() {
  const {
    state,
    selectedWeek,
    setSelectedWeek,
    setActiveTab,
    setCurrentPlanDay,
    advanceToNextDay,
    toggleDayCheckIn,
    toggleDayStep,
    updateWeekCheckIn,
  } = useApp();

  const todayStr = useMemo(() => getTodayStr(), []);
  const [manualMode, setManualMode] = useState<'weekday' | 'weekend' | null>(null);
  const [principlesOpen, setPrinciplesOpen] = useState(false);

  const planSummary = useMemo(
    () => computePlanSummary(state.schedule, state.dayCheckIns),
    [state.schedule, state.dayCheckIns],
  );

  const { currentDay, totalDays, currentWeek, dayInWeek, checkedInDaysCount, completionPercent, totalMinutesLogged } =
    planSummary;

  const currentDayKey = getDayKey(currentDay);
  const existingDayCheckIn = state.dayCheckIns[currentDayKey];
  const recommendedMode = getRecommendedModeForDay(currentDay);
  const activeMode: 'weekday' | 'weekend' =
    manualMode ?? existingDayCheckIn?.mode ?? recommendedMode;
  const isCurrentDayCheckedIn = isPlanDayCheckedIn(state.dayCheckIns, currentDay);

  const steps: DailyStep[] = activeMode === 'weekend' ? WEEKEND_STEPS : WEEKDAY_STEPS;
  const completedIds = existingDayCheckIn?.completedStepIds ?? [];

  // 切天时重置手动模式覆盖，让每天按推荐/已保存模式显示
  useEffect(() => {
    setManualMode(null);
  }, [currentDay]);

  // 分段倒计时器状态
  const [activeStepId, setActiveStepId] = useState<string>(steps[0]?.id ?? '');
  const [remainingSec, setRemainingSec] = useState<number>((steps[0]?.minutes ?? 20) * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerFinished, setTimerFinished] = useState(false);

  useEffect(() => {
    const firstPending = steps.find((s) => !completedIds.includes(s.id)) ?? steps[0];
    if (firstPending) {
      setActiveStepId(firstPending.id);
      setRemainingSec(firstPending.minutes * 60);
      setTimerRunning(false);
      setTimerFinished(false);
    }
    // 仅在模式或计划天数切换时重设计时器焦点
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeMode, currentDay]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          setTimerFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const currentTimerStep = steps.find((s) => s.id === activeStepId) ?? steps[0];
  const totalStepSec = (currentTimerStep?.minutes ?? 20) * 60;
  const timerProgressPct =
    totalStepSec > 0 ? Math.min(100, Math.max(0, ((totalStepSec - remainingSec) / totalStepSec) * 100)) : 0;

  const handleSelectStepForTimer = (step: DailyStep) => {
    setActiveStepId(step.id);
    setRemainingSec(step.minutes * 60);
    setTimerRunning(false);
    setTimerFinished(false);
  };

  // 词汇掌握度统计
  const vocabStats = useMemo(() => {
    const total = VOCAB_LIST.length;
    let learned = 0;
    let dueCount = 0;
    for (const item of VOCAB_LIST) {
      const s = state.sm2Vocab[item.id];
      if (s && s.repetitions >= 1) learned += 1;
      if (isDue(s, todayStr)) dueCount += 1;
    }
    return {
      total,
      learned,
      dueCount,
      pct: total > 0 ? Math.round((learned / total) * 100) : 0,
    };
  }, [state.sm2Vocab, todayStr]);

  const currentWeekPlan = WEEKS.find((w) => w.week === currentWeek) ?? WEEKS[0];
  const selectedWeekPlan = WEEKS.find((w) => w.week === selectedWeek) ?? WEEKS[0];
  const selectedWeekCheckIn = state.weekCheckIns[selectedWeek] ?? {
    vocabDone: false,
    phrasesDone: false,
    mockCallsCount: 0,
    deliverableDone: false,
    milestonePassed: false,
    biggestBlocker: '',
  };
  const selectedWeekRange = getWeekDayRange(selectedWeek);
  const selectedWeekDays = useMemo(() => {
    const arr: number[] = [];
    for (let d = selectedWeekRange.startDay; d <= selectedWeekRange.endDay; d += 1) {
      arr.push(d);
    }
    return arr;
  }, [selectedWeekRange.startDay, selectedWeekRange.endDay]);

  const completedStepsCount = steps.filter((s) => completedIds.includes(s.id)).length;
  const loggedMinutes = steps
    .filter((s) => completedIds.includes(s.id))
    .reduce((acc, s) => acc + s.minutes, 0);
  const totalPlanMinutes = steps.reduce((acc, s) => acc + s.minutes, 0);

  const milestoneWeeks = useMemo(
    () => WEEKS.filter((w) => Boolean(w.milestoneTest)),
    [],
  );

  return (
    <div className="space-y-6">
      {/* 1. 顶部工程风驾驶舱卡片（纯计划天数 + 打卡天数） */}
      <section className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900/90">
        <div className="border-b border-zinc-200/80 bg-gradient-to-r from-emerald-500/12 via-emerald-500/5 to-transparent px-5 py-4 dark:border-zinc-800">
          <div className="flex flex-col gap-3.5 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-2.5 py-0.5 font-mono text-xs font-semibold text-white">
                  第 {currentDay} / {totalDays} 天
                </span>
                <span className="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-xs font-medium text-emerald-700 dark:text-emerald-300">
                  第 {currentWeek} 周 · 第 {dayInWeek}/7 天
                </span>
                <span className="inline-flex items-center rounded-full border border-zinc-200 bg-white/80 px-2.5 py-0.5 text-xs font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
                  {activeMode === 'weekend' ? '周末强化 · 3h 模式' : '工作日突击 · 90m 模式'}
                </span>
              </div>
              <h1 className="text-lg font-bold tracking-tight text-zinc-900 sm:text-xl dark:text-zinc-50">
                W{currentWeek} · {currentWeekPlan?.titleZh}
              </h1>
              <p className="text-xs text-zinc-600 sm:text-sm dark:text-zinc-400">
                {currentWeekPlan?.focusZh}
              </p>
            </div>

            {/* 切天 + 模式切换 + 打卡/推进控制组 */}
            <div className="flex flex-wrap items-center gap-2">
              {/* 上一天 / 下一天 */}
              <div className="inline-flex items-center rounded-xl border border-zinc-200 bg-white p-0.5 dark:border-zinc-700 dark:bg-zinc-950">
                <button
                  type="button"
                  disabled={currentDay <= 1}
                  onClick={() => setCurrentPlanDay(currentDay - 1)}
                  className="inline-flex items-center gap-0.5 rounded-lg px-2 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 disabled:opacity-40 dark:text-zinc-200 dark:hover:bg-zinc-800"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>上一天</span>
                </button>
                <span className="px-2 font-mono text-xs font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
                  D{currentDay}
                </span>
                <button
                  type="button"
                  disabled={currentDay >= totalDays}
                  onClick={() => setCurrentPlanDay(currentDay + 1)}
                  className="inline-flex items-center gap-0.5 rounded-lg px-2 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 disabled:opacity-40 dark:text-zinc-200 dark:hover:bg-zinc-800"
                >
                  <span>下一天</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* 工作日 / 周末自由切换 */}
              <div className="inline-flex rounded-xl border border-zinc-200 bg-zinc-100/80 p-0.5 dark:border-zinc-700 dark:bg-zinc-950">
                <button
                  type="button"
                  onClick={() => setManualMode('weekday')}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                    activeMode === 'weekday'
                      ? 'bg-white text-emerald-700 shadow-xs dark:bg-zinc-800 dark:text-emerald-300'
                      : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                  }`}
                >
                  工作日 90m
                </button>
                <button
                  type="button"
                  onClick={() => setManualMode('weekend')}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                    activeMode === 'weekend'
                      ? 'bg-white text-emerald-700 shadow-xs dark:bg-zinc-800 dark:text-emerald-300'
                      : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                  }`}
                >
                  周末 3h
                </button>
              </div>

              {/* 打卡本日 / 已打卡 */}
              <button
                type="button"
                onClick={() => toggleDayCheckIn(currentDay, activeMode)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition active:scale-[0.98] ${
                  isCurrentDayCheckedIn
                    ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300'
                    : 'border border-emerald-600 bg-white text-emerald-700 hover:bg-emerald-50 dark:bg-zinc-950 dark:text-emerald-300 dark:hover:bg-emerald-500/10'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{isCurrentDayCheckedIn ? '已打卡 ✓' : '打卡本日'}</span>
              </button>

              {/* 完成并进入下一天 */}
              <button
                type="button"
                onClick={advanceToNextDay}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-500 active:scale-[0.98]"
              >
                <span>
                  {currentDay >= totalDays ? '标记结业收官 ✓' : '完成并进入下一天'}
                </span>
                {currentDay < totalDays && <ArrowRight className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>
        </div>

        {/* 4 张核心 KPI 仪表卡 */}
        <div className="grid grid-cols-2 divide-x divide-y divide-zinc-200/80 sm:grid-cols-4 sm:divide-y-0 dark:divide-zinc-800">
          {/* 1. 学习计划天数 */}
          <div className="p-4">
            <div className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
              <Compass className="h-3.5 w-3.5 text-emerald-500" />
              <span>学习计划天数</span>
            </div>
            <div className="mt-1.5 flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-bold text-zinc-900 tabular-nums dark:text-zinc-50">
                第 {currentDay}
              </span>
              <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                / {totalDays} 天 ({completionPercent}%)
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${completionPercent}%` }}
              />
            </div>
          </div>

          {/* 2. 累计打卡天数 */}
          <div className="p-4">
            <div className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              <span>累计打卡天数</span>
            </div>
            <div className="mt-1.5 flex items-baseline gap-1">
              <span className="font-mono text-2xl font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
                {checkedInDaysCount}
              </span>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                / {totalDays} 天
              </span>
            </div>
            <div className="mt-1 font-mono text-[11px] text-zinc-400">
              累计学习时长：{totalMinutesLogged} 分钟
            </div>
          </div>

          {/* 3. 词汇掌握进度 */}
          <div className="p-4">
            <div className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
              <BookOpen className="h-3.5 w-3.5 text-emerald-500" />
              <span>词汇掌握进度</span>
            </div>
            <div className="mt-1.5 flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-bold text-zinc-900 tabular-nums dark:text-zinc-50">
                {vocabStats.learned}
              </span>
              <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                / {vocabStats.total} ({vocabStats.pct}%)
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${vocabStats.pct}%` }}
              />
            </div>
          </div>

          {/* 4. 本日步骤进度 */}
          <div className="p-4">
            <div className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
              <Clock className="h-3.5 w-3.5 text-emerald-500" />
              <span>本日步骤进度</span>
            </div>
            <div className="mt-1.5 flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
                {completedStepsCount}/{steps.length}
              </span>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                步 ({loggedMinutes}/{totalPlanMinutes}m)
              </span>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('flashcards')}
              className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 hover:underline dark:text-emerald-400"
            >
              <span>待复习词汇 {vocabStats.dueCount} 个 →</span>
            </button>
          </div>
        </div>
      </section>

      {/* 2. 本日学习流 + 分段倒计时器 */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900/90">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-zinc-900 dark:text-zinc-50">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              <span>
                第 {currentDay} 天学习流（
                {activeMode === 'weekend' ? '周末 3 小时强化' : '工作日 90 分钟极速流'}）
              </span>
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              按步骤开启分段倒计时，勾选任意一步自动计入本日打卡，点击「前往练习」直达对应训练模块
            </p>
          </div>

          {/* 工程风分段倒计时控制台 */}
          {currentTimerStep && (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 dark:border-zinc-800 dark:bg-zinc-950">
              <div className="min-w-[110px]">
                <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  当前计时：{currentTimerStep.titleZh}
                </div>
                <div className="flex items-baseline gap-2">
                  <span
                    className={`font-mono text-2xl font-bold tracking-tight tabular-nums ${
                      timerFinished || timerRunning
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-zinc-900 dark:text-zinc-100'
                    }`}
                  >
                    {formatTimer(remainingSec)}
                  </span>
                  {timerFinished && (
                    <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      时间到！
                    </span>
                  )}
                </div>
                <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                    style={{ width: `${timerProgressPct}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    if (remainingSec === 0) {
                      setRemainingSec(currentTimerStep.minutes * 60);
                      setTimerFinished(false);
                    }
                    setTimerRunning((prev) => !prev);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500"
                >
                  {timerRunning ? (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      <span>暂停</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      <span>{remainingSec === totalStepSec ? '开始计时' : '继续'}</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setTimerFinished(false);
                    setRemainingSec(currentTimerStep.minutes * 60);
                  }}
                  className="rounded-lg border border-zinc-300 bg-white p-2 text-zinc-600 transition hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
                  title="重置当前步骤时长"
                  aria-label="重置计时器"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                {timerFinished && !completedIds.includes(currentTimerStep.id) && (
                  <button
                    type="button"
                    onClick={() =>
                      toggleDayStep(
                        currentDay,
                        activeMode,
                        currentTimerStep.id,
                        currentTimerStep.minutes,
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>标记完成</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* 步骤卡片网格 */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {steps.map((step, idx) => {
            const done = completedIds.includes(step.id);
            const isTimerFocus = currentTimerStep?.id === step.id;
            return (
              <div
                key={step.id}
                className={`group relative flex flex-col justify-between rounded-xl border p-4 transition ${
                  done
                    ? 'border-emerald-500/40 bg-emerald-500/6 dark:bg-emerald-500/8'
                    : isTimerFocus
                      ? 'border-emerald-500/70 bg-zinc-50/90 ring-1 ring-emerald-500/20 dark:bg-zinc-950/90'
                      : 'border-zinc-200 bg-zinc-50/50 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-950/50 dark:hover:border-zinc-700'
                }`}
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      toggleDayStep(currentDay, activeMode, step.id, step.minutes)
                    }
                    aria-label={done ? `取消完成 ${step.titleZh}` : `勾选完成 ${step.titleZh}`}
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                      done
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-zinc-300 bg-white hover:border-emerald-500 dark:border-zinc-600 dark:bg-zinc-900'
                    }`}
                  >
                    {done && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`text-sm font-semibold ${
                          done
                            ? 'text-emerald-800 line-through decoration-emerald-500/60 dark:text-emerald-200'
                            : 'text-zinc-900 dark:text-zinc-100'
                        }`}
                      >
                        <span className="mr-1.5 font-mono text-xs text-emerald-600 dark:text-emerald-400">
                          0{idx + 1}
                        </span>
                        {step.titleZh}
                      </span>
                      <span className="rounded-md bg-zinc-200/80 px-2 py-0.5 font-mono text-[11px] font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                        {step.minutes} min
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                      {step.detailZh}
                    </p>
                  </div>
                </div>

                <div className="mt-3.5 flex items-center justify-between border-t border-zinc-200/70 pt-2.5 dark:border-zinc-800/80">
                  <button
                    type="button"
                    onClick={() => handleSelectStepForTimer(step)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium transition ${
                      isTimerFocus
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'text-zinc-500 hover:bg-zinc-200/60 hover:text-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200'
                    }`}
                  >
                    <Clock className="h-3.5 w-3.5" />
                    <span>{isTimerFocus ? '计时器已锁定' : '切到此步计时'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab(step.targetTab)}
                    className="inline-flex items-center gap-1 rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-emerald-600 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-emerald-600"
                  >
                    <span>前往练习</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. 8 周路线图与按天打卡网格 */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900/90">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-50">
              8 周突击路线图（56 天自由推进 & 按天打卡）
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              点击任意周次查看本周 7 天打卡网格，随时切天学习或随手补卡，无需焦虑日历
            </p>
          </div>
          <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
            累计 AI 模拟来电：{state.callPracticeCount} 次
          </span>
        </div>

        {/* 8 周网格选择器 */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {WEEKS.map((w) => {
            const range = getWeekDayRange(w.week);
            const weekChecked = planSummary.getWeekCheckedCount(w.week);
            const wc = state.weekCheckIns[w.week];
            const isCurrent = currentWeek === w.week;
            const isSelected = selectedWeek === w.week;

            return (
              <button
                key={w.week}
                type="button"
                onClick={() => setSelectedWeek(w.week)}
                className={`flex flex-col justify-between rounded-xl border p-3 text-left transition ${
                  isSelected
                    ? 'border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/30'
                    : 'border-zinc-200 bg-zinc-50/60 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-950/60 dark:hover:border-zinc-700'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      W{w.week} · 第 {range.startDay}–{range.endDay} 天
                    </span>
                    <div className="flex items-center gap-1">
                      {w.milestoneTest && (
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                            wc?.milestonePassed
                              ? 'bg-emerald-600 text-white'
                              : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {wc?.milestonePassed ? '验收过' : '自测'}
                        </span>
                      )}
                      {isCurrent && (
                        <span className="rounded bg-zinc-900 px-1.5 py-0.5 text-[10px] font-medium text-white dark:bg-zinc-100 dark:text-zinc-900">
                          当前
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="mt-1 line-clamp-1 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    {w.titleZh}
                  </div>
                </div>

                <div className="mt-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    {[wc?.vocabDone, wc?.phrasesDone, wc?.deliverableDone].map((ok, i) => (
                      <span
                        key={i}
                        className={`h-2 w-2 rounded-full ${
                          ok ? 'bg-emerald-500' : 'bg-zinc-300 dark:bg-zinc-700'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="font-mono text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
                    打卡 {weekChecked}/7 天
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* 当前选中周详情 + 7 天按天打卡网格 */}
        {selectedWeekPlan && (
          <div className="mt-4 rounded-2xl border border-zinc-200 bg-zinc-50/70 p-4 sm:p-5 dark:border-zinc-800 dark:bg-zinc-950/70">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-emerald-600 px-2 py-0.5 font-mono text-xs font-bold text-white">
                    W{selectedWeekPlan.week}
                  </span>
                  <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-50">
                    {selectedWeekPlan.titleZh}
                  </h3>
                  <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                    （第 {selectedWeekRange.startDay} – {selectedWeekRange.endDay} 天 · 已打卡{' '}
                    {planSummary.getWeekCheckedCount(selectedWeek)}/7 天）
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                  核心目标：{selectedWeekPlan.focusZh}
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {selectedWeekPlan.vocabGroups.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setActiveTab('flashcards')}
                    className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-700 transition hover:bg-emerald-500/20 dark:text-emerald-300"
                  >
                    词库 · {VOCAB_GROUP_LABELS[g]}
                  </button>
                ))}
                {selectedWeekPlan.phraseIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('phrases')}
                    className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 transition hover:border-emerald-500/50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                  >
                    {selectedWeekPlan.phraseIds.length === 1
                      ? `话术 #${selectedWeekPlan.phraseIds[0]}（1 场景）`
                      : `话术 #${selectedWeekPlan.phraseIds[0]}–#${selectedWeekPlan.phraseIds[selectedWeekPlan.phraseIds.length - 1]}（${selectedWeekPlan.phraseIds.length} 场景）`}
                  </button>
                )}
              </div>
            </div>

            {/* 本周 7 天打卡网格（点击切天或直接打卡） */}
            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-semibold text-zinc-700 dark:text-zinc-200">
                  W{selectedWeek} 每日打卡点（点击切换学习该天，点右侧圆圈快速打卡/补卡）
                </span>
                <span className="font-mono text-[11px] text-zinc-400">
                  D1–D5 工作日 · D6–D7 周末强化
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                {selectedWeekDays.map((dayNum, idx) => {
                  const checked = isPlanDayCheckedIn(state.dayCheckIns, dayNum);
                  const isActiveDay = currentDay === dayNum;
                  const recMode = getRecommendedModeForDay(dayNum);
                  const entry = state.dayCheckIns[getDayKey(dayNum)];
                  const stepCnt = entry?.completedStepIds.length ?? 0;

                  return (
                    <div
                      key={dayNum}
                      className={`flex items-center justify-between gap-1.5 rounded-xl border p-2.5 transition ${
                        isActiveDay
                          ? 'border-emerald-500 bg-emerald-500/12 ring-1 ring-emerald-500/30'
                          : checked
                            ? 'border-emerald-500/35 bg-emerald-500/6 dark:bg-emerald-500/8'
                            : 'border-zinc-200 bg-white hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setCurrentPlanDay(dayNum)}
                        className="min-w-0 flex-1 text-left"
                        title={`切换到第 ${dayNum} 天学习`}
                      >
                        <div className="flex items-center gap-1">
                          <span className="font-mono text-xs font-bold text-zinc-900 dark:text-zinc-50">
                            Day {dayNum}
                          </span>
                          {idx >= 5 && (
                            <span className="rounded bg-amber-500/15 px-1 text-[9px] font-semibold text-amber-700 dark:text-amber-300">
                              3h
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-[10px] text-zinc-500 dark:text-zinc-400">
                          {checked
                            ? stepCnt > 0
                              ? `已打卡 · ${stepCnt}步`
                              : '已打卡'
                            : isActiveDay
                              ? '当前进行'
                              : '未打卡'}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleDayCheckIn(dayNum, recMode)}
                        aria-label={checked ? `取消第 ${dayNum} 天打卡` : `打卡第 ${dayNum} 天`}
                        title={checked ? '取消打卡' : '快捷打卡'}
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition ${
                          checked
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-zinc-300 bg-zinc-50 text-transparent hover:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-950'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-zinc-200/80 bg-white px-3.5 py-2.5 text-xs text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                本周交付产出：
              </span>
              {selectedWeekPlan.deliverableZh}
            </div>

            {/* 周度里程碑勾选控件 */}
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-zinc-200 bg-white px-3 py-2.5 transition hover:border-emerald-500/50 dark:border-zinc-800 dark:bg-zinc-900">
                <input
                  type="checkbox"
                  checked={selectedWeekCheckIn.vocabDone}
                  onChange={(e) =>
                    updateWeekCheckIn(selectedWeek, { vocabDone: e.target.checked })
                  }
                  className="h-4 w-4 rounded accent-emerald-600"
                />
                <span className="text-xs font-medium text-zinc-800 dark:text-zinc-200">
                  本周词汇已过关
                </span>
              </label>

              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-zinc-200 bg-white px-3 py-2.5 transition hover:border-emerald-500/50 dark:border-zinc-800 dark:bg-zinc-900">
                <input
                  type="checkbox"
                  checked={selectedWeekCheckIn.phrasesDone}
                  onChange={(e) =>
                    updateWeekCheckIn(selectedWeek, { phrasesDone: e.target.checked })
                  }
                  className="h-4 w-4 rounded accent-emerald-600"
                />
                <span className="text-xs font-medium text-zinc-800 dark:text-zinc-200">
                  本周话术已熟读
                </span>
              </label>

              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-zinc-200 bg-white px-3 py-2.5 transition hover:border-emerald-500/50 dark:border-zinc-800 dark:bg-zinc-900">
                <input
                  type="checkbox"
                  checked={selectedWeekCheckIn.deliverableDone}
                  onChange={(e) =>
                    updateWeekCheckIn(selectedWeek, { deliverableDone: e.target.checked })
                  }
                  className="h-4 w-4 rounded accent-emerald-600"
                />
                <span className="text-xs font-medium text-zinc-800 dark:text-zinc-200">
                  本周产出已完成
                </span>
              </label>

              <div className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900">
                <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  模拟电话次数
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      updateWeekCheckIn(selectedWeek, {
                        mockCallsCount: Math.max(0, selectedWeekCheckIn.mockCallsCount - 1),
                      })
                    }
                    className="rounded-md border border-zinc-300 p-1 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                    aria-label="减少模拟电话次数"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="min-w-6 text-center font-mono text-xs font-bold text-zinc-900 tabular-nums dark:text-zinc-100">
                    {selectedWeekCheckIn.mockCallsCount}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateWeekCheckIn(selectedWeek, {
                        mockCallsCount: selectedWeekCheckIn.mockCallsCount + 1,
                      })
                    }
                    className="rounded-md border border-zinc-300 p-1 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                    aria-label="增加模拟电话次数"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>

            {/* 本周最大卡点备注 */}
            <div className="mt-3">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  W{selectedWeek} 最大卡点 / 复盘备忘
                </span>
                <input
                  type="text"
                  value={selectedWeekCheckIn.biggestBlocker}
                  onChange={(e) =>
                    updateWeekCheckIn(selectedWeek, { biggestBlocker: e.target.value })
                  }
                  placeholder="例如：听德国客户口音容易漏掉参数名；标定步骤英文连贯度还不够..."
                  className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </label>
            </div>
          </div>
        )}

        {/* W4 与 W8 阶段自测验收卡片 */}
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          {milestoneWeeks.map((mw) => {
            if (!mw.milestoneTest) return null;
            const passed = Boolean(state.weekCheckIns[mw.week]?.milestonePassed);
            const highlighted = selectedWeek === mw.week;
            return (
              <div
                key={mw.week}
                className={`rounded-2xl border p-4 transition ${
                  passed
                    ? 'border-emerald-500/40 bg-emerald-500/8'
                    : highlighted
                      ? 'border-amber-500/50 bg-amber-500/8'
                      : 'border-zinc-200 bg-zinc-50/70 dark:border-zinc-800 dark:bg-zinc-950/60'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Award
                      className={`h-5 w-5 shrink-0 ${
                        passed ? 'text-emerald-500' : 'text-amber-500'
                      }`}
                    />
                    <div>
                      <div className="font-mono text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                        MILESTONE · W{mw.week} 阶段自测验收
                      </div>
                      <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                        {mw.milestoneTest.titleZh}
                      </h4>
                    </div>
                  </div>
                  {passed && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                      <CheckCircle2 className="h-3 w-3" />
                      已通过
                    </span>
                  )}
                </div>

                <div className="mt-3 space-y-1.5 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
                  <p>
                    <strong className="text-zinc-900 dark:text-zinc-100">测试方式：</strong>
                    {mw.milestoneTest.methodZh}
                  </p>
                  <p>
                    <strong className="text-zinc-900 dark:text-zinc-100">达标标准：</strong>
                    {mw.milestoneTest.criteriaZh}
                  </p>
                </div>

                <div className="mt-3.5 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateWeekCheckIn(mw.week, { milestonePassed: !passed })
                    }
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      passed
                        ? 'border border-emerald-500/40 bg-white text-emerald-700 hover:bg-emerald-500/10 dark:bg-zinc-900 dark:text-emerald-300'
                        : 'bg-emerald-600 text-white hover:bg-emerald-500'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{passed ? '取消通过标记' : '标记验收通过'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedWeek(mw.week);
                      setActiveTab('ailab');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:border-emerald-500/50 hover:text-emerald-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:text-emerald-300"
                  >
                    <Mic className="h-3.5 w-3.5 text-emerald-500" />
                    <span>前往 AI 陪练录音自测</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. 底部可折叠：高效突击 5 条原则 */}
      <section className="overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/90">
        <button
          type="button"
          onClick={() => setPrinciplesOpen((prev) => !prev)}
          className="flex w-full items-center justify-between px-5 py-3.5 text-left transition hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
        >
          <div className="flex items-center gap-2">
            <Lightbulb className="h-4 w-4 text-emerald-500" />
            <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              高效突击 {STUDY_PRINCIPLES.length} 条实战原则（随时提醒自己）
            </span>
          </div>
          {principlesOpen ? (
            <ChevronUp className="h-4 w-4 text-zinc-500" />
          ) : (
            <ChevronDown className="h-4 w-4 text-zinc-500" />
          )}
        </button>

        {principlesOpen && (
          <div className="grid gap-3 border-t border-zinc-200 p-5 sm:grid-cols-2 lg:grid-cols-3 dark:border-zinc-800">
            {STUDY_PRINCIPLES.map((p, idx) => (
              <div
                key={p.titleZh}
                className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3.5 dark:border-zinc-800 dark:bg-zinc-950/60"
              >
                <div className="flex items-center gap-2">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-emerald-500/15 font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                    {idx + 1}
                  </span>
                  <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                    {p.titleZh}
                  </h4>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {p.descZh}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
