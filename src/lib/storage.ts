import type {
  AccentType,
  AiConfig,
  AppState,
  DayCheckIn,
  GitSyncConfig,
  Sm2State,
  SpeechEngine,
  StuckItem,
  ThemeMode,
  WeekCheckIn,
} from '../types';
import {
  TOTAL_PLAN_DAYS,
  clampPlanDay,
  getDayKey,
} from './schedule';

export const STORAGE_KEY = 'fae_sprint_state_v1';

const VALID_THEMES: ReadonlySet<ThemeMode> = new Set(['system', 'dark', 'light']);
const VALID_ACCENTS: ReadonlySet<AccentType> = new Set(['en-US', 'en-GB', 'en-AU']);
const VALID_ENGINES: ReadonlySet<SpeechEngine> = new Set(['auto', 'online', 'system']);
const VALID_PROVIDERS: ReadonlySet<AiConfig['provider']> = new Set([
  'deepseek',
  'openai',
  'siliconflow',
  'qwen',
  'moonshot',
  'custom',
]);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_KEY_RE = /^day-(\d+)$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function createDefaultWeekCheckIn(): WeekCheckIn {
  return {
    vocabDone: false,
    phrasesDone: false,
    mockCallsCount: 0,
    deliverableDone: false,
    milestonePassed: false,
    biggestBlocker: '',
  };
}

function createDefaultWeekCheckIns(): Record<number, WeekCheckIn> {
  const result: Record<number, WeekCheckIn> = {};
  for (let week = 1; week <= 8; week++) {
    result[week] = createDefaultWeekCheckIn();
  }
  return result;
}

export function createDefaultGitSyncConfig(): GitSyncConfig {
  return {
    owner: 'q37203',
    repo: 'fae-sprint-progress',
    branch: 'main',
    path: 'progress.json',
    token: '',
    autoSync: true,
  };
}

export function createDefaultState(): AppState {
  return {
    version: 2,
    updatedAt: new Date().toISOString(),
    theme: 'system',
    schedule: {
      totalDays: TOTAL_PLAN_DAYS,
      currentDay: 1,
    },
    speech: {
      accent: 'en-US',
      rate: 0.95,
      engine: 'auto',
    },
    ai: {
      provider: 'deepseek',
      baseUrl: 'https://api.deepseek.com/v1',
      apiKey: '',
      model: 'deepseek-chat',
    },
    gitSync: createDefaultGitSyncConfig(),
    sm2Vocab: {},
    sm2Phrases: {},
    dayCheckIns: {},
    weekCheckIns: createDefaultWeekCheckIns(),
    stuckItems: [],
    troubleshootCompletions: {},
    callPracticeCount: 0,
  };
}

function sanitizeSm2Map(raw: unknown): Record<string, Sm2State> {
  if (!isRecord(raw)) {
    return {};
  }
  const result: Record<string, Sm2State> = {};
  for (const [id, entry] of Object.entries(raw)) {
    if (!isRecord(entry)) continue;
    const interval =
      typeof entry.interval === 'number' && Number.isFinite(entry.interval) && entry.interval >= 0
        ? entry.interval
        : 0;
    const repetitions =
      typeof entry.repetitions === 'number' &&
      Number.isFinite(entry.repetitions) &&
      entry.repetitions >= 0
        ? Math.floor(entry.repetitions)
        : 0;
    const easeFactor =
      typeof entry.easeFactor === 'number' && Number.isFinite(entry.easeFactor)
        ? Math.max(1.3, entry.easeFactor)
        : 2.5;
    const dueDate =
      typeof entry.dueDate === 'string' && DATE_RE.test(entry.dueDate)
        ? entry.dueDate
        : '2026-12-14';
    const sm2: Sm2State = {
      interval,
      repetitions,
      easeFactor,
      dueDate,
    };
    if (typeof entry.lastReviewed === 'string' && DATE_RE.test(entry.lastReviewed)) {
      sm2.lastReviewed = entry.lastReviewed;
    }
    result[id] = sm2;
  }
  return result;
}

/**
 * 兼容新版 `day-1..day-56` 与旧版 v1 `YYYY-MM-DD` 键：
 * 旧版按日期升序自动平滑迁移为 `day-1`, `day-2`...，完整保留历史打卡与时长记录。
 */
