import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  PhoneCall,
  PhoneOff,
  Mic,
  MicOff,
  Send,
  Volume2,
  Square,
  Copy,
  Check,
  ExternalLink,
  Settings,
  Sparkles,
  GraduationCap,
  Play,
  Pause,
  RotateCcw,
  BookMarked,
  Plus,
  Trash2,
  CheckCircle2,
  Circle,
  Loader2,
  HardDrive,
  Download,
  BookmarkPlus,
  BookmarkCheck,
  Edit3,
  Save,
  X,
  HelpCircle,
  ChevronRight,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import {
  CALL_PROBLEMS,
  DEALER_COUNTRIES,
  EXTERNAL_AI_LINKS,
  TRAINING_TOPICS,
  WEEKS,
  buildCallPrompt,
  buildStuckPrompt,
  buildTrainingPrompt,
} from '../data';
import { useApp } from '../context/AppContext';
import { chatCompletion, hasAiKey } from '../lib/aiClient';
import {
  deleteRecording,
  getRecordingBlob,
  listRecordings,
} from '../lib/audioDb';
import {
  isSpeechRecognitionSupported,
  speakText,
  stopSpeaking,
  startListening,
} from '../lib/speech';
import { AudioRecorderInline } from '../components/AudioRecorderInline';
import type { AccentType, RecordingMeta, StuckItem } from '../types';

type LabTab = 'call' | 'training' | 'stuck' | 'recordings';

interface ChatMsg {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  isReview?: boolean;
}

interface QuizQuestion {
  id: string;
  zh: string;
  spokenEn: string;
  emailEn: string;
  sourceItemId?: string;
}

const TAG_LABELS: Record<RecordingMeta['tag'], { label: string; style: string }> =
  {
    call: {
      label: '模拟电话',
      style:
        'bg-emerald-500/12 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300',
    },
    training: {
      label: '培训演练',
      style: 'bg-sky-500/12 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300',
    },
    phrase: {
      label: '话术跟读',
      style:
        'bg-amber-500/12 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300',
    },
  };

function formatSeconds(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function getAudioExtension(mimeType: string): string {
  const lower = mimeType.toLowerCase();
  if (lower.includes('mp4') || lower.includes('m4a')) return 'mp4';
  if (lower.includes('ogg')) return 'ogg';
  if (lower.includes('wav')) return 'wav';
  return 'webm';
}

function extractEnglishCandidates(report: string): { en: string; zh: string }[] {
  const lines = report.split(/\r?\n/);
  const results: { en: string; zh: string }[] = [];
  const seen = new Set<string>();

  for (const raw of lines) {
    const line = raw.replace(/^[\s\-*•\d.)]+/, '').trim();
    if (!line || line.length < 10) continue;

    // 匹配引号中的英文句或箭头后的地道英文句
    const quoted = line.match(/[“"']([A-Za-z][^“"'\n]{10,160})[”"']/);
    const arrow = line.match(/(?:→|->|=>|改为|地道表达[:：]?)\s*([A-Za-z][^\n]{8,160})/);
    const pureEn =
      /^[A-Za-z][A-Za-z0-9\s,.'?!\-/:;()]{12,}$/.test(line) ? line : null;

    let en = quoted?.[1] ?? arrow?.[1] ?? pureEn ?? '';
    // 剔除英文尾部的中文注释
    const zhTailMatch = en.match(/^(.*?)[\s（(]+([\u4e00-\u9fa5].*?)[）)]*$/);
    let zh = '';
    if (zhTailMatch) {
      en = zhTailMatch[1].trim();
      zh = zhTailMatch[2].trim();
    } else {
      const zhPart = line.match(/[\u4e00-\u9fa5][^A-Za-z\n]{2,}/);
      zh = zhPart ? zhPart[0].replace(/^[（(：:\s]+|[）)\s]+$/g, '') : '';
    }

    en = en.replace(/^\*\*|\*\*$/g, '').trim();
    const wordCount = en.split(/\s+/).filter(Boolean).length;
    if (en && wordCount >= 3 && !seen.has(en.toLowerCase())) {
      seen.add(en.toLowerCase());
      results.push({ en, zh: zh || '来自模拟通话复盘的地道表达' });
    }
    if (results.length >= 8) break;
  }

  return results;
}

function parseJsonFromAi<T>(raw: string): T | null {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const start = cleaned.indexOf('[');
    const end = cleaned.lastIndexOf(']');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1)) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}

