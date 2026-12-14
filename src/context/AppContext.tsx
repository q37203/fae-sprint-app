import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type {
  AiConfig,
  AppState,
  ScheduleConfig,
  Sm2Rating,
  SpeechConfig,
  StuckItem,
  TabId,
  ThemeMode,
  WeekCheckIn,
} from '../types';
import { computeScheduleInfo } from '../lib/schedule';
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
  updateTheme: (theme: ThemeMode) => void;
  updateSchedule: (patch: Partial<ScheduleConfig>) => void;
  updateSpeech: (patch: Partial<SpeechConfig>) => void;
  updateAi: (patch: Partial<AiConfig>) => void;
  rateVocab: (id: string, rating: Sm2Rating) => void;
  ratePhrase: (id: string, rating: Sm2Rating) => void;
  toggleDayStep: (
    dateStr: string,
    mode: 'weekday' | 'weekend',
    stepId: string,
    minutes: number,
  ) => void;
  updateWeekCheckIn: (week: number, patch: Partial<WeekCheckIn>) => void;
  addStuckItem: (item: Omit<StuckItem, 'id' | 'createdAt' | 'mastered'>) => void;
  updateStuckItem: (id: string, patch: Partial<StuckItem>) => void;
  deleteStuckItem: (id: string) => void;
  incrementTroubleshoot: (caseId: string) => void;
  incrementCallPractice: (week: number) => void;
  importAppState: (next: AppState) => void;
  resetAppState: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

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

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadState());
  const [activeTab, setActiveTab] = useState<TabId>('today');
  const [selectedWeek, setSelectedWeekState] = useState<number>(
    () => computeScheduleInfo(state.schedule).currentWeek,
  );
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [systemDark, setSystemDark] = useState<boolean>(() => getSystemPrefersDark());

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

  const setSelectedWeek = useCallback((week: number) => {
    setSelectedWeekState(clampWeek(week));
  }, []);

  const updateTheme = useCallback((theme: ThemeMode) => {
    setState((prev) => ({
      ...prev,
      theme,
    }));
  }, []);

  const updateSchedule = useCallback((patch: Partial<ScheduleConfig>) => {
    setState((prev) => ({
      ...prev,
      schedule: {
        ...prev.schedule,
        ...patch,
      },
    }));
  }, []);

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

  const rateVocab = useCallback((id: string, rating: Sm2Rating) => {
    setState((prev) => ({
      ...prev,
      sm2Vocab: {
        ...prev.sm2Vocab,
        [id]: reviewSm2(prev.sm2Vocab[id], rating),
      },
    }));
  }, []);

  const ratePhrase = useCallback((id: string, rating: Sm2Rating) => {
    setState((prev) => ({
      ...prev,
      sm2Phrases: {
        ...prev.sm2Phrases,
        [id]: reviewSm2(prev.sm2Phrases[id], rating),
      },
    }));
  }, []);

  const toggleDayStep = useCallback(
    (dateStr: string, mode: 'weekday' | 'weekend', stepId: string, minutes: number) => {
      setState((prev) => {
        const existing = prev.dayCheckIns[dateStr] ?? {
          date: dateStr,
          mode,
          completedStepIds: [],
          minutesLogged: 0,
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
            [dateStr]: {
              date: dateStr,
              mode,
              completedStepIds: nextStepIds,
              minutesLogged: nextMinutes,
            },
          },
        };
      });
    },
    [],
  );

  const updateWeekCheckIn = useCallback((week: number, patch: Partial<WeekCheckIn>) => {
    const targetWeek = clampWeek(week);
    setState((prev) => {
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
  }, []);

  const addStuckItem = useCallback(
    (item: Omit<StuckItem, 'id' | 'createdAt' | 'mastered'>) => {
      const newItem: StuckItem = {
        ...item,
        week: clampWeek(item.week),
        id: `stuck-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: new Date().toISOString(),
        mastered: false,
      };
      setState((prev) => ({
        ...prev,
        stuckItems: [newItem, ...prev.stuckItems],
      }));
    },
    [],
  );

  const updateStuckItem = useCallback((id: string, patch: Partial<StuckItem>) => {
    setState((prev) => ({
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
  }, []);

  const deleteStuckItem = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      stuckItems: prev.stuckItems.filter((item) => item.id !== id),
    }));
  }, []);

  const incrementTroubleshoot = useCallback((caseId: string) => {
    setState((prev) => ({
      ...prev,
      troubleshootCompletions: {
        ...prev.troubleshootCompletions,
        [caseId]: (prev.troubleshootCompletions[caseId] ?? 0) + 1,
      },
    }));
  }, []);

  const incrementCallPractice = useCallback((week: number) => {
    const targetWeek = clampWeek(week);
    setState((prev) => {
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
  }, []);

  const importAppState = useCallback((next: AppState) => {
    setState(next);
    setSelectedWeekState(computeScheduleInfo(next.schedule).currentWeek);
  }, []);

  const resetAppState = useCallback(() => {
    const fresh = createDefaultState();
    setState(fresh);
    setSelectedWeekState(computeScheduleInfo(fresh.schedule).currentWeek);
  }, []);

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
      updateTheme,
      updateSchedule,
      updateSpeech,
      updateAi,
      rateVocab,
      ratePhrase,
      toggleDayStep,
      updateWeekCheckIn,
      addStuckItem,
      updateStuckItem,
      deleteStuckItem,
      incrementTroubleshoot,
      incrementCallPractice,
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
      updateTheme,
      updateSchedule,
      updateSpeech,
      updateAi,
      rateVocab,
      ratePhrase,
      toggleDayStep,
      updateWeekCheckIn,
      addStuckItem,
      updateStuckItem,
      deleteStuckItem,
      incrementTroubleshoot,
      incrementCallPractice,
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
