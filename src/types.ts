export type TabId = 'today' | 'flashcards' | 'phrases' | 'troubleshoot' | 'ailab';
export type ThemeMode = 'system' | 'dark' | 'light';
export type AccentType = 'en-US' | 'en-GB' | 'en-AU';
export type VocabGroup = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
export type Sm2Rating = 1 | 2 | 3 | 4;

export interface VocabItem {
  id: string;
  group: VocabGroup;
  week: number;
  en: string;
  ipa: string;
  zh: string;
  exampleEn: string;
  exampleZh: string;
}

export interface PhraseLine {
  id: string;
  en: string;
  zh: string;
}

export interface PhraseScenario {
  id: number;
  week: number;
  category: string;
  titleZh: string;
  titleEn: string;
  tipZh?: string;
  lines: PhraseLine[];
}

export interface EmailTemplate {
  id: string;
  titleZh: string;
  scenarioZh: string;
  subject: string;
  body: string;
  fields: { key: string; labelZh: string; defaultValue: string }[];
}

export interface TravelScenario {
  id: string;
  titleZh: string;
  icon: string;
  lines: { en: string; zh: string }[];
}

export interface WeekPlan {
  week: number;
  titleZh: string;
  focusZh: string;
  vocabGroups: VocabGroup[];
  phraseIds: number[];
  deliverableZh: string;
  milestoneTest?: {
    titleZh: string;
    methodZh: string;
    criteriaZh: string;
  };
}

export interface DailyStep {
  id: string;
  titleZh: string;
  detailZh: string;
  minutes: number;
  targetTab: TabId;
}

export interface SystemNodeInfo {
  id: string;
  en: string;
  zh: string;
  roleZh: string;
  roleEn: string;
  checkPointsZh: string[];
}

export interface KnowledgeCard {
  id: string;
  titleZh: string;
  titleEn: string;
  summaryZh: string;
  bullets: { label: string; descZh: string; enTerm: string }[];
}

export interface TroubleshootOption {
  labelZh: string;
  labelEn: string;
  nextNodeId: string;
  isBestPractice?: boolean;
}

export interface TroubleshootNode {
  id: string;
  questionZh: string;
  questionEn: string;
  customerReplyZh?: string;
  customerReplyEn?: string;
  hintZh?: string;
  isResolution?: boolean;
  resolutionSummaryZh?: string;
  resolutionSummaryEn?: string;
  options?: TroubleshootOption[];
}

export interface TroubleshootCase {
  id: string;
  titleZh: string;
  titleEn: string;
  symptomZh: string;
  symptomEn: string;
  difficulty: 'easy' | 'medium' | 'hard';
  startNodeId: string;
  nodes: Record<string, TroubleshootNode>;
}

export interface Sm2State {
  interval: number;
  repetitions: number;
  easeFactor: number;
  dueDate: string;
  lastReviewed?: string;
}

export interface DayCheckIn {
  date: string;
  mode: 'weekday' | 'weekend';
  completedStepIds: string[];
  minutesLogged: number;
}

export interface WeekCheckIn {
  vocabDone: boolean;
  phrasesDone: boolean;
  mockCallsCount: number;
  deliverableDone: boolean;
  milestonePassed?: boolean;
  biggestBlocker: string;
}

export interface StuckItem {
  id: string;
  zh: string;
  spokenEn: string;
  emailEn: string;
  week: number;
  createdAt: string;
  mastered: boolean;
}

export interface AiConfig {
  provider: 'deepseek' | 'openai' | 'siliconflow' | 'qwen' | 'moonshot' | 'custom';
  baseUrl: string;
  apiKey: string;
  model: string;
}

export interface ScheduleConfig {
  startDate: string;
  onboardingDate: string;
  skipSpringFestival: boolean;
}

export interface SpeechConfig {
  accent: AccentType;
  rate: number;
}

export interface RecordingMeta {
  id: string;
  title: string;
  week: number;
  tag: 'call' | 'training' | 'phrase';
  durationSec: number;
  mimeType: string;
  createdAt: string;
}

export interface AppState {
  version: number;
  theme: ThemeMode;
  schedule: ScheduleConfig;
  speech: SpeechConfig;
  ai: AiConfig;
  sm2Vocab: Record<string, Sm2State>;
  sm2Phrases: Record<string, Sm2State>;
  dayCheckIns: Record<string, DayCheckIn>;
  weekCheckIns: Record<number, WeekCheckIn>;
  stuckItems: StuckItem[];
  troubleshootCompletions: Record<string, number>;
  callPracticeCount: number;
}