export function AiLabPage() {
  const {
    state,
    selectedWeek,
    setSettingsOpen,
    addStuckItem,
    updateStuckItem,
    deleteStuckItem,
    incrementCallPractice,
  } = useApp();

  const aiReady = hasAiKey(state.ai);
  const sttSupported = useMemo(() => isSpeechRecognitionSupported(), []);

  const [activeTab, setActiveTab] = useState<LabTab>('call');
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // ================= Tab 1: 客户来电模拟状态 =================
  const [countryId, setCountryId] = useState<string>(
    DEALER_COUNTRIES[0]?.id ?? 'de'
  );
  const [problemId, setProblemId] = useState<string>(
    CALL_PROBLEMS[0]?.id ?? 'random'
  );
  const [callMode, setCallMode] = useState<'live' | 'prompt'>(
    aiReady ? 'live' : 'prompt'
  );
  const [autoSpeakCall, setAutoSpeakCall] = useState<boolean>(true);
  const [callActive, setCallActive] = useState<boolean>(false);
  const [callEnded, setCallEnded] = useState<boolean>(false);
  const [callSystemPrompt, setCallSystemPrompt] = useState<string>('');
  const [callMessages, setCallMessages] = useState<ChatMsg[]>([]);
  const [callInput, setCallInput] = useState<string>('');
  const [callLoading, setCallLoading] = useState<boolean>(false);
  const [callError, setCallError] = useState<string | null>(null);
  const [callListening, setCallListening] = useState<boolean>(false);
  const [callCheckInSaved, setCallCheckInSaved] = useState<boolean>(false);
  const [savedReviewPhrases, setSavedReviewPhrases] = useState<
    Record<string, boolean>
  >({});
  const [showCallRecorder, setShowCallRecorder] = useState<boolean>(false);

  const callListenerRef = useRef<{ stop: () => void } | null>(null);
  const callEndRef = useRef<HTMLDivElement | null>(null);

  // 当用户刚去设置页填完 API Key 时自动同步一次可用模式
  useEffect(() => {
    if (aiReady && !callActive && callMessages.length === 0) {
      setCallMode('live');
    } else if (!aiReady) {
      setCallMode('prompt');
    }
  }, [aiReady, callActive, callMessages.length]);

  useEffect(() => {
    callEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [callMessages, callLoading]);

  const selectedCountry = useMemo(
    () =>
      DEALER_COUNTRIES.find((c) => c.id === countryId) ?? DEALER_COUNTRIES[0],
    [countryId]
  );

  const selectedProblem = useMemo(
    () => CALL_PROBLEMS.find((p) => p.id === problemId) ?? CALL_PROBLEMS[0],
    [problemId]
  );

  const effectiveProblemEn = useMemo(() => {
    if (!selectedProblem) return undefined;
    if (
      selectedProblem.id === 'random' ||
      /random/i.test(selectedProblem.id) ||
      /random/i.test(selectedProblem.labelEn)
    ) {
      return undefined;
    }
    return selectedProblem.labelEn;
  }, [selectedProblem]);

  const liveCallPromptText = useMemo(
    () =>
      buildCallPrompt(
        selectedCountry?.labelEn ?? 'Germany',
        effectiveProblemEn
      ),
    [selectedCountry, effectiveProblemEn]
  );

  // ================= Tab 2: 10 分钟培训演练室状态 =================
  const [trainingTopicId, setTrainingTopicId] = useState<string>(
    TRAINING_TOPICS[0]?.id ?? ''
  );
  const [timerDuration, setTimerDuration] = useState<number>(600);
  const [timerLeft, setTimerLeft] = useState<number>(600);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [trainingQaMode, setTrainingQaMode] = useState<'live' | 'prompt'>(
    aiReady ? 'live' : 'prompt'
  );
  const [trainingMessages, setTrainingMessages] = useState<ChatMsg[]>([]);
  const [trainingSystemPrompt, setTrainingSystemPrompt] = useState<string>('');
  const [trainingInput, setTrainingInput] = useState<string>('');
  const [trainingLoading, setTrainingLoading] = useState<boolean>(false);
  const [trainingError, setTrainingError] = useState<string | null>(null);
  const [trainingListening, setTrainingListening] = useState<boolean>(false);
  const trainingListenerRef = useRef<{ stop: () => void } | null>(null);

  useEffect(() => {
    if (!aiReady) {
      setTrainingQaMode('prompt');
    }
  }, [aiReady]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const selectedTrainingTopic = useMemo(
    () =>
      TRAINING_TOPICS.find((t) => t.id === trainingTopicId) ??
      TRAINING_TOPICS[0],
    [trainingTopicId]
  );

  const liveTrainingPromptText = useMemo(
    () =>
      buildTrainingPrompt(
        selectedTrainingTopic?.labelEn ?? 'Auto-Steering System Overview'
      ),
    [selectedTrainingTopic]
  );

  // ================= Tab 3: 随身卡壳本状态 =================
  const [newStuckZh, setNewStuckZh] = useState('');
  const [newStuckSpoken, setNewStuckSpoken] = useState('');
  const [newStuckEmail, setNewStuckEmail] = useState('');
  const [newStuckWeek, setNewStuckWeek] = useState<number>(selectedWeek);
  const [showManualEnInputs, setShowManualEnInputs] = useState(false);
  const [stuckFilter, setStuckFilter] = useState<'all' | 'unmastered' | 'mastered'>('all');
  const [editingStuckId, setEditingStuckId] = useState<string | null>(null);
  const [editSpoken, setEditSpoken] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [aiOrganizing, setAiOrganizing] = useState(false);
  const [stuckAiMessage, setStuckAiMessage] = useState<string | null>(null);
  const [stuckAiError, setStuckAiError] = useState<string | null>(null);

  // 10 题互动小测验状态
  const [quizActive, setQuizActive] = useState(false);
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizAnswer, setQuizAnswer] = useState('');
  const [quizRevealed, setQuizRevealed] = useState(false);
  const [quizScore, setQuizScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);

  useEffect(() => {
    setNewStuckWeek(selectedWeek);
  }, [selectedWeek]);

  // ================= Tab 4: 本地录音库状态 =================
  const [recordings, setRecordings] = useState<RecordingMeta[]>([]);
  const [recordingsLoading, setRecordingsLoading] = useState<boolean>(false);
  const [recordingsError, setRecordingsError] = useState<string | null>(null);
  const [recWeekFilter, setRecWeekFilter] = useState<number | 'all'>('all');
  const [recTagFilter, setRecTagFilter] = useState<RecordingMeta['tag'] | 'all'>('all');
  const [showNewRecPanel, setShowNewRecPanel] = useState<boolean>(false);
  const [newRecTag, setNewRecTag] = useState<RecordingMeta['tag']>('call');
  const [playingRecId, setPlayingRecId] = useState<string | null>(null);
  const [playingAudioUrl, setPlayingAudioUrl] = useState<string | null>(null);
  const [loadingBlobId, setLoadingBlobId] = useState<string | null>(null);
  const [confirmDeleteRecId, setConfirmDeleteRecId] = useState<string | null>(null);

  const playingUrlRef = useRef<string | null>(null);

  const refreshRecordings = useCallback(async () => {
    setRecordingsLoading(true);
    setRecordingsError(null);
    try {
      const list = await listRecordings();
      setRecordings(list);
    } catch {
      setRecordingsError('读取本地 IndexedDB 录音库失败，请确认浏览器未禁用本地存储。');
    } finally {
      setRecordingsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshRecordings();
  }, [refreshRecordings]);

  // 清理卸载时的音频 URL、TTS、语音监听
  useEffect(() => {
    return () => {
      stopSpeaking();
      callListenerRef.current?.stop();
      trainingListenerRef.current?.stop();
      if (playingUrlRef.current) {
        URL.revokeObjectURL(playingUrlRef.current);
        playingUrlRef.current = null;
      }
    };
  }, []);

  // ================= 公共工具回调 =================
  const handleSpeak = (key: string, text: string, accentOverride?: AccentType) => {
    if (!text.trim()) return;
    if (speakingKey === key) {
      stopSpeaking();
      setSpeakingKey(null);
      return;
    }
    setSpeakingKey(key);
    speakText(text, {
      accent: accentOverride ?? state.speech.accent,
      rate: state.speech.rate,
      engine: state.speech.engine,
      onEnd: () => setSpeakingKey((cur) => (cur === key ? null : cur)),
      onError: () => setSpeakingKey((cur) => (cur === key ? null : cur)),
    });
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((cur) => (cur === key ? null : cur));
      }, 1800);
    } catch {
      // 忽略剪贴板权限错误
    }
  };

  // ================= Tab 1 逻辑：客户来电模拟 =================
  const handleStartLiveCall = async () => {
    if (!aiReady) {
      setSettingsOpen(true);
      return;
    }
    stopSpeaking();
    setSpeakingKey(null);
    setCallError(null);
    setCallEnded(false);
    setSavedReviewPhrases({});

    const sysPrompt = liveCallPromptText;
    setCallSystemPrompt(sysPrompt);
    setCallMessages([]);
    setCallActive(true);
    setCallLoading(true);

    try {
      const reply = await chatCompletion(
        state.ai,
        [
          { role: 'system', content: sysPrompt },
          {
            role: 'user',
            content:
              'Ring ring... Hello, FJDynamics technical support speaking. How can I help you today?',
          },
        ],
        { temperature: 0.75 }
      );
      const msg: ChatMsg = {
        id: `call-ai-${Date.now()}`,
        role: 'assistant',
        content: reply,
      };
      setCallMessages([msg]);
      if (autoSpeakCall) {
        handleSpeak(msg.id, reply, selectedCountry?.accent);
      }
    } catch (err) {
      setCallError(
        err instanceof Error ? err.message : '连接 AI 失败，请检查设置中的 API Key 与网络。'
      );
      setCallActive(false);
    } finally {
      setCallLoading(false);
    }
  };

  const handleSendCallReply = async (overrideText?: string) => {
    const content = (overrideText ?? callInput).trim();
    if (!content || callLoading || !callActive || callEnded) return;

    callListenerRef.current?.stop();
    setCallListening(false);
    setCallError(null);

    const userMsg: ChatMsg = {
      id: `call-u-${Date.now()}`,
      role: 'user',
      content,
    };
    const nextHistory = [...callMessages, userMsg];
    setCallMessages(nextHistory);
    if (!overrideText) setCallInput('');
    setCallLoading(true);

    const isEndCommand = content.toUpperCase() === 'END';

    try {
      const apiMsgs: { role: 'system' | 'user' | 'assistant'; content: string }[] =
        [
          { role: 'system', content: callSystemPrompt || liveCallPromptText },
          {
            role: 'user',
            content:
              'Ring ring... Hello, FJDynamics technical support speaking. How can I help you today?',
          },
          ...nextHistory.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        ];

      const reply = await chatCompletion(state.ai, apiMsgs, {
        temperature: isEndCommand ? 0.4 : 0.75,
      });
      const aiMsg: ChatMsg = {
        id: `call-ai-${Date.now()}`,
        role: 'assistant',
        content: reply,
        isReview: isEndCommand,
      };
      setCallMessages((prev) => [...prev, aiMsg]);

      if (isEndCommand) {
        setCallEnded(true);
        incrementCallPractice(selectedWeek);
      } else if (autoSpeakCall) {
        handleSpeak(aiMsg.id, reply, selectedCountry?.accent);
      }
    } catch (err) {
      setCallError(
        err instanceof Error ? err.message : '发送失败，请稍后重试。'
      );
    } finally {
      setCallLoading(false);
    }
  };

  const handleToggleCallMic = () => {
    if (!sttSupported) return;
    if (callListening) {
      callListenerRef.current?.stop();
      setCallListening(false);
      return;
    }
    stopSpeaking();
    setSpeakingKey(null);
    setCallError(null);
    setCallListening(true);
    const baseText = callInput.trim();
    callListenerRef.current = startListening({
      lang: 'en-US',
      onResult: (text) => {
        setCallInput(baseText ? `${baseText} ${text}` : text);
      },
      onError: (err) => {
        setCallError(`语音识别提示：${err}`);
        setCallListening(false);
      },
      onEnd: () => {
        setCallListening(false);
      },
    });
  };

  const handleResetCall = () => {
    stopSpeaking();
    callListenerRef.current?.stop();
    setCallListening(false);
    setSpeakingKey(null);
    setCallActive(false);
    setCallEnded(false);
    setCallMessages([]);
    setCallInput('');
    setCallError(null);
    setSavedReviewPhrases({});
  };

  const handleManualCallCheckIn = () => {
    incrementCallPractice(selectedWeek);
    setCallCheckInSaved(true);
    window.setTimeout(() => setCallCheckInSaved(false), 2000);
  };

  // ================= Tab 2 逻辑：10 分钟培训演练室 =================
  const handleSelectTimerPreset = (seconds: number) => {
    setTimerRunning(false);
    setTimerDuration(seconds);
    setTimerLeft(seconds);
  };

  const handleStartTrainingQa = async () => {
    if (!aiReady) {
      setSettingsOpen(true);
      return;
    }
    setTrainingError(null);
    const sysPrompt = liveTrainingPromptText;
    setTrainingSystemPrompt(sysPrompt);
    setTrainingMessages([]);
    setTrainingLoading(true);

    try {
      const reply = await chatCompletion(
        state.ai,
        [
          { role: 'system', content: sysPrompt },
          {
            role: 'user',
            content: `I just finished my 10-minute English training presentation on "${selectedTrainingTopic?.labelEn}". Please act as an overseas dealer technician and ask your first sharp practical question in English.`,
          },
        ],
        { temperature: 0.7 }
      );
      const aiMsg: ChatMsg = {
        id: `train-ai-${Date.now()}`,
        role: 'assistant',
        content: reply,
      };
      setTrainingMessages([aiMsg]);
      handleSpeak(aiMsg.id, reply);
    } catch (err) {
      setTrainingError(
        err instanceof Error ? err.message : '启动培训问答失败，请检查 AI 配置。'
      );
    } finally {
      setTrainingLoading(false);
    }
  };

  const handleSendTrainingReply = async (override?: string) => {
    const text = (override ?? trainingInput).trim();
    if (!text || trainingLoading) return;
    trainingListenerRef.current?.stop();
    setTrainingListening(false);
    setTrainingError(null);

    const userMsg: ChatMsg = {
      id: `train-u-${Date.now()}`,
      role: 'user',
      content: text,
    };
    const nextMsgs = [...trainingMessages, userMsg];
    setTrainingMessages(nextMsgs);
    if (!override) setTrainingInput('');
    setTrainingLoading(true);

    try {
      const reply = await chatCompletion(
        state.ai,
        [
          {
            role: 'system',
            content: trainingSystemPrompt || liveTrainingPromptText,
          },
          ...nextMsgs.map((m) => ({ role: m.role, content: m.content })),
        ],
        { temperature: 0.65 }
      );
      const aiMsg: ChatMsg = {
        id: `train-ai-${Date.now()}`,
        role: 'assistant',
        content: reply,
      };
      setTrainingMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      setTrainingError(
        err instanceof Error ? err.message : '请求 AI 失败，请重试。'
      );
    } finally {
      setTrainingLoading(false);
    }
  };

  const handleToggleTrainingMic = () => {
    if (!sttSupported) return;
    if (trainingListening) {
      trainingListenerRef.current?.stop();
      setTrainingListening(false);
      return;
    }
    setTrainingError(null);
    setTrainingListening(true);
    const base = trainingInput.trim();
    trainingListenerRef.current = startListening({
      lang: 'en-US',
      onResult: (text) => setTrainingInput(base ? `${base} ${text}` : text),
      onError: (err) => {
        setTrainingError(`语音识别提示：${err}`);
        setTrainingListening(false);
      },
      onEnd: () => setTrainingListening(false),
    });
  };

  // ================= Tab 3 逻辑：随身卡壳本 & 10 题测验 =================
  const unmasteredItems = useMemo(
    () => state.stuckItems.filter((item) => !item.mastered),
    [state.stuckItems]
  );

  const missingTranslationItems = useMemo(
    () =>
      state.stuckItems.filter(
        (item) => !item.spokenEn.trim() || !item.emailEn.trim()
      ),
    [state.stuckItems]
  );

  const filteredStuckItems = useMemo(() => {
    if (stuckFilter === 'unmastered') {
      return state.stuckItems.filter((i) => !i.mastered);
    }
    if (stuckFilter === 'mastered') {
      return state.stuckItems.filter((i) => i.mastered);
    }
    return state.stuckItems;
  }, [state.stuckItems, stuckFilter]);

  const stuckPromptText = useMemo(() => {
    const targets = (
      unmasteredItems.length > 0 ? unmasteredItems : state.stuckItems
    ).map((i) => i.zh);
    return buildStuckPrompt(
      targets.length > 0
        ? targets
        : ['请检查天线接头是否拧紧', '当前是浮动解，请把拖拉机开到空旷处等待固定解']
    );
  }, [unmasteredItems, state.stuckItems]);

  const handleAddStuck = (e: React.FormEvent) => {
    e.preventDefault();
    const zh = newStuckZh.trim();
    if (!zh) return;
    addStuckItem({
      zh,
      spokenEn: newStuckSpoken.trim(),
      emailEn: newStuckEmail.trim(),
      week: newStuckWeek,
    });
    setNewStuckZh('');
    setNewStuckSpoken('');
    setNewStuckEmail('');
  };

  const handleStartEditStuck = (item: StuckItem) => {
    setEditingStuckId(item.id);
    setEditSpoken(item.spokenEn);
    setEditEmail(item.emailEn);
  };

  const handleSaveEditStuck = (id: string) => {
    updateStuckItem(id, {
      spokenEn: editSpoken.trim(),
      emailEn: editEmail.trim(),
    });
    setEditingStuckId(null);
  };

  const handleAiFillStuck = async () => {
    if (!aiReady) {
      setSettingsOpen(true);
      return;
    }
    const targets = missingTranslationItems;
    if (targets.length === 0) {
      setStuckAiMessage('当前所有卡壳词条均已有口语版和邮件版英文，可直接开始 10 题互动小测验！');
      return;
    }

    setAiOrganizing(true);
    setStuckAiError(null);
    setStuckAiMessage(null);

    try {
      const batch = targets.slice(0, 15);
      const payload = batch.map((item) => ({ id: item.id, zh: item.zh }));
      const raw = await chatCompletion(
        state.ai,
        [
          {
            role: 'system',
            content:
              'You are an experienced overseas agricultural machinery FAE English coach (RTK auto-steering systems). For each Chinese item, output a natural spoken English sentence (for phone/field support) and a polite concise email English sentence. Return ONLY a valid JSON array matching [{"id":"...","spokenEn":"...","emailEn":"..."}] with no markdown wrapper or extra commentary.',
          },
          {
            role: 'user',
            content: `Please translate and polish these stuck FAE sentences:\n${JSON.stringify(
              payload
            )}`,
          },
        ],
        { temperature: 0.35 }
      );

      const parsed =
        parseJsonFromAi<{ id: string; spokenEn: string; emailEn: string }[]>(
          raw
        );
      if (!parsed || !Array.isArray(parsed)) {
        throw new Error('AI 返回格式未能解析为 JSON，请重试或稍作精简。');
      }

      let updatedCount = 0;
      for (const entry of parsed) {
        if (!entry?.id) continue;
        const original = batch.find((b) => b.id === entry.id);
        if (!original) continue;
        updateStuckItem(entry.id, {
          spokenEn: entry.spokenEn?.trim() || original.spokenEn,
          emailEn: entry.emailEn?.trim() || original.emailEn,
        });
        updatedCount += 1;
      }

      setStuckAiMessage(`AI 已成功补全 ${updatedCount} 条卡壳句的口语版与邮件版英文！`);
    } catch (err) {
      setStuckAiError(
        err instanceof Error ? err.message : 'AI 批量整理失败，请检查接口配置。'
      );
    } finally {
      setAiOrganizing(false);
    }
  };

  const handleStartQuiz = async () => {
    setStuckAiError(null);
    setStuckAiMessage(null);

    const readyItems = (
      unmasteredItems.length > 0 ? unmasteredItems : state.stuckItems
    ).filter((item) => item.spokenEn.trim() || item.emailEn.trim());

    // 若已配 Key 且现有已翻译词条不足 10 条（或存在未翻译项），请 AI 直接围绕卡壳本生成完整 10 题中译英测验
    if (aiReady && (readyItems.length < 10 || missingTranslationItems.length > 0)) {
      setQuizLoading(true);
      try {
        const seeds = (
          unmasteredItems.length > 0 ? unmasteredItems : state.stuckItems
        )
          .slice(0, 12)
          .map((i) => i.zh);
        const raw = await chatCompletion(
          state.ai,
          [
            {
              role: 'system',
              content:
                'You are an overseas agricultural machinery FAE English trainer. Generate exactly 10 practical Chinese-to-English quiz questions for RTK auto-steering field support (prioritizing the user stuck sentences first, then adding high-frequency FAE troubleshooting/dealer support sentences to reach 10). Return ONLY a valid JSON array: [{"zh":"中文题干","spokenEn":"地道口语参考","emailEn":"规范邮件参考"}] with no extra text.',
            },
            {
              role: 'user',
              content:
                seeds.length > 0
                  ? `User's stuck sentences:\n${seeds.map((s, idx) => `${idx + 1}. ${s}`).join('\n')}`
                  : 'Generate 10 high-frequency RTK auto-steering FAE phone & field support sentences.',
            },
          ],
          { temperature: 0.5 }
        );

        const parsed =
          parseJsonFromAi<{ zh: string; spokenEn: string; emailEn: string }[]>(
            raw
          );
        if (!parsed || !Array.isArray(parsed) || parsed.length === 0) {
          throw new Error('生成测验题目格式异常，请重试。');
        }

        const qs: QuizQuestion[] = parsed.slice(0, 10).map((q, idx) => {
          const match = state.stuckItems.find(
            (s) => s.zh.trim() === q.zh?.trim()
          );
          return {
            id: `quiz-${Date.now()}-${idx}`,
            zh: q.zh,
            spokenEn: q.spokenEn,
            emailEn: q.emailEn || q.spokenEn,
            sourceItemId: match?.id,
          };
        });
        setQuizQuestions(qs);
        setQuizIndex(0);
        setQuizAnswer('');
        setQuizRevealed(false);
        setQuizScore(0);
        setQuizDone(false);
        setQuizActive(true);
      } catch (err) {
        // 回退使用本地已翻译词条测验
        if (readyItems.length > 0) {
          const qs: QuizQuestion[] = readyItems.slice(0, 10).map((item) => ({
            id: item.id,
            zh: item.zh,
            spokenEn: item.spokenEn || item.emailEn,
            emailEn: item.emailEn || item.spokenEn,
            sourceItemId: item.id,
          }));
          setQuizQuestions(qs);
          setQuizIndex(0);
          setQuizAnswer('');
          setQuizRevealed(false);
          setQuizScore(0);
          setQuizDone(false);
          setQuizActive(true);
        } else {
          setStuckAiError(
            err instanceof Error ? err.message : '生成 10 题小测验失败。'
          );
        }
      } finally {
        setQuizLoading(false);
      }
      return;
    }

    if (readyItems.length === 0) {
      setStuckAiError(
        '请先至少录入并填写 1 条含英文翻译的卡壳句，或去设置页配置 API Key 让 AI 自动出 10 题！'
      );
      return;
    }

    const qs: QuizQuestion[] = readyItems.slice(0, 10).map((item) => ({
      id: item.id,
      zh: item.zh,
      spokenEn: item.spokenEn || item.emailEn,
      emailEn: item.emailEn || item.spokenEn,
      sourceItemId: item.id,
    }));
    setQuizQuestions(qs);
    setQuizIndex(0);
    setQuizAnswer('');
    setQuizRevealed(false);
    setQuizScore(0);
    setQuizDone(false);
    setQuizActive(true);
  };

  const handleNextQuizQuestion = (correct: boolean) => {
    const currentQ = quizQuestions[quizIndex];
    if (correct) {
      setQuizScore((s) => s + 1);
      if (currentQ?.sourceItemId) {
        updateStuckItem(currentQ.sourceItemId, { mastered: true });
      }
    }
    if (quizIndex + 1 >= quizQuestions.length) {
      setQuizDone(true);
    } else {
      setQuizIndex((i) => i + 1);
      setQuizAnswer('');
      setQuizRevealed(false);
    }
  };

  // ================= Tab 4 逻辑：本地录音库 =================
  const filteredRecordings = useMemo(() => {
    return recordings.filter((rec) => {
      if (recWeekFilter !== 'all' && rec.week !== recWeekFilter) return false;
      if (recTagFilter !== 'all' && rec.tag !== recTagFilter) return false;
      return true;
    });
  }, [recordings, recWeekFilter, recTagFilter]);

  const handlePlayRecording = async (rec: RecordingMeta) => {
    if (playingRecId === rec.id) {
      if (playingUrlRef.current) {
        URL.revokeObjectURL(playingUrlRef.current);
        playingUrlRef.current = null;
      }
      setPlayingRecId(null);
      setPlayingAudioUrl(null);
      return;
    }

    setLoadingBlobId(rec.id);
    setRecordingsError(null);
    try {
      const blob = await getRecordingBlob(rec.id);
      if (!blob) {
        setRecordingsError('未在本地找到该录音的音频数据，可能已被清理。');
        return;
      }
      if (playingUrlRef.current) {
        URL.revokeObjectURL(playingUrlRef.current);
      }
      const url = URL.createObjectURL(blob);
      playingUrlRef.current = url;
      setPlayingRecId(rec.id);
      setPlayingAudioUrl(url);
    } catch {
      setRecordingsError('加载录音文件失败，请重试。');
    } finally {
      setLoadingBlobId(null);
    }
  };

  const handleDownloadRecording = async (rec: RecordingMeta) => {
    setRecordingsError(null);
    try {
      const blob = await getRecordingBlob(rec.id);
      if (!blob) {
        setRecordingsError('无法下载：未找到音频 Blob 数据。');
        return;
      }
      const url = URL.createObjectURL(blob);
      const ext = getAudioExtension(rec.mimeType || blob.type || 'audio/webm');
      const safeTitle = rec.title.replace(/[\\/:*?"<>|]/g, '_').trim() || rec.id;
      const a = document.createElement('a');
      a.href = url;
      a.download = `W${rec.week}_${safeTitle}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setRecordingsError('下载录音失败，请重试。');
    }
  };

  const handleDeleteRecording = async (id: string) => {
    try {
      if (playingRecId === id) {
        if (playingUrlRef.current) {
          URL.revokeObjectURL(playingUrlRef.current);
          playingUrlRef.current = null;
        }
        setPlayingRecId(null);
        setPlayingAudioUrl(null);
      }
      await deleteRecording(id);
      setConfirmDeleteRecId(null);
      setRecordings((prev) => prev.filter((r) => r.id !== id));
    } catch {
      setRecordingsError('删除录音失败，请重试。');
    }
  };

  const timerProgress =
    timerDuration > 0
      ? Math.round(((timerDuration - timerLeft) / timerDuration) * 100)
      : 0;

  return (
    <div className="space-y-5">
      {/* 顶部标题 + 4 大子 Tab */}
      <div className="flex flex-col gap-3.5">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-900 sm:text-2xl dark:text-zinc-50">
            AI 实战陪练 & 卡壳本 & 录音库
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            模拟海外经销商报障来电、10 分钟英文培训演练，沉淀个人高频卡壳句与复盘录音
          </p>
        </div>

        <div className="grid w-full grid-cols-2 gap-1 rounded-xl border border-zinc-200 bg-zinc-100/80 p-1 sm:inline-flex sm:w-fit sm:flex-nowrap sm:items-center dark:border-zinc-800 dark:bg-zinc-900">
          {(
            [
              { id: 'call', label: '客户来电模拟', icon: PhoneCall, badge: state.callPracticeCount },
              { id: 'training', label: '10 分钟培训演练', icon: GraduationCap },
              { id: 'stuck', label: '随身卡壳本', icon: BookMarked, badge: unmasteredItems.length },
              { id: 'recordings', label: '本地录音库', icon: HardDrive, badge: recordings.length },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition ${
                  active
                    ? 'bg-white text-emerald-700 shadow-xs dark:bg-zinc-800 dark:text-emerald-400'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
                {'badge' in tab && typeof tab.badge === 'number' && tab.badge > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                      active
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-zinc-200/80 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ================================================================= */}
      {/* TAB 1: 客户来电模拟（双模式无缝切换） */}
      {/* ================================================================= */}
      {activeTab === 'call' && (
        <div className="space-y-4">
          {/* 参数配置条 + 模式状态 */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs sm:p-5 dark:border-zinc-800 dark:bg-zinc-900/70">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end">
              {/* 经销商国家 */}
              <div className="md:col-span-4">
                <label className="mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                  海外经销商国家（自动匹配口音）
                </label>
                <select
                  value={countryId}
                  onChange={(e) => setCountryId(e.target.value)}
                  disabled={callActive && !callEnded}
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm font-medium text-zinc-900 outline-none focus:border-emerald-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                >
                  {DEALER_COUNTRIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.labelZh}（{c.labelEn} · {c.accent}）
                    </option>
                  ))}
                </select>
              </div>

              {/* 故障类型 */}
              <div className="md:col-span-4">
                <label className="mb-1.5 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                  模拟故障类型
                </label>
                <select
                  value={problemId}
                  onChange={(e) => setProblemId(e.target.value)}
                  disabled={callActive && !callEnded}
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm font-medium text-zinc-900 outline-none focus:border-emerald-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                >
                  {CALL_PROBLEMS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.labelEn ? `${p.labelZh}（${p.labelEn}）` : p.labelZh}
                    </option>
                  ))}
                </select>
              </div>

              {/* 双模式状态与切换 */}
              <div className="flex flex-col gap-2 md:col-span-4">
                <div className="flex items-center justify-between gap-2">
                  {aiReady ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" />
                      内置 AI 实时模式（已配 Key）
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSettingsOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 transition hover:bg-amber-500/20 dark:bg-amber-400/15 dark:text-amber-300"
                    >
                      <Settings className="h-3 w-3" />
                      免 Key Prompt 助手模式（点此去设置填 Key）
                    </button>
                  )}
                </div>

                <div className="inline-flex rounded-xl bg-zinc-100 p-1 dark:bg-zinc-800">
                  <button
                    type="button"
                    onClick={() => {
                      if (!aiReady) {
                        setSettingsOpen(true);
                      } else {
                        setCallMode('live');
                      }
                    }}
                    className={`flex-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                      callMode === 'live' && aiReady
                        ? 'bg-emerald-600 text-white shadow-xs dark:bg-emerald-500 dark:text-zinc-950'
                        : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                    }`}
                  >
                    内置 AI 实时通话
                  </button>
                  <button
                    type="button"
                    onClick={() => setCallMode('prompt')}
                    className={`flex-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                      callMode === 'prompt' || !aiReady
                        ? 'bg-white text-emerald-700 shadow-xs dark:bg-zinc-700 dark:text-emerald-300'
                        : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                    }`}
                  >
                    免 Key Prompt 模式
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 视图 A：内置 AI 实时通话模式 */}
          {aiReady && callMode === 'live' ? (
            <div className="space-y-4">
              {/* 控制条 */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900/70">
                <div className="flex flex-wrap items-center gap-3">
                  {!callActive ? (
                    <button
                      type="button"
                      onClick={handleStartLiveCall}
                      disabled={callLoading}
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-500 disabled:opacity-60 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
                    >
                      {callLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <PhoneCall className="h-4 w-4" />
                      )}
                      接通模拟来电
                    </button>
                  ) : (
                    <>
                      {!callEnded && (
                        <button
                          type="button"
                          onClick={() => handleSendCallReply('END')}
                          disabled={callLoading}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-rose-500 disabled:opacity-60"
                        >
                          <PhoneOff className="h-3.5 w-3.5" />
                          结束通话并复盘
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleResetCall}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        新开一通来电
                      </button>
                    </>
                  )}

                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
                    <input
                      type="checkbox"
                      checked={autoSpeakCall}
                      onChange={(e) => setAutoSpeakCall(e.target.checked)}
                      className="h-3.5 w-3.5 rounded accent-emerald-600"
                    />
                    AI 回复自动朗读（{selectedCountry?.accent}）
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCallRecorder((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-medium text-zinc-600 hover:border-emerald-400 hover:text-emerald-700 dark:border-zinc-700 dark:text-zinc-300"
                  >
                    <Mic className="h-3.5 w-3.5" />
                    {showCallRecorder ? '收起同步录音' : '同步录音存档'}
                  </button>
                  <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                    累计实战 {state.callPracticeCount} 次
                  </span>
                </div>
              </div>

              {showCallRecorder && (
                <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/70">
                  <AudioRecorderInline
                    label="录制本次模拟来电发言（存至本地录音库）"
                    defaultTitle={`模拟来电-${selectedCountry?.labelZh ?? '海外'}-${selectedProblem?.labelZh ?? '综合'}`}
                    week={selectedWeek}
                    tag="call"
                    saveToLibrary
                    onSaved={() => void refreshRecordings()}
                    compact
                  />
                </div>
              )}

              {callError && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-700 dark:border-rose-400/30 dark:text-rose-300">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{callError}</span>
                </div>
              )}

              {/* 对话记录区域 */}
              <div className="flex min-h-[360px] flex-col rounded-2xl border border-zinc-200 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900/70">
                <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
                  {callMessages.length === 0 && !callLoading ? (
                    <div className="flex flex-col items-center justify-center py-14 text-center">
                      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/12 text-emerald-600 dark:bg-emerald-400/15 dark:text-emerald-400">
                        <PhoneCall className="h-6 w-6" />
                      </div>
                      <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                        准备就绪 · 点击「接通模拟来电」开始实战
                      </h3>
                      <p className="mt-1.5 max-w-md text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                        AI 将扮演 <strong>{selectedCountry?.labelZh}</strong>（{selectedCountry?.labelEn}），
                        带着「{selectedProblem?.labelZh}」问题向你求助。你可以打字或点击麦克风直接开口说英文，
                        随时点击「结束通话并复盘」获取中文评估与地道表达！
                      </p>
                    </div>
                  ) : (
                    callMessages.map((msg) => {
                      if (msg.isReview) {
                        const candidates = extractEnglishCandidates(msg.content);
                        return (
                          <div
                            key={msg.id}
                            className="space-y-3 rounded-2xl border border-emerald-500/35 bg-gradient-to-br from-emerald-500/10 via-emerald-500/5 to-transparent p-4 sm:p-5 dark:border-emerald-400/30"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="inline-flex items-center gap-2 text-sm font-bold text-emerald-700 dark:text-emerald-300">
                                <Sparkles className="h-4 w-4" />
                                通话复盘报告（已自动计入第 {selectedWeek} 周模拟次数）
                              </div>
                              <button
                                type="button"
                                onClick={() => handleCopy(msg.id, msg.content)}
                                className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-white/80 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-white dark:bg-zinc-900 dark:text-emerald-300"
                              >
                                {copiedKey === msg.id ? (
                                  <>
                                    <Check className="h-3.5 w-3.5" />
                                    已复制复盘
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3.5 w-3.5" />
                                    复制复盘
                                  </>
                                )}
                              </button>
                            </div>

                            <div className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-800 dark:text-zinc-200">
                              {msg.content}
                            </div>

                            {candidates.length > 0 && (
                              <div className="space-y-2 border-t border-emerald-500/20 pt-3">
                                <div className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                                  一键把复盘好句子收入卡壳本：
                                </div>
                                <div className="flex flex-wrap gap-2">
                                  {candidates.map((cand, idx) => {
                                    const pKey = `${msg.id}-cand-${idx}`;
                                    const saved = savedReviewPhrases[pKey];
                                    return (
                                      <button
                                        key={pKey}
                                        type="button"
                                        disabled={saved}
                                        onClick={() => {
                                          addStuckItem({
                                            zh: cand.zh,
                                            spokenEn: cand.en,
                                            emailEn: cand.en,
                                            week: selectedWeek,
                                          });
                                          setSavedReviewPhrases((prev) => ({
                                            ...prev,
                                            [pKey]: true,
                                          }));
                                        }}
                                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-left text-xs transition ${
                                          saved
                                            ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                            : 'border-zinc-200 bg-white text-zinc-800 hover:border-emerald-400 hover:text-emerald-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200'
                                        }`}
                                      >
                                        {saved ? (
                                          <BookmarkCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                                        ) : (
                                          <BookmarkPlus className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                                        )}
                                        <span className="max-w-xs truncate font-medium">
                                          {cand.en}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      }

                      const isUser = msg.role === 'user';
                      return (
                        <div
                          key={msg.id}
                          className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[85%] space-y-2 rounded-2xl px-4 py-3 text-sm leading-relaxed sm:max-w-[78%] ${
                              isUser
                                ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-zinc-950'
                                : 'border border-zinc-200 bg-zinc-50 text-zinc-900 dark:border-zinc-800 dark:bg-zinc-950/70 dark:text-zinc-100'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-3 text-[11px] opacity-80">
                              <span className="font-semibold">
                                {isUser
                                  ? '你（FAE 工程师）'
                                  : (selectedCountry?.labelZh ?? '海外经销商')}
                              </span>
                              {!isUser && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleSpeak(
                                      msg.id,
                                      msg.content,
                                      selectedCountry?.accent
                                    )
                                  }
                                  className="inline-flex items-center gap-1 rounded-md bg-white/80 px-2 py-0.5 font-semibold text-emerald-700 hover:bg-white dark:bg-zinc-800 dark:text-emerald-300"
                                >
                                  {speakingKey === msg.id ? (
                                    <>
                                      <Square className="h-2.5 w-2.5 fill-current" />
                                      停止
                                    </>
                                  ) : (
                                    <>
                                      <Volume2 className="h-3 w-3" />
                                      朗读
                                    </>
                                  )}
                                </button>
                              )}
                            </div>
                            <div className="whitespace-pre-wrap">{msg.content}</div>
                          </div>
                        </div>
                      );
                    })
                  )}

                  {callLoading && (
                    <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                      <Loader2 className="h-4 w-4 animate-spin text-emerald-500" />
                      <span>对方正在回应中…</span>
                    </div>
                  )}
                  <div ref={callEndRef} />
                </div>

                {/* 输入与麦克风栏 */}
                <div className="border-t border-zinc-200 p-3 dark:border-zinc-800">
                  <div className="flex items-end gap-2">
                    <button
                      type="button"
                      onClick={handleToggleCallMic}
                      disabled={!sttSupported || !callActive || callEnded || callLoading}
                      title={
                        sttSupported
                          ? callListening
                            ? '点击停止语音输入'
                            : '点击用英语语音发言'
                          : '当前浏览器不支持 Web 语音识别，请使用 Chrome/Edge 或直接打字'
                      }
                      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition ${
                        callListening
                          ? 'animate-pulse border-rose-500 bg-rose-600 text-white'
                          : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-emerald-400 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-45 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200'
                      }`}
                    >
                      {callListening ? (
                        <MicOff className="h-4 w-4" />
                      ) : (
                        <Mic className="h-4 w-4" />
                      )}
                    </button>

                    <textarea
                      rows={2}
                      value={callInput}
                      onChange={(e) => setCallInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          void handleSendCallReply();
                        }
                      }}
                      disabled={!callActive || callEnded || callLoading}
                      placeholder={
                        !callActive
                          ? '先点击上方「接通模拟来电」开始对话…'
                          : callEnded
                            ? '本轮通话已复盘结束，可点击「新开一通来电」继续练习'
                            : '用英文回复客户（Enter 发送，Shift+Enter 换行，或点左侧麦克风开口说）'
                      }
                      className="flex-1 resize-none rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 outline-none focus:border-emerald-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                    />

                    <button
                      type="button"
                      onClick={() => void handleSendCallReply()}
                      disabled={
                        !callActive || callEnded || callLoading || !callInput.trim()
                      }
                      className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-emerald-500 dark:text-zinc-950"
                    >
                      <Send className="h-3.5 w-3.5" />
                      发送
                    </button>
                  </div>
                  {!sttSupported && (
                    <p className="mt-1.5 text-[11px] text-zinc-400">
                      提示：当前浏览器不支持 Web Speech 语音输入，可直接使用键盘打字练习（推荐 Chrome / Edge 桌面或安卓端体验语音通话）。
                    </p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            /* 视图 B：免 Key Prompt 助手模式 */
            <div className="space-y-4">
              <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900/70">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                      已按当前配置生成的专属模拟来电 Prompt
                    </h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      复制后粘贴到豆包、ChatGPT、DeepSeek 或 Gemini，开启语音对话模式即可免 Key 实战
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy('call-prompt', liveCallPromptText)
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 dark:bg-emerald-500 dark:text-zinc-950"
                    >
                      {copiedKey === 'call-prompt' ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          已复制 Prompt
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          一键复制 Prompt
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleManualCallCheckIn}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-500/20 dark:text-emerald-300"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {callCheckInSaved
                        ? `已打卡！累计 ${state.callPracticeCount} 次`
                        : `记一次已完成模拟通话（第 ${selectedWeek} 周）`}
                    </button>
                  </div>
                </div>

                <pre className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-xl border border-zinc-200 bg-zinc-50 p-4 font-mono text-xs leading-relaxed text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
                  {liveCallPromptText}
                </pre>

                {/* 外部 AI 快捷打开按钮 */}
                <div className="mt-4 space-y-2">
                  <div className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                    快捷前往外部 AI 开始语音模拟：
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                    {EXTERNAL_AI_LINKS.map((link) => (
                      <a
                        key={link.name}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 py-2.5 transition hover:border-emerald-400 hover:bg-emerald-50/40 dark:border-zinc-800 dark:bg-zinc-950/50 dark:hover:border-emerald-500/70"
                      >
                        <div>
                          <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                            {link.name}
                          </div>
                          <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                            {link.noteZh}
                          </div>
                        </div>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                      </a>
                    ))}
                  </div>
                </div>
              </div>

              {/* 附带同步本地录音 */}
              <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/70">
                <AudioRecorderInline
                  label="边练边录：保存本次模拟来电录音到本地录音库"
                  defaultTitle={`模拟来电-${selectedCountry?.labelZh ?? '海外'}-${selectedProblem?.labelZh ?? '综合'}`}
                  week={selectedWeek}
                  tag="call"
                  saveToLibrary
                  onSaved={() => void refreshRecordings()}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: 10 分钟培训演练室 */}
      {/* ================================================================= */}
      {activeTab === 'training' && (
        <div className="space-y-5">
          {/* 主题选择 + 10 分钟倒计时 + 录音一体区 */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* 左侧：培训主题选择 */}
            <div className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs lg:col-span-5 dark:border-zinc-800 dark:bg-zinc-900/70">
              <div className="flex items-center gap-2 text-sm font-bold text-zinc-900 dark:text-zinc-100">
                <GraduationCap className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                选择本次英文培训主题
              </div>
              <div className="space-y-2">
                {TRAINING_TOPICS.map((topic, idx) => {
                  const active = selectedTrainingTopic?.id === topic.id;
                  return (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => setTrainingTopicId(topic.id)}
                      className={`flex w-full items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition ${
                        active
                          ? 'border-emerald-500 bg-emerald-500/8 dark:border-emerald-400 dark:bg-emerald-500/12'
                          : 'border-zinc-200 bg-zinc-50/60 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-950/40 dark:hover:border-zinc-700'
                      }`}
                    >
                      <div>
                        <div className="font-mono text-[10px] font-semibold text-zinc-400">
                          TOPIC 0{idx + 1}
                        </div>
                        <div className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                          {topic.labelZh}
                        </div>
                        <div className="mt-0.5 text-xs text-emerald-700 dark:text-emerald-400">
                          {topic.labelEn}
                        </div>
                      </div>
                      {active && (
                        <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 右侧：10:00 倒计时器 + 录音保存到本地库 */}
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs lg:col-span-7 dark:border-zinc-800 dark:bg-zinc-900/70">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                      模拟给海外经销商英文讲解倒计时
                    </div>
                    <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                      {selectedTrainingTopic?.labelZh}
                    </h3>
                  </div>
                  <div className="inline-flex rounded-lg bg-zinc-100 p-0.5 text-xs dark:bg-zinc-800">
                    {[
                      { label: '10 分钟', sec: 600 },
                      { label: '5 分钟', sec: 300 },
                      { label: '3 分钟', sec: 180 },
                    ].map((preset) => (
                      <button
                        key={preset.sec}
                        type="button"
                        onClick={() => handleSelectTimerPreset(preset.sec)}
                        className={`rounded-md px-2.5 py-1 font-medium transition ${
                          timerDuration === preset.sec
                            ? 'bg-white text-emerald-700 shadow-2xs dark:bg-zinc-700 dark:text-emerald-300'
                            : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 大字计时显示 */}
                <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50 p-5 text-center dark:border-zinc-800 dark:bg-zinc-950/70">
                  <div
                    className={`font-mono text-5xl font-bold tracking-wider sm:text-6xl ${
                      timerLeft === 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : timerLeft <= 60
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-zinc-900 dark:text-zinc-50'
                    }`}
                  >
                    {formatSeconds(timerLeft)}
                  </div>
                  <div className="mx-auto mt-3 h-2 max-w-sm overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                      style={{ width: `${timerProgress}%` }}
                    />
                  </div>
                  {timerLeft === 0 && (
                    <p className="mt-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      演练倒计时结束！记得保存录音并进入下方经销商连问 3 题挑战。
                    </p>
                  )}

                  <div className="mt-4 flex items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (timerLeft === 0) setTimerLeft(timerDuration);
                        setTimerRunning((r) => !r);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 dark:bg-emerald-500 dark:text-zinc-950"
                    >
                      {timerRunning ? (
                        <>
                          <Pause className="h-4 w-4" />
                          暂停计时
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4" />
                          {timerLeft === timerDuration
                            ? `开始 ${Math.round(timerDuration / 60)} 分钟计时`
                            : '继续计时'}
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTimerRunning(false);
                        setTimerLeft(timerDuration);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      重置
                    </button>
                  </div>
                </div>
              </div>

              {/* 录音并保存至本地录音库 */}
              <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3.5 dark:border-zinc-800 dark:bg-zinc-950/40">
                <AudioRecorderInline
                  label="一键录制本次培训讲解并存入本地录音库"
                  defaultTitle={`培训演练-${selectedTrainingTopic?.labelZh ?? '综合'}`}
                  week={selectedWeek}
                  tag="training"
                  saveToLibrary
                  onSaved={() => void refreshRecordings()}
                />
              </div>
            </div>
          </div>

          {/* 演练后：AI 经销商连问 3 题问答点评 */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900/70">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  <Sparkles className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  演练后挑战：AI 经销商连问 3 题与专业点评
                </h3>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  讲完 10 分钟后，模拟现场经销商连续抛出 3 个尖锐实操问题检验应变能力
                </p>
              </div>

              <div className="inline-flex rounded-xl bg-zinc-100 p-1 dark:bg-zinc-800">
                <button
                  type="button"
                  onClick={() => {
                    if (!aiReady) {
                      setSettingsOpen(true);
                    } else {
                      setTrainingQaMode('live');
                    }
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    trainingQaMode === 'live' && aiReady
                      ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-zinc-950'
                      : 'text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  内置 AI 追问
                </button>
                <button
                  type="button"
                  onClick={() => setTrainingQaMode('prompt')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    trainingQaMode === 'prompt' || !aiReady
                      ? 'bg-white text-emerald-700 shadow-xs dark:bg-zinc-700 dark:text-emerald-300'
                      : 'text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  复制 Prompt 模式
                </button>
              </div>
            </div>

            {aiReady && trainingQaMode === 'live' ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleStartTrainingQa}
                    disabled={trainingLoading}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60 dark:bg-emerald-500 dark:text-zinc-950"
                  >
                    {trainingLoading && trainingMessages.length === 0 ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                    {trainingMessages.length > 0
                      ? '重新开始 3 题追问'
                      : '开始经销商 3 题追问'}
                  </button>
                  {trainingMessages.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        void handleSendTrainingReply(
                          'Please give me your overall Chinese review, score my answers, and suggest 3 better technical English expressions.'
                        )
                      }
                      disabled={trainingLoading}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
                    >
                      请 AI 总结点评本次问答
                    </button>
                  )}
                </div>

                {trainingError && (
                  <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300">
                    {trainingError}
                  </div>
                )}

                {trainingMessages.length > 0 && (
                  <div className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
                    <div className="max-h-80 space-y-3 overflow-y-auto pr-1">
                      {trainingMessages.map((msg) => {
                        const isUser = msg.role === 'user';
                        return (
                          <div
                            key={msg.id}
                            className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                          >
                            <div
                              className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                                isUser
                                  ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-zinc-950'
                                  : 'border border-zinc-200 bg-white text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100'
                              }`}
                            >
                              <div className="mb-1 flex items-center justify-between gap-2 text-[11px] opacity-75">
                                <span className="font-semibold">
                                  {isUser ? '你的英文解答' : '经销商 / 考官'}
                                </span>
                                {!isUser && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleSpeak(msg.id, msg.content)
                                    }
                                    className="inline-flex items-center gap-1 text-emerald-700 hover:underline dark:text-emerald-400"
                                  >
                                    <Volume2 className="h-3 w-3" />
                                    朗读
                                  </button>
                                )}
                              </div>
                              <div className="whitespace-pre-wrap">
                                {msg.content}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      {trainingLoading && (
                        <div className="flex items-center gap-2 text-xs text-zinc-500">
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-500" />
                          正在思考下一个问题或点评…
                        </div>
                      )}
                    </div>

                    <div className="flex items-end gap-2 border-t border-zinc-200 pt-3 dark:border-zinc-800">
                      <button
                        type="button"
                        onClick={handleToggleTrainingMic}
                        disabled={!sttSupported || trainingLoading}
                        title={
                          sttSupported
                            ? '语音回答经销商提问'
                            : '当前浏览器不支持语音识别'
                        }
                        className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition ${
                          trainingListening
                            ? 'animate-pulse border-rose-500 bg-rose-600 text-white'
                            : 'border-zinc-200 bg-white text-zinc-700 disabled:opacity-45 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200'
                        }`}
                      >
                        {trainingListening ? (
                          <MicOff className="h-4 w-4" />
                        ) : (
                          <Mic className="h-4 w-4" />
                        )}
                      </button>
                      <textarea
                        rows={2}
                        value={trainingInput}
                        onChange={(e) => setTrainingInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            void handleSendTrainingReply();
                          }
                        }}
                        placeholder="用英文回答经销商的提问…"
                        className="flex-1 resize-none rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                      />
                      <button
                        type="button"
                        onClick={() => void handleSendTrainingReply()}
                        disabled={trainingLoading || !trainingInput.trim()}
                        className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 dark:bg-emerald-500 dark:text-zinc-950"
                      >
                        <Send className="h-3.5 w-3.5" />
                        回答
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">
                    复制下方培训点评 Prompt 到外部 AI，让它扮演海外经销商连问 3 题：
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy('train-prompt', liveTrainingPromptText)
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 dark:bg-emerald-500 dark:text-zinc-950"
                  >
                    {copiedKey === 'train-prompt' ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        已复制 Prompt
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        一键复制培训 Prompt
                      </>
                    )}
                  </button>
                </div>
                <pre className="max-h-56 overflow-y-auto whitespace-pre-wrap rounded-xl border border-zinc-200 bg-zinc-50 p-4 font-mono text-xs leading-relaxed text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
                  {liveTrainingPromptText}
                </pre>
                <div className="flex flex-wrap gap-2">
                  {EXTERNAL_AI_LINKS.map((link) => (
                    <a
                      key={link.name}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-700 transition hover:border-emerald-400 hover:text-emerald-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300"
                    >
                      {link.name}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: 随身卡壳本 */}
      {/* ================================================================= */}
      {activeTab === 'stuck' && (
        <div className="space-y-4">
          {/* 顶部快速录入条 */}
          <form
            onSubmit={handleAddStuck}
            className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs sm:p-5 dark:border-zinc-800 dark:bg-zinc-900/70"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-sm font-bold text-zinc-900 dark:text-zinc-100">
                <Plus className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                快速记一条卡壳句
              </h3>
              <button
                type="button"
                onClick={() => setShowManualEnInputs((v) => !v)}
                className="text-xs font-medium text-emerald-700 hover:underline dark:text-emerald-400"
              >
                {showManualEnInputs ? '收起手动英文栏' : '+ 可选：同时手动填口语/邮件英文'}
              </button>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <input
                type="text"
                value={newStuckZh}
                onChange={(e) => setNewStuckZh(e.target.value)}
                placeholder="输入一句想说却卡壳的中文，例如：请把拖拉机开到没有树遮挡的空地上再看固定解…"
                className="flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
              <select
                value={newStuckWeek}
                onChange={(e) => setNewStuckWeek(Number(e.target.value))}
                className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2.5 text-xs font-semibold text-zinc-800 outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
              >
                {(WEEKS.length > 0 ? WEEKS.map((w) => w.week) : [1, 2, 3, 4, 5, 6, 7, 8]).map(
                  (w) => (
                    <option key={w} value={w}>
                      第 {w} 周
                    </option>
                  )
                )}
              </select>
              <button
                type="submit"
                disabled={!newStuckZh.trim()}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50 dark:bg-emerald-500 dark:text-zinc-950"
              >
                <Plus className="h-4 w-4" />
                加入卡壳本
              </button>
            </div>

            {showManualEnInputs && (
              <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-2">
                <input
                  type="text"
                  value={newStuckSpoken}
                  onChange={(e) => setNewStuckSpoken(e.target.value)}
                  placeholder="口语版英文（电话/现场用，可选）"
                  className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
                <input
                  type="text"
                  value={newStuckEmail}
                  onChange={(e) => setNewStuckEmail(e.target.value)}
                  placeholder="邮件版英文（正式技术邮件用，可选）"
                  className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>
            )}
          </form>

          {/* AI 一键整理 + 10 题互动小测验工具栏 */}
          <div className="flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800 dark:bg-zinc-900/70">
            <div className="inline-flex rounded-xl bg-zinc-100 p-1 dark:bg-zinc-800">
              {(
                [
                  { id: 'all', label: `全部 (${state.stuckItems.length})` },
                  { id: 'unmastered', label: `未掌握 (${unmasteredItems.length})` },
                  {
                    id: 'mastered',
                    label: `已掌握 (${state.stuckItems.length - unmasteredItems.length})`,
                  },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStuckFilter(f.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    stuckFilter === f.id
                      ? 'bg-white text-emerald-700 shadow-xs dark:bg-zinc-700 dark:text-emerald-300'
                      : 'text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {aiReady ? (
                <>
                  <button
                    type="button"
                    onClick={() => void handleAiFillStuck()}
                    disabled={aiOrganizing}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-60 dark:bg-emerald-500 dark:text-zinc-950"
                  >
                    {aiOrganizing ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                    AI 补全未翻译 ({missingTranslationItems.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleStartQuiz()}
                    disabled={quizLoading}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-500/20 disabled:opacity-60 dark:text-emerald-300"
                  >
                    {quizLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <HelpCircle className="h-3.5 w-3.5" />
                    )}
                    10 题互动小测验
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => handleCopy('stuck-prompt', stuckPromptText)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 dark:bg-emerald-500 dark:text-zinc-950"
                  >
                    {copiedKey === 'stuck-prompt' ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        已复制整理 Prompt
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        复制卡壳本整理 Prompt（免 Key）
                      </>
                    )}
                  </button>
                  {state.stuckItems.some((i) => i.spokenEn.trim()) && (
                    <button
                      type="button"
                      onClick={() => void handleStartQuiz()}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-700 hover:border-emerald-400 hover:text-emerald-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                    >
                      <HelpCircle className="h-3.5 w-3.5" />
                      本地自测
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {stuckAiMessage && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:text-emerald-200">
              {stuckAiMessage}
            </div>
          )}
          {stuckAiError && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300">
              {stuckAiError}
            </div>
          )}

          {/* 10 题互动小测验卡片 */}
          {quizActive && quizQuestions.length > 0 && (
            <div className="space-y-4 rounded-2xl border border-emerald-500/40 bg-white p-5 shadow-sm dark:border-emerald-400/35 dark:bg-zinc-900">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 text-sm font-bold text-emerald-700 dark:text-emerald-300">
                  <Sparkles className="h-4 w-4" />
                  中译英互动小测验（{Math.min(quizIndex + 1, quizQuestions.length)} /{' '}
                  {quizQuestions.length}）
                </div>
                <button
                  type="button"
                  onClick={() => setQuizActive(false)}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  <X className="h-3.5 w-3.5" />
                  退出测验
                </button>
              </div>

              {quizDone ? (
                <div className="space-y-3 rounded-xl bg-emerald-500/8 p-5 text-center">
                  <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">
                    本次掌握 {quizScore} / {quizQuestions.length} 题
                  </div>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400">
                    答对的原卡壳本词条已自动标记为「已掌握」，没答上的多听几遍口语版继续巩固！
                  </p>
                  <div className="flex justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setQuizIndex(0);
                        setQuizAnswer('');
                        setQuizRevealed(false);
                        setQuizScore(0);
                        setQuizDone(false);
                      }}
                      className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                    >
                      再测一遍
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuizActive(false)}
                      className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                    >
                      返回卡壳本列表
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3.5">
                  <div className="rounded-xl bg-zinc-50 p-4 dark:bg-zinc-950/60">
                    <div className="text-[11px] font-semibold text-zinc-400">
                      请口述或写出对应的农机 FAE 英文表达：
                    </div>
                    <div className="mt-1 text-base font-bold text-zinc-900 dark:text-zinc-50">
                      {quizQuestions[quizIndex].zh}
                    </div>
                  </div>

                  <textarea
                    rows={2}
                    value={quizAnswer}
                    onChange={(e) => setQuizAnswer(e.target.value)}
                    placeholder="在这里尝试写出你的英文表达（也可以直接在心里大声说出来，再点击核对答案）…"
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                  />

                  {!quizRevealed ? (
                    <button
                      type="button"
                      onClick={() => setQuizRevealed(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 dark:bg-emerald-500 dark:text-zinc-950"
                    >
                      核对参考答案
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  ) : (
                    <div className="space-y-3 rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-4">
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                              口语版参考：
                            </span>
                            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                              {quizQuestions[quizIndex].spokenEn}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              handleSpeak(
                                `quiz-s-${quizIndex}`,
                                quizQuestions[quizIndex].spokenEn
                              )
                            }
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white"
                          >
                            <Volume2 className="h-3 w-3" />
                            朗读
                          </button>
                        </div>

                        {quizQuestions[quizIndex].emailEn && (
                          <div className="flex items-start justify-between gap-2 border-t border-emerald-500/15 pt-2">
                            <div>
                              <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                                邮件版参考：
                              </span>
                              <p className="text-xs text-zinc-700 dark:text-zinc-300">
                                {quizQuestions[quizIndex].emailEn}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                handleSpeak(
                                  `quiz-e-${quizIndex}`,
                                  quizQuestions[quizIndex].emailEn
                                )
                              }
                              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2 py-1 text-[11px] text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                            >
                              <Volume2 className="h-3 w-3" />
                              朗读
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleNextQuizQuestion(true)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          说出来了 / 已掌握
                        </button>
                        <button
                          type="button"
                          onClick={() => handleNextQuizQuestion(false)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-500/20 dark:text-amber-300"
                        >
                          还不太熟，下一题
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 卡壳本词条列表 */}
          {filteredStuckItems.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-white/50 p-10 text-center dark:border-zinc-700 dark:bg-zinc-900/40">
              <BookMarked className="mx-auto mb-2.5 h-8 w-8 text-zinc-400" />
              <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                {state.stuckItems.length === 0
                  ? '你的随身卡壳本还是空的'
                  : '当前筛选条件下没有词条'}
              </p>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                每晚练习遇到“想说却卡壳的中文”，随手记在上方，再让 AI 整理成地道口语 + 技术邮件！
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredStuckItems.map((item) => {
                const isEditing = editingStuckId === item.id;
                return (
                  <div
                    key={item.id}
                    className={`rounded-2xl border bg-white p-4 shadow-xs transition dark:bg-zinc-900/70 ${
                      item.mastered
                        ? 'border-zinc-200/80 opacity-80 dark:border-zinc-800'
                        : 'border-zinc-200 dark:border-zinc-800'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            updateStuckItem(item.id, { mastered: !item.mastered })
                          }
                          className="mt-0.5 shrink-0 text-emerald-600 transition hover:scale-105 dark:text-emerald-400"
                          title={item.mastered ? '取消已掌握' : '标记已掌握'}
                        >
                          {item.mastered ? (
                            <CheckCircle2 className="h-5 w-5" />
                          ) : (
                            <Circle className="h-5 w-5 text-zinc-300 hover:text-emerald-500 dark:text-zinc-600" />
                          )}
                        </button>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                              W{item.week}
                            </span>
                            {item.mastered && (
                              <span className="rounded-full bg-emerald-500/12 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                                已掌握
                              </span>
                            )}
                            <span className="text-[11px] text-zinc-400">
                              {formatDateTime(item.createdAt)}
                            </span>
                          </div>
                          <p
                            className={`mt-1 text-sm font-bold ${
                              item.mastered
                                ? 'text-zinc-500 line-through dark:text-zinc-400'
                                : 'text-zinc-900 dark:text-zinc-100'
                            }`}
                          >
                            {item.zh}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        {!isEditing && (
                          <button
                            type="button"
                            onClick={() => handleStartEditStuck(item)}
                            className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                            title="编辑口语/邮件英文"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => deleteStuckItem(item.id)}
                          className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                          title="删除词条"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* 口语版 & 邮件版展示或内联编辑 */}
                    {isEditing ? (
                      <div className="mt-3 space-y-2 rounded-xl bg-zinc-50 p-3 dark:bg-zinc-950/60">
                        <input
                          type="text"
                          value={editSpoken}
                          onChange={(e) => setEditSpoken(e.target.value)}
                          placeholder="口语版英文（电话/现场用）"
                          className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs text-zinc-900 outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                        />
                        <input
                          type="text"
                          value={editEmail}
                          onChange={(e) => setEditEmail(e.target.value)}
                          placeholder="邮件版英文（技术邮件用）"
                          className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs text-zinc-900 outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingStuckId(null)}
                            className="rounded-lg px-3 py-1 text-xs text-zinc-500 hover:bg-zinc-200/70 dark:hover:bg-zinc-800"
                          >
                            取消
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveEditStuck(item.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white"
                          >
                            <Save className="h-3 w-3" />
                            保存
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <div className="flex items-start justify-between gap-2 rounded-xl bg-zinc-50 px-3 py-2.5 dark:bg-zinc-950/50">
                          <div className="min-w-0">
                            <div className="text-[10px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                              口语版 Spoken
                            </div>
                            <p className="mt-0.5 text-xs leading-relaxed text-zinc-800 dark:text-zinc-200">
                              {item.spokenEn || (
                                <span className="italic text-zinc-400">
                                  待整理（可点上方 AI 补全或右侧编辑）
                                </span>
                              )}
                            </p>
                          </div>
                          {item.spokenEn && (
                            <button
                              type="button"
                              onClick={() =>
                                handleSpeak(`st-s-${item.id}`, item.spokenEn)
                              }
                              className="shrink-0 rounded-lg p-1.5 text-emerald-700 transition hover:bg-emerald-500/15 dark:text-emerald-400"
                              title="朗读口语版"
                            >
                              {speakingKey === `st-s-${item.id}` ? (
                                <Square className="h-3.5 w-3.5 fill-current" />
                              ) : (
                                <Volume2 className="h-3.5 w-3.5" />
                              )}
                            </button>
                          )}
                        </div>

                        <div className="flex items-start justify-between gap-2 rounded-xl bg-zinc-50 px-3 py-2.5 dark:bg-zinc-950/50">
                          <div className="min-w-0">
                            <div className="text-[10px] font-semibold uppercase tracking-wide text-sky-700 dark:text-sky-400">
                              邮件版 Email
                            </div>
                            <p className="mt-0.5 text-xs leading-relaxed text-zinc-800 dark:text-zinc-200">
                              {item.emailEn || (
                                <span className="italic text-zinc-400">
                                  待整理
                                </span>
                              )}
                            </p>
                          </div>
                          {item.emailEn && (
                            <button
                              type="button"
                              onClick={() =>
                                handleSpeak(`st-e-${item.id}`, item.emailEn)
                              }
                              className="shrink-0 rounded-lg p-1.5 text-sky-700 transition hover:bg-sky-500/15 dark:text-sky-400"
                              title="朗读邮件版"
                            >
                              {speakingKey === `st-e-${item.id}` ? (
                                <Square className="h-3.5 w-3.5 fill-current" />
                              ) : (
                                <Volume2 className="h-3.5 w-3.5" />
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* 无 Key 时附上外部 AI 快捷链接 */}
          {!aiReady && (
            <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/70">
              <div className="mb-2 text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                复制上方整理 Prompt 后，打开外部 AI 即可批量生成口语版 + 邮件版与 10 题测验：
              </div>
              <div className="flex flex-wrap gap-2">
                {EXTERNAL_AI_LINKS.map((link) => (
                  <a
                    key={link.name}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-700 transition hover:border-emerald-400 hover:text-emerald-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300"
                  >
                    {link.name}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 4: 本地录音库 */}
      {/* ================================================================= */}
      {activeTab === 'recordings' && (
        <div className="space-y-4">
          {/* 顶部筛选与新建录音工具条 */}
          <div className="flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800 dark:bg-zinc-900/70">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={recWeekFilter === 'all' ? 'all' : String(recWeekFilter)}
                onChange={(e) =>
                  setRecWeekFilter(
                    e.target.value === 'all' ? 'all' : Number(e.target.value)
                  )
                }
                className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-800 outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
              >
                <option value="all">全部周次</option>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((w) => (
                  <option key={w} value={w}>
                    第 {w} 周
                  </option>
                ))}
              </select>

              <div className="inline-flex rounded-xl bg-zinc-100 p-1 dark:bg-zinc-800">
                {(
                  [
                    { id: 'all', label: '全部' },
                    { id: 'call', label: '模拟电话' },
                    { id: 'training', label: '培训' },
                    { id: 'phrase', label: '话术' },
                  ] as const
                ).map((tag) => (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => setRecTagFilter(tag.id)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      recTagFilter === tag.id
                        ? 'bg-white text-emerald-700 shadow-xs dark:bg-zinc-700 dark:text-emerald-300'
                        : 'text-zinc-600 dark:text-zinc-400'
                    }`}
                  >
                    {tag.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void refreshRecordings()}
                className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${recordingsLoading ? 'animate-spin' : ''}`}
                />
                刷新
              </button>
              <button
                type="button"
                onClick={() => setShowNewRecPanel((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500 dark:bg-emerald-500 dark:text-zinc-950"
              >
                <Plus className="h-3.5 w-3.5" />
                {showNewRecPanel ? '收起新建录音' : '新建录音'}
              </button>
            </div>
          </div>

          {/* 新建录音展开区 */}
          {showNewRecPanel && (
            <div className="space-y-3 rounded-2xl border border-emerald-500/30 bg-white p-4 shadow-xs dark:border-emerald-400/25 dark:bg-zinc-900/80">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                  新建本地音频录制（离线保存于本机 IndexedDB）
                </span>
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-zinc-500">录音标签：</span>
                  {(['call', 'training', 'phrase'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setNewRecTag(t)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                        newRecTag === t
                          ? 'bg-emerald-600 text-white'
                          : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                      }`}
                    >
                      {TAG_LABELS[t].label}
                    </button>
                  ))}
                </div>
              </div>
              <AudioRecorderInline
                label={`录制第 ${selectedWeek} 周 · ${TAG_LABELS[newRecTag].label}`}
                defaultTitle={`W${selectedWeek}-${TAG_LABELS[newRecTag].label}`}
                week={selectedWeek}
                tag={newRecTag}
                saveToLibrary
                onSaved={() => {
                  void refreshRecordings();
                }}
              />
            </div>
          )}

          {recordingsError && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300">
              {recordingsError}
            </div>
          )}

          {/* 录音列表 */}
          {recordingsLoading && recordings.length === 0 ? (
            <div className="flex items-center justify-center gap-2 py-12 text-xs text-zinc-500">
              <Loader2 className="h-4 w-4 animate-spin text-emerald-500" />
              正在读取本地录音库…
            </div>
          ) : filteredRecordings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-white/50 p-10 text-center dark:border-zinc-700 dark:bg-zinc-900/40">
              <HardDrive className="mx-auto mb-2.5 h-8 w-8 text-zinc-400" />
              <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                {recordings.length === 0
                  ? '本地录音库暂无录音'
                  : '当前筛选条件下没有匹配录音'}
              </p>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                点击右上角「新建录音」，或在「10 分钟培训演练」「话术跟读」中录制后即可保存在此回放复盘。
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredRecordings.map((rec) => {
                const tagMeta = TAG_LABELS[rec.tag] ?? TAG_LABELS.call;
                const isPlaying = playingRecId === rec.id;
                const isLoadingBlob = loadingBlobId === rec.id;
                const isConfirmingDel = confirmDeleteRecId === rec.id;

                return (
                  <div
                    key={rec.id}
                    className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900/70"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${tagMeta.style}`}
                          >
                            {tagMeta.label}
                          </span>
                          <span className="rounded-md bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                            W{rec.week}
                          </span>
                          <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                            时长 {formatSeconds(rec.durationSec)}
                          </span>
                          <span className="text-[11px] text-zinc-400">
                            {formatDateTime(rec.createdAt)}
                          </span>
                        </div>
                        <h4 className="truncate text-sm font-bold text-zinc-900 dark:text-zinc-100">
                          {rec.title}
                        </h4>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handlePlayRecording(rec)}
                          disabled={isLoadingBlob}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                            isPlaying
                              ? 'bg-emerald-600 text-white'
                              : 'bg-emerald-500/12 text-emerald-700 hover:bg-emerald-500/20 dark:bg-emerald-400/15 dark:text-emerald-300'
                          }`}
                        >
                          {isLoadingBlob ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : isPlaying ? (
                            <Square className="h-3 w-3 fill-current" />
                          ) : (
                            <Play className="h-3.5 w-3.5" />
                          )}
                          {isPlaying ? '收起播放器' : '播放'}
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleDownloadRecording(rec)}
                          className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                          title="下载音频文件"
                        >
                          <Download className="h-3.5 w-3.5" />
                          下载
                        </button>

                        {isConfirmingDel ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => void handleDeleteRecording(rec.id)}
                              className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
                            >
                              确认删除
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteRecId(null)}
                              className="rounded-lg border border-zinc-200 px-2 py-1.5 text-xs text-zinc-500 dark:border-zinc-700"
                            >
                              取消
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteRecId(rec.id)}
                            className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 px-2.5 py-1.5 text-xs text-zinc-500 transition hover:border-rose-300 hover:text-rose-600 dark:border-zinc-700 dark:text-zinc-400 dark:hover:text-rose-400"
                            title="删除录音"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {isPlaying && playingAudioUrl && (
                      <div className="rounded-xl bg-zinc-50 p-2.5 dark:bg-zinc-950/70">
                        <audio
                          controls
                          autoPlay
                          src={playingAudioUrl}
                          className="h-9 w-full"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default AiLabPage;