function sanitizeDayCheckIns(
  raw: unknown,
  totalDays: number,
): { map: Record<string, DayCheckIn>; highestDay: number } {
  if (!isRecord(raw)) {
    return { map: {}, highestDay: 0 };
  }

  const result: Record<string, DayCheckIn> = {};
  const legacyEntries: Array<{ sortKey: string; entry: Record<string, unknown> }> = [];
  let highestDay = 0;

  for (const [key, entry] of Object.entries(raw)) {
    if (!isRecord(entry)) continue;

    let resolvedDay: number | null = null;
    if (typeof entry.day === 'number' && Number.isFinite(entry.day) && entry.day >= 1) {
      resolvedDay = clampPlanDay(entry.day, totalDays);
    } else {
      const match = DAY_KEY_RE.exec(key);
      if (match) {
        resolvedDay = clampPlanDay(Number(match[1]), totalDays);
      }
    }

    if (resolvedDay !== null) {
      const completedStepIds = Array.isArray(entry.completedStepIds)
        ? entry.completedStepIds.filter((s): s is string => typeof s === 'string')
        : [];
      const minutesLogged =
        typeof entry.minutesLogged === 'number' &&
        Number.isFinite(entry.minutesLogged) &&
        entry.minutesLogged >= 0
          ? entry.minutesLogged
          : 0;
      const mode = entry.mode === 'weekend' ? 'weekend' : 'weekday';
      const checkedIn =
        typeof entry.checkedIn === 'boolean'
          ? entry.checkedIn
          : completedStepIds.length > 0;

      const dayKey = getDayKey(resolvedDay);
      result[dayKey] = {
        day: resolvedDay,
        mode,
        completedStepIds,
        minutesLogged,
        checkedIn,
      };
      if (resolvedDay > highestDay) {
        highestDay = resolvedDay;
      }
    } else if (DATE_RE.test(key) || (typeof entry.date === 'string' && DATE_RE.test(entry.date))) {
      const sortKey =
        typeof entry.date === 'string' && DATE_RE.test(entry.date) ? entry.date : key;
      legacyEntries.push({ sortKey, entry });
    }
  }

  if (legacyEntries.length > 0) {
    legacyEntries.sort((a, b) => a.sortKey.localeCompare(b.sortKey));
    let nextFreeDay = 1;

    for (const { entry } of legacyEntries) {
      while (nextFreeDay <= totalDays && result[getDayKey(nextFreeDay)]) {
        nextFreeDay += 1;
      }
      if (nextFreeDay > totalDays) {
        break;
      }

      const completedStepIds = Array.isArray(entry.completedStepIds)
        ? entry.completedStepIds.filter((s): s is string => typeof s === 'string')
        : [];
      const minutesLogged =
        typeof entry.minutesLogged === 'number' &&
        Number.isFinite(entry.minutesLogged) &&
        entry.minutesLogged >= 0
          ? entry.minutesLogged
          : 0;
      const mode = entry.mode === 'weekend' ? 'weekend' : 'weekday';
      const checkedIn =
        typeof entry.checkedIn === 'boolean'
          ? entry.checkedIn
          : completedStepIds.length > 0;

      const dayKey = getDayKey(nextFreeDay);
      result[dayKey] = {
        day: nextFreeDay,
        mode,
        completedStepIds,
        minutesLogged,
        checkedIn,
      };
      if (nextFreeDay > highestDay) {
        highestDay = nextFreeDay;
      }
      nextFreeDay += 1;
    }
  }

  return { map: result, highestDay };
}

function sanitizeWeekCheckIns(raw: unknown): Record<number, WeekCheckIn> {
  const result = createDefaultWeekCheckIns();
  if (!isRecord(raw)) {
    return result;
  }
  for (let week = 1; week <= 8; week++) {
    const entry = raw[String(week)] ?? raw[week];
    if (!isRecord(entry)) continue;
    result[week] = {
      vocabDone: Boolean(entry.vocabDone),
      phrasesDone: Boolean(entry.phrasesDone),
      mockCallsCount:
        typeof entry.mockCallsCount === 'number' &&
        Number.isFinite(entry.mockCallsCount) &&
        entry.mockCallsCount >= 0
          ? Math.floor(entry.mockCallsCount)
          : 0,
      deliverableDone: Boolean(entry.deliverableDone),
      milestonePassed: Boolean(entry.milestonePassed),
      biggestBlocker: typeof entry.biggestBlocker === 'string' ? entry.biggestBlocker : '',
    };
  }
  return result;
}

function sanitizeStuckItems(raw: unknown): StuckItem[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const items: StuckItem[] = [];
  for (let i = 0; i < raw.length; i++) {
    const entry = raw[i];
    if (!isRecord(entry)) continue;
    const zh = typeof entry.zh === 'string' ? entry.zh.trim() : '';
    if (!zh) continue;
    const weekNum =
      typeof entry.week === 'number' && Number.isFinite(entry.week)
        ? Math.min(8, Math.max(1, Math.floor(entry.week)))
        : 1;
    items.push({
      id:
        typeof entry.id === 'string' && entry.id.trim()
          ? entry.id
          : `stuck-imported-${Date.now()}-${i}`,
      zh,
      spokenEn: typeof entry.spokenEn === 'string' ? entry.spokenEn : '',
      emailEn: typeof entry.emailEn === 'string' ? entry.emailEn : '',
      week: weekNum,
      createdAt:
        typeof entry.createdAt === 'string' && entry.createdAt
          ? entry.createdAt
          : new Date().toISOString(),
      mastered: Boolean(entry.mastered),
    });
  }
  return items;
}

