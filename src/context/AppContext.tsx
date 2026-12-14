import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type {
  AiConfig,
  AppState,
  GitSyncConfig,
  ScheduleConfig,
  Sm2Rating,
  SpeechConfig,
  StuckItem,
  SyncStatus,
  TabId,
  ThemeMode,
  WeekCheckIn,
} from '../types';
import {
  hasGitSyncConfig,
  mergeRemoteState,
  pullProgressFromGit,
  pushProgressToGit,
} from '../lib/gitSync';
import {
  clampPlanDay,
  getDayKey,
  getRecommendedModeForDay,
  getWeekForDay,
  isPlanDayCheckedIn,
} from '../lib/schedule';
import { reviewSm2 } from '../lib/sm2';
import {
  createDefaultState,
  createDefaultWeekCheckIn,
  loadState,
  saveState,
} from '../lib/storage';

export interface AppContextValue {
  state: AppState;
  activeTab: TabId;
  setActiveTab: (tab: TabId) => void;
  selectedWeek: number;
  setSelectedWeek: (week: number) => void;
  settingsOpen: boolean;
  setSettingsOpen: (open: boolean) => void;
  resolvedTheme: 'dark' | 'light';
  syncStatus: SyncStatus;
  syncMessage: string;
  updateTheme: (theme: ThemeMode) => void;
  updateSchedule: (patch: Partial<ScheduleConfig>) => void;
  updateSpeech: (patch: Partial<SpeechConfig>) => void;
  updateAi: (patch: Partial<AiConfig>) => void;
  updateGitSync: (patch: Partial<GitSyncConfig>) => void;
  setCurrentPlanDay: (day: number) => void;
  advanceToNextDay: () => void;
  toggleDayCheckIn: (day: number, mode: 'weekday' | 'weekend') => void;
  toggleDayStep: (
    day: number,
    mode: 'weekday' | 'weekend',
    stepId: string,
    minutes: number,
  ) => void;
  rateVocab: (id: string, rating: Sm2Rating) => void;
  ratePhrase: (id: string, rating: Sm2Rating) => void;
  updateWeekCheckIn: (week: number, patch: Partial<WeekCheckIn>) => void;
  addStuckItem: (item: Omit<StuckItem, 'id' | 'createdAt' | 'mastered'>) => void;
  updateStuckItem: (id: string, patch: Partial<StuckItem>) => void;
  deleteStuckItem: (id: string) => void;
  incrementTroubleshoot: (caseId: string) => void;
  incrementCallPractice: (week: number) => void;
  syncPushToGit: () => Promise<{ ok: boolean; message: string }>;
  syncPullFromGit: (force?: boolean) => Promise<{ ok: boolean; message: string }>;
  importAppState: (next: AppState) => void;
  resetAppState: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);
const AUTO_SYNC_DEBOUNCE_MS = 4000;

function getSystemPrefersDark(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) {
    return false;
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function clampWeek(week: number): number {
  if (!Number.isFinite(week)) return 1;
  return Math.min(8, Math.max(1, Math.floor(week)));
}

function hasLocalLearningProgress(s: AppState): boolean {
  if (Object.keys(s.sm2Vocab).length > 0) return true;
  if (Object.keys(s.sm2Phrases).length > 0) return true;
  if (Object.keys(s.dayCheckIns).length > 0) return true;
  if (s.stuckItems.length > 0) return true;
  if (Object.keys(s.troubleshootCompletions).length > 0) return true;
  if (s.callPracticeCount > 0) return true;
  if (s.schedule.currentDay > 1) return true;
  for (let week = 1; week <= 8; week++) {
    const w = s.weekCheckIns[week];
    if (
      w &&
      (w.vocabDone ||
        w.phrasesDone ||
        w.deliverableDone ||
        w.milestonePassed ||
        w.mockCallsCount > 0 ||
        w.biggestBlocker.trim().length > 0)
    ) {
      return true;
    }
  }
  return false;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadState());
  const [activeTab, setActiveTab] = useState<TabId>('today');
  const [selectedWeek, setSelectedWeekState] = useState<number>(
    () => getWeekForDay(state.schedule.currentDay),
  );
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [systemDark, setSystemDark] = useState<boolean>(() => getSystemPrefersDark());
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [syncMessage, setSyncMessage] = useState<string>('');
  const [dirtyTick, setDirtyTick] = useState<number>(0);

  const stateRef = useRef<AppState>(state);
  stateRef.current = state;

  // 用于追踪在推送期间是否有新的学习变更发生，以及防止回写 lastSyncedAt 触发二次脏标记
  const mutationVersionRef = useRef<number>(0);
  const syncInFlightRef = useRef<boolean>(false);

  // 监听操作系统深浅色模式变化
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) {
      return;
    }
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (event: MediaQueryListEvent) => {
      setSystemDark(event.matches);
    };
    setSystemDark(mediaQuery.matches);
    mediaQuery.addEventListener('change', handleChange);
    return () => {
      mediaQuery.removeEventListener('change', handleChange);
    };
  }, []);

  const resolvedTheme: 'dark' | 'light' =
    state.theme === 'system' ? (systemDark ? 'dark' : 'light') : state.theme;

  // 同步 HTML 根节点 dark class 与原生表单 color-scheme
  useEffect(() => {
    if (typeof document === 'undefined') {
      return;
    }
    const root = document.documentElement;
    root.classList.toggle('dark', resolvedTheme === 'dark');
    root.style.colorScheme = resolvedTheme;
  }, [resolvedTheme]);

  // 自动持久化至 localStorage
  useEffect(() => {
    saveState(state);
  }, [state]);

  /**
   * 统一包装所有学习进度变更：更新 updatedAt 并在已配置 Git Token 时标记 dirty 触发防抖同步。
   */
  const mutateLearningState = useCallback((updater: (prev: AppState) => AppState) => {
    const nowIso = new Date().toISOString();
    mutationVersionRef.current += 1;
    setState((prev) => {
      const next = updater(prev);
      return {
        ...next,
        updatedAt: nowIso,
      };
    });
    if (hasGitSyncConfig(stateRef.current.gitSync)) {
      setSyncStatus('dirty');
      setSyncMessage('有未同步的本地进度变更');
      setDirtyTick((n) => n + 1);
    }
  }, []);

  const syncPushToGit = useCallback(async (): Promise<{ ok: boolean; message: string }> => {
    const snapshot = stateRef.current;
    if (!hasGitSyncConfig(snapshot.gitSync)) {
      const msg = '请先在设置中填写 GitHub 仓库与 Token。';
      setSyncStatus('idle');
      setSyncMessage(msg);
      return { ok: false, message: msg };
    }

    if (syncInFlightRef.current) {
      return { ok: false, message: '正在同步中，请稍候…' };
    }

    syncInFlightRef.current = true;
    const pushVersion = mutationVersionRef.current;
    setSyncStatus('syncing');
    setSyncMessage('正在同步进度到 GitHub…');

    try {
      const result = await pushProgressToGit(snapshot.gitSync, snapshot);
      if (!result.ok) {
        setSyncStatus('error');
        setSyncMessage(result.message);
        return { ok: false, message: result.message };
      }

      // 仅回写同步元数据，不调用 mutateLearningState，避免触发二次 dirty 死循环
      setState((prev) => ({
        ...prev,
        gitSync: {
          ...prev.gitSync,
          lastSyncedAt: result.syncedAt ?? new Date().toISOString(),
          lastCommitSha: result.sha ?? prev.gitSync.lastCommitSha,
        },
      }));

      if (mutationVersionRef.current > pushVersion) {
        setSyncStatus('dirty');
        setSyncMessage('同步期间有新变更，稍后将再次自动同步');
      } else {
        setSyncStatus('synced');
        setSyncMessage(result.message);
      }

      return { ok: true, message: result.message };
    } finally {
      syncInFlightRef.current = false;
    }
  }, []);

  const syncPullFromGit = useCallback(
    async (force = false): Promise<{ ok: boolean; message: string }> => {
      const local = stateRef.current;
      if (!hasGitSyncConfig(local.gitSync)) {
        const msg = '请先在设置中填写 GitHub 仓库与 Token。';
        setSyncStatus('idle');
        setSyncMessage(msg);
        return { ok: false, message: msg };
      }

      if (syncInFlightRef.current) {
        return { ok: false, message: '正在同步中，请稍候…' };
      }

      syncInFlightRef.current = true;
      setSyncStatus('syncing');
      setSyncMessage('正在从 GitHub 拉取进度…');

      try {
        const result = await pullProgressFromGit(local.gitSync);
        if (!result.ok) {
          setSyncStatus('error');
          setSyncMessage(result.message);
          return { ok: false, message: result.message };
        }

        if (result.empty || !result.state) {
          setSyncStatus('idle');
          setSyncMessage(result.message);
          return { ok: true, message: result.message };
        }

        const remote = result.state;
        const latestLocal = stateRef.current;
        const remoteTime = Date.parse(remote.updatedAt || '') || 0;
        const localTime = Date.parse(latestLocal.updatedAt || '') || 0;
        const localIsPristine = !hasLocalLearningProgress(latestLocal);

        if (!force && !localIsPristine && remoteTime <= localTime) {
          setSyncStatus('synced');
          setSyncMessage('本机进度已是最新');
          return { ok: true, message: '本机进度已是最新，无需覆盖。' };
        }

        const merged = mergeRemoteState(latestLocal, remote);
        const nowIso = new Date().toISOString();
        const finalState: AppState = {
          ...merged,
          gitSync: {
            ...merged.gitSync,
            lastSyncedAt: nowIso,
            lastCommitSha: result.sha ?? merged.gitSync.lastCommitSha,
          },
        };

        // 直接应用云端状态，不触发 dirty 回写循环
        setState(finalState);
        setSelectedWeekState(getWeekForDay(finalState.schedule.currentDay));
        setSyncStatus('synced');
        setSyncMessage('已从 GitHub 同步最新进度');
        return { ok: true, message: '已从 GitHub 拉取并更新本地进度。' };
      } finally {
        syncInFlightRef.current = false;
      }
    },
    [],
  );

  // 应用启动时若已配置 GitHub Token，自动尝试拉取一次云端最新进度
  const didStartupPullRef = useRef<boolean>(false);
  useEffect(() => {
    if (didStartupPullRef.current) return;
    didStartupPullRef.current = true;
    if (hasGitSyncConfig(stateRef.current.gitSync)) {
      void syncPullFromGit(false);
    }
  }, [syncPullFromGit]);

  // 开启 autoSync 且配置有效时，学习变更防抖 4 秒后自动推送到 GitHub
  useEffect(() => {
    if (dirtyTick === 0) return;
    const cfg = stateRef.current.gitSync;
    if (!cfg.autoSync || !hasGitSyncConfig(cfg)) {
      return;
    }
    const timer = setTimeout(() => {
      void syncPushToGit();
    }, AUTO_SYNC_DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [
    dirtyTick,
    state.gitSync.autoSync,
    state.gitSync.owner,
    state.gitSync.repo,
    state.gitSync.branch,
    state.gitSync.path,
    state.gitSync.token,
    syncPushToGit,
  ]);

  const setSelectedWeek = useCallback((week: number) => {
    setSelectedWeekState(clampWeek(week));
  }, []);

  const updateTheme = useCallback((theme: ThemeMode) => {
    setState((prev) => ({
      ...prev,
      theme,
    }));
  }, []);

  const updateSchedule = useCallback(
    (patch: Partial<ScheduleConfig>) => {
      let resolvedDay: number | null = null;
      mutateLearningState((prev) => {
        const nextTotal =
          patch.totalDays !== undefined &&
          Number.isFinite(patch.totalDays) &&
          patch.totalDays >= 1
            ? Math.floor(patch.totalDays)
            : prev.schedule.totalDays;
        const nextCurrent = clampPlanDay(
          patch.currentDay !== undefined ? patch.currentDay : prev.schedule.currentDay,
          nextTotal,
        );
        resolvedDay = nextCurrent;
        return {
          ...prev,
          schedule: {
            totalDays: nextTotal,
            currentDay: nextCurrent,
          },
        };
      });
      if (resolvedDay !== null) {
        setSelectedWeekState(getWeekForDay(resolvedDay));
      }
    },
    [mutateLearningState],
  );

  const updateSpeech = useCallback((patch: Partial<SpeechConfig>) => {
    setState((prev) => ({
      ...prev,
      speech: {
        ...prev.speech,
        ...patch,
      },
    }));
  }, []);

  const updateAi = useCallback((patch: Partial<AiConfig>) => {
    setState((prev) => ({
      ...prev,
      ai: {
        ...prev.ai,
        ...patch,
      },
    }));
  }, []);

  const updateGitSync = useCallback((patch: Partial<GitSyncConfig>) => {
    setState((prev) => {
      const nextCfg: GitSyncConfig = {
        ...prev.gitSync,
        ...patch,
      };
      if (!hasGitSyncConfig(nextCfg)) {
        setSyncStatus('idle');
        setSyncMessage('');
      }
      return {
        ...prev,
        gitSync: nextCfg,
      };
    });
  }, []);

  const setCurrentPlanDay = useCallback(
    (day: number) => {
      const targetDay = clampPlanDay(day, stateRef.current.schedule.totalDays);
      mutateLearningState((prev) => {
        const clamped = clampPlanDay(day, prev.schedule.totalDays);
        return {
          ...prev,
          schedule: {
            ...prev.schedule,
            currentDay: clamped,
          },
        };
      });
      setSelectedWeekState(getWeekForDay(targetDay));
    },
    [mutateLearningState],
  );

  const advanceToNextDay = useCallback(() => {
    const curTotal = stateRef.current.schedule.totalDays;
    const curDay = clampPlanDay(stateRef.current.schedule.currentDay, curTotal);
    const nextDay = clampPlanDay(curDay + 1, curTotal);

    mutateLearningState((prev) => {
      const total = prev.schedule.totalDays;
      const current = clampPlanDay(prev.schedule.currentDay, total);
      const dayKey = getDayKey(current);
      const existing = prev.dayCheckIns[dayKey];
      const mode = existing?.mode ?? getRecommendedModeForDay(current);

      return {
        ...prev,
        schedule: {
          ...prev.schedule,
          currentDay: clampPlanDay(current + 1, total),
        },
        dayCheckIns: {
          ...prev.dayCheckIns,
          [dayKey]: {
            day: current,
            mode,
            completedStepIds: existing?.completedStepIds ?? [],
            minutesLogged: existing?.minutesLogged ?? 0,
            checkedIn: true,
          },
        },
      };
    });
    setSelectedWeekState(getWeekForDay(nextDay));
  }, [mutateLearningState]);

  const toggleDayCheckIn = useCallback(
    (day: number, mode: 'weekday' | 'weekend') => {
      mutateLearningState((prev) => {
        const targetDay = clampPlanDay(day, prev.schedule.totalDays);
        const dayKey = getDayKey(targetDay);
        const existing = prev.dayCheckIns[dayKey];
        const currentlyChecked = isPlanDayCheckedIn(prev.dayCheckIns, targetDay);

        if (currentlyChecked) {
          return {
            ...prev,
            dayCheckIns: {
              ...prev.dayCheckIns,
              [dayKey]: {
                day: targetDay,
                mode,
                completedStepIds: [],
                minutesLogged: 0,
                checkedIn: false,
              },
            },
          };
        }

        return {
          ...prev,
          dayCheckIns: {
            ...prev.dayCheckIns,
            [dayKey]: {
              day: targetDay,
              mode,
              completedStepIds: existing?.completedStepIds ?? [],
              minutesLogged: existing?.minutesLogged ?? 0,
              checkedIn: true,
            },
          },
        };
      });
    },
    [mutateLearningState],
  );

  const toggleDayStep = useCallback(
    (day: number, mode: 'weekday' | 'weekend', stepId: string, minutes: number) => {
      mutateLearningState((prev) => {
        const targetDay = clampPlanDay(day, prev.schedule.totalDays);
        const dayKey = getDayKey(targetDay);
        const existing = prev.dayCheckIns[dayKey] ?? {
          day: targetDay,
          mode,
          completedStepIds: [],
          minutesLogged: 0,
          checkedIn: false,
        };
        const alreadyDone = existing.completedStepIds.includes(stepId);
        const nextStepIds = alreadyDone
          ? existing.completedStepIds.filter((id) => id !== stepId)
          : [...existing.completedStepIds, stepId];
        const nextMinutes = alreadyDone
          ? Math.max(0, existing.minutesLogged - minutes)
          : existing.minutesLogged + minutes;

        return {
          ...prev,
          dayCheckIns: {
            ...prev.dayCheckIns,
            [dayKey]: {
              day: targetDay,
              mode,
              completedStepIds: nextStepIds,
              minutesLogged: nextMinutes,
              checkedIn: nextStepIds.length > 0,
            },
          },
        };
      });
    },
    [mutateLearningState],
  );

  const rateVocab = useCallback(
    (id: string, rating: Sm2Rating) => {
      mutateLearningState((prev) => ({
        ...prev,
        sm2Vocab: {
          ...prev.sm2Vocab,
          [id]: reviewSm2(prev.sm2Vocab[id], rating),
        },
      }));
    },
    [mutateLearningState],
  );

  const ratePhrase = useCallback(
    (id: string, rating: Sm2Rating) => {
      mutateLearningState((prev) => ({
        ...prev,
        sm2Phrases: {
          ...prev.sm2Phrases,
          [id]: reviewSm2(prev.sm2Phrases[id], rating),
        },
      }));
    },
    [mutateLearningState],
  );

  const updateWeekCheckIn = useCallback(
    (week: number, patch: Partial<WeekCheckIn>) => {
      const targetWeek = clampWeek(week);
      mutateLearningState((prev) => {
        const current = prev.weekCheckIns[targetWeek] ?? createDefaultWeekCheckIn();
        return {
          ...prev,
          weekCheckIns: {
            ...prev.weekCheckIns,
            [targetWeek]: {
              ...current,
              ...patch,
            },
          },
        };
      });
    },
    [mutateLearningState],
  );

  const addStuckItem = useCallback(
    (item: Omit<StuckItem, 'id' | 'createdAt' | 'mastered'>) => {
      const newItem: StuckItem = {
        ...item,
        week: clampWeek(item.week),
        id: `stuck-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: new Date().toISOString(),
        mastered: false,
      };
      mutateLearningState((prev) => ({
        ...prev,
        stuckItems: [newItem, ...prev.stuckItems],
      }));
    },
    [mutateLearningState],
  );

  const updateStuckItem = useCallback(
    (id: string, patch: Partial<StuckItem>) => {
      mutateLearningState((prev) => ({
        ...prev,
        stuckItems: prev.stuckItems.map((item) =>
          item.id === id
            ? {
                ...item,
                ...patch,
                week: patch.week !== undefined ? clampWeek(patch.week) : item.week,
              }
            : item,
        ),
      }));
    },
    [mutateLearningState],
  );

  const deleteStuckItem = useCallback(
    (id: string) => {
      mutateLearningState((prev) => ({
        ...prev,
        stuckItems: prev.stuckItems.filter((item) => item.id !== id),
      }));
    },
    [mutateLearningState],
  );

  const incrementTroubleshoot = useCallback(
    (caseId: string) => {
      mutateLearningState((prev) => ({
        ...prev,
        troubleshootCompletions: {
          ...prev.troubleshootCompletions,
          [caseId]: (prev.troubleshootCompletions[caseId] ?? 0) + 1,
        },
      }));
    },
    [mutateLearningState],
  );

  const incrementCallPractice = useCallback(
    (week: number) => {
      const targetWeek = clampWeek(week);
      mutateLearningState((prev) => {
        const currentWeekCheckIn =
          prev.weekCheckIns[targetWeek] ?? createDefaultWeekCheckIn();
        return {
          ...prev,
          callPracticeCount: prev.callPracticeCount + 1,
          weekCheckIns: {
            ...prev.weekCheckIns,
            [targetWeek]: {
              ...currentWeekCheckIn,
              mockCallsCount: currentWeekCheckIn.mockCallsCount + 1,
            },
          },
        };
      });
    },
    [mutateLearningState],
  );

  const importAppState = useCallback(
    (next: AppState) => {
      mutateLearningState(() => next);
      setSelectedWeekState(getWeekForDay(next.schedule.currentDay));
    },
    [mutateLearningState],
  );

  const resetAppState = useCallback(() => {
    const fresh = createDefaultState();
    mutateLearningState(() => fresh);
    setSelectedWeekState(getWeekForDay(fresh.schedule.currentDay));
  }, [mutateLearningState]);

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      activeTab,
      setActiveTab,
      selectedWeek,
      setSelectedWeek,
      settingsOpen,
      setSettingsOpen,
      resolvedTheme,
      syncStatus,
      syncMessage,
      updateTheme,
      updateSchedule,
      updateSpeech,
      updateAi,
      updateGitSync,
      setCurrentPlanDay,
      advanceToNextDay,
      toggleDayCheckIn,
      toggleDayStep,
      rateVocab,
      ratePhrase,
      updateWeekCheckIn,
      addStuckItem,
      updateStuckItem,
      deleteStuckItem,
      incrementTroubleshoot,
      incrementCallPractice,
      syncPushToGit,
      syncPullFromGit,
      importAppState,
      resetAppState,
    }),
    [
      state,
      activeTab,
      selectedWeek,
      setSelectedWeek,
      settingsOpen,
      resolvedTheme,
      syncStatus,
      syncMessage,
      updateTheme,
      updateSchedule,
      updateSpeech,
      updateAi,
      updateGitSync,
      setCurrentPlanDay,
      advanceToNextDay,
      toggleDayCheckIn,
      toggleDayStep,
      rateVocab,
      ratePhrase,
      updateWeekCheckIn,
      addStuckItem,
      updateStuckItem,
      deleteStuckItem,
      incrementTroubleshoot,
      incrementCallPractice,
      syncPushToGit,
      syncPullFromGit,
      importAppState,
      resetAppState,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp 必须在 <AppProvider> 内部调用。');
  }
  return ctx;
}