function sanitizeTroubleshootCompletions(raw: unknown): Record<string, number> {
  if (!isRecord(raw)) {
    return {};
  }
  const result: Record<string, number> = {};
  for (const [caseId, count] of Object.entries(raw)) {
    if (typeof count === 'number' && Number.isFinite(count) && count >= 0) {
      result[caseId] = Math.floor(count);
    }
  }
  return result;
}

function sanitizeGitSync(raw: unknown): GitSyncConfig {
  const defaults = createDefaultGitSyncConfig();
  if (!isRecord(raw)) {
    return defaults;
  }
  const cfg: GitSyncConfig = {
    owner: typeof raw.owner === 'string' && raw.owner.trim() ? raw.owner.trim() : defaults.owner,
    repo: typeof raw.repo === 'string' && raw.repo.trim() ? raw.repo.trim() : defaults.repo,
    branch: typeof raw.branch === 'string' && raw.branch.trim() ? raw.branch.trim() : defaults.branch,
    path: typeof raw.path === 'string' && raw.path.trim() ? raw.path.trim() : defaults.path,
    token: typeof raw.token === 'string' ? raw.token : defaults.token,
    autoSync: typeof raw.autoSync === 'boolean' ? raw.autoSync : defaults.autoSync,
  };
  if (typeof raw.lastSyncedAt === 'string' && raw.lastSyncedAt.trim()) {
    cfg.lastSyncedAt = raw.lastSyncedAt;
  }
  if (typeof raw.lastCommitSha === 'string' && raw.lastCommitSha.trim()) {
    cfg.lastCommitSha = raw.lastCommitSha;
  }
  return cfg;
}

function mergeWithDefaultState(raw: Record<string, unknown>): AppState {
  const defaults = createDefaultState();

  const theme: ThemeMode =
    typeof raw.theme === 'string' && VALID_THEMES.has(raw.theme as ThemeMode)
      ? (raw.theme as ThemeMode)
      : defaults.theme;

  const rawSchedule = isRecord(raw.schedule) ? raw.schedule : {};
  const totalDays =
    typeof rawSchedule.totalDays === 'number' &&
    Number.isFinite(rawSchedule.totalDays) &&
    rawSchedule.totalDays >= 1
      ? Math.floor(rawSchedule.totalDays)
      : defaults.schedule.totalDays;

  const { map: dayCheckIns, highestDay } = sanitizeDayCheckIns(raw.dayCheckIns, totalDays);

  const currentDay =
    typeof rawSchedule.currentDay === 'number' &&
    Number.isFinite(rawSchedule.currentDay) &&
    rawSchedule.currentDay >= 1
      ? clampPlanDay(rawSchedule.currentDay, totalDays)
      : highestDay > 0
        ? clampPlanDay(highestDay, totalDays)
        : defaults.schedule.currentDay;

  const rawSpeech = isRecord(raw.speech) ? raw.speech : {};
  const speech = {
    accent:
      typeof rawSpeech.accent === 'string' && VALID_ACCENTS.has(rawSpeech.accent as AccentType)
        ? (rawSpeech.accent as AccentType)
        : defaults.speech.accent,
    rate:
      typeof rawSpeech.rate === 'number' && Number.isFinite(rawSpeech.rate)
        ? Math.min(2, Math.max(0.5, rawSpeech.rate))
        : defaults.speech.rate,
    engine:
      typeof rawSpeech.engine === 'string' && VALID_ENGINES.has(rawSpeech.engine as SpeechEngine)
        ? (rawSpeech.engine as SpeechEngine)
        : defaults.speech.engine,
  };

  const rawAi = isRecord(raw.ai) ? raw.ai : {};
  const provider: AiConfig['provider'] =
    typeof rawAi.provider === 'string' &&
    VALID_PROVIDERS.has(rawAi.provider as AiConfig['provider'])
      ? (rawAi.provider as AiConfig['provider'])
      : defaults.ai.provider;

  const ai: AiConfig = {
    provider,
    baseUrl: typeof rawAi.baseUrl === 'string' ? rawAi.baseUrl : defaults.ai.baseUrl,
    apiKey: typeof rawAi.apiKey === 'string' ? rawAi.apiKey : defaults.ai.apiKey,
    model: typeof rawAi.model === 'string' ? rawAi.model : defaults.ai.model,
  };

  const callPracticeCount =
    typeof raw.callPracticeCount === 'number' &&
    Number.isFinite(raw.callPracticeCount) &&
    raw.callPracticeCount >= 0
      ? Math.floor(raw.callPracticeCount)
      : defaults.callPracticeCount;

  const updatedAt =
    typeof raw.updatedAt === 'string' && !Number.isNaN(Date.parse(raw.updatedAt))
      ? raw.updatedAt
      : defaults.updatedAt;

  return {
    version: 2,
    updatedAt,
    theme,
    schedule: {
      totalDays,
      currentDay,
    },
    speech,
    ai,
    gitSync: sanitizeGitSync(raw.gitSync),
    sm2Vocab: sanitizeSm2Map(raw.sm2Vocab),
    sm2Phrases: sanitizeSm2Map(raw.sm2Phrases),
    dayCheckIns,
    weekCheckIns: sanitizeWeekCheckIns(raw.weekCheckIns),
    stuckItems: sanitizeStuckItems(raw.stuckItems),
    troubleshootCompletions: sanitizeTroubleshootCompletions(raw.troubleshootCompletions),
    callPracticeCount,
  };
}

/**
 * 从 localStorage 加载状态并自动与 v2 默认结构深度合并，向下兼容旧版 v1 数据。
 */
export function loadState(): AppState {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createDefaultState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createDefaultState();
    }
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) {
      return createDefaultState();
    }
    return mergeWithDefaultState(parsed);
  } catch {
    return createDefaultState();
  }
}

/**
 * 持久化保存应用状态至 localStorage。
 */
export function saveState(state: AppState): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // 忽略隐私模式或存储配额异常，防止打断主流程
  }
}

/**
 * 将当前学习进度序列化为可读的 JSON 备份字符串。
 */
export function exportStateJson(state: AppState): string {
  return JSON.stringify(state, null, 2);
}

const KNOWN_TOP_LEVEL_KEYS = [
  'version',
  'updatedAt',
  'theme',
  'schedule',
  'speech',
  'ai',
  'gitSync',
  'sm2Vocab',
  'sm2Phrases',
  'dayCheckIns',
  'weekCheckIns',
  'stuckItems',
  'troubleshootCompletions',
  'callPracticeCount',
];

/**
 * 校验导入的 JSON 备份字符串（兼容 v1 与 v2），补全缺失默认字段；格式不合法时抛出清晰中文错误。
 */
export function parseAndValidateImport(raw: string): AppState {
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    throw new Error('导入内容为空，请选择有效的 JSON 备份文件。');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('JSON 格式解析失败，请确认备份文件未被截断或损坏。');
  }

  if (!isRecord(parsed)) {
    throw new Error('备份数据结构不正确，根级内容必须是 JSON 对象。');
  }

  const hasKnownKey = KNOWN_TOP_LEVEL_KEYS.some((key) => key in parsed);
  if (!hasKnownKey) {
    throw new Error('该文件不是有效的 FAE 8周突击备份文件（未识别到任何进度字段）。');
  }

  if (parsed.schedule !== undefined && !isRecord(parsed.schedule)) {
    throw new Error('备份文件中的 schedule（学习计划）字段格式无效。');
  }
  if (isRecord(parsed.schedule)) {
    if (
      parsed.schedule.totalDays !== undefined &&
      (typeof parsed.schedule.totalDays !== 'number' ||
        !Number.isFinite(parsed.schedule.totalDays) ||
        parsed.schedule.totalDays < 1)
    ) {
      throw new Error('学习计划总天数（totalDays）格式无效，应为正整数。');
    }
    if (
      parsed.schedule.currentDay !== undefined &&
      (typeof parsed.schedule.currentDay !== 'number' ||
        !Number.isFinite(parsed.schedule.currentDay) ||
        parsed.schedule.currentDay < 1)
    ) {
      throw new Error('当前学习天数（currentDay）格式无效，应为正整数。');
    }
  }

  if (parsed.stuckItems !== undefined && !Array.isArray(parsed.stuckItems)) {
    throw new Error('备份文件中的 stuckItems（卡壳本）字段格式无效，应为数组。');
  }
  if (parsed.sm2Vocab !== undefined && !isRecord(parsed.sm2Vocab)) {
    throw new Error('备份文件中的 sm2Vocab（词汇进度）字段格式无效。');
  }
  if (parsed.sm2Phrases !== undefined && !isRecord(parsed.sm2Phrases)) {
    throw new Error('备份文件中的 sm2Phrases（话术进度）字段格式无效。');
  }
  if (parsed.dayCheckIns !== undefined && !isRecord(parsed.dayCheckIns)) {
    throw new Error('备份文件中的 dayCheckIns（每日打卡）字段格式无效。');
  }
  if (parsed.weekCheckIns !== undefined && !isRecord(parsed.weekCheckIns)) {
    throw new Error('备份文件中的 weekCheckIns（每周打卡）字段格式无效。');
  }

  return mergeWithDefaultState(parsed);
}
