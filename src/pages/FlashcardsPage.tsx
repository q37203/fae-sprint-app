import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  ImageOff,
  Keyboard,
  Layers,
  List,
  Maximize2,
  RotateCw,
  Search,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { resolveVocabImageUrl, VocabDetailModal } from '../components/VocabDetailModal';
import { useApp } from '../context/AppContext';
import { VOCAB_DETAILS, VOCAB_GROUP_LABELS, VOCAB_LIST } from '../data';
import { getTodayStr } from '../lib/schedule';
import { isDue, previewNextInterval } from '../lib/sm2';
import { speakText } from '../lib/speech';
import type { AccentType, Sm2Rating, VocabGroup, VocabItem } from '../types';

type FilterKind =
  | { type: 'all' }
  | { type: 'group'; value: VocabGroup }
  | { type: 'week'; value: number };

const GROUPS: VocabGroup[] = ['A', 'B', 'C', 'D', 'E', 'F'];
const WEEKS_NUM = [1, 2, 3, 4, 5, 6, 7, 8];
const ACCENTS: { value: AccentType; label: string }[] = [
  { value: 'en-US', label: '美式' },
  { value: 'en-GB', label: '英式' },
  { value: 'en-AU', label: '澳式' },
];
const RATES = [0.75, 0.95, 1.0, 1.15];

const RATING_BUTTONS: {
  rating: Sm2Rating;
  label: string;
  keyHint: string;
  className: string;
}[] = [
  {
    rating: 1,
    label: '忘了',
    keyHint: '1',
    className:
      'border-rose-500/40 bg-rose-500/10 text-rose-700 hover:bg-rose-500/20 dark:text-rose-300',
  },
  {
    rating: 2,
    label: '模糊',
    keyHint: '2',
    className:
      'border-amber-500/40 bg-amber-500/10 text-amber-700 hover:bg-amber-500/20 dark:text-amber-300',
  },
  {
    rating: 3,
    label: '认识',
    keyHint: '3',
    className:
      'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300',
  },
  {
    rating: 4,
    label: '秒答',
    keyHint: '4',
    className:
      'border-cyan-500/40 bg-cyan-500/10 text-cyan-700 hover:bg-cyan-500/20 dark:text-cyan-300',
  },
];

export default function FlashcardsPage() {
  const { state, settingsOpen, setActiveTab, updateSpeech, rateVocab } = useApp();
  const todayStr = useMemo(() => getTodayStr(), []);

  const [viewMode, setViewMode] = useState<'cards' | 'list'>('cards');
  const [queueMode, setQueueMode] = useState<'due' | 'all'>('due');
  const [filter, setFilter] = useState<FilterKind>({ type: 'all' });
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedListId, setExpandedListId] = useState<string | null>(null);
  const [sessionReviewed, setSessionReviewed] = useState(0);
  const [detailTarget, setDetailTarget] = useState<{ item: VocabItem; imageIndex: number } | null>(
    null,
  );
  const [brokenThumbs, setBrokenThumbs] = useState<Record<string, boolean>>({});

  // 按筛选条件过滤的词库
  const filteredPool = useMemo<VocabItem[]>(() => {
    if (filter.type === 'group') {
      return VOCAB_LIST.filter((v) => v.group === filter.value);
    }
    if (filter.type === 'week') {
      return VOCAB_LIST.filter((v) => v.week === filter.value);
    }
    return VOCAB_LIST;
  }, [filter]);

  // 当前队列（待复习 vs 全部浏览）
  const activeQueue = useMemo<VocabItem[]>(() => {
    if (queueMode === 'all') return filteredPool;
    return filteredPool.filter((v) => isDue(state.sm2Vocab[v.id], todayStr));
  }, [filteredPool, queueMode, state.sm2Vocab, todayStr]);

  // 统计信息
  const stats = useMemo(() => {
    const total = filteredPool.length;
    let dueCount = 0;
    let learnedCount = 0;
    let masteredCount = 0;
    for (const item of filteredPool) {
      const s = state.sm2Vocab[item.id];
      if (isDue(s, todayStr)) dueCount += 1;
      if (s && s.repetitions >= 1) learnedCount += 1;
      if (s && s.interval >= 6) masteredCount += 1;
    }
    return {
      total,
      dueCount,
      learnedCount,
      masteredCount,
      pct: total > 0 ? Math.round((learnedCount / total) * 100) : 0,
    };
  }, [filteredPool, state.sm2Vocab, todayStr]);

  // 词表速查过滤（支持同时搜术语、释义、白话用途与例句）
  const searchedList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return filteredPool;
    return filteredPool.filter((v) => {
      const detail = VOCAB_DETAILS[v.id];
      return (
        v.en.toLowerCase().includes(q) ||
        v.zh.toLowerCase().includes(q) ||
        v.exampleEn.toLowerCase().includes(q) ||
        v.exampleZh.toLowerCase().includes(q) ||
        (detail?.whatIsItZh.toLowerCase().includes(q) ?? false) ||
        (detail?.purposeZh.toLowerCase().includes(q) ?? false)
      );
    });
  }, [filteredPool, searchQuery]);

  // 确保索引安全不越界
  const safeIndex = activeQueue.length > 0 ? Math.min(cardIndex, activeQueue.length - 1) : 0;
  const currentCard: VocabItem | undefined = activeQueue[safeIndex];
  const currentSm2 = currentCard ? state.sm2Vocab[currentCard.id] : undefined;
  const currentDetail = currentCard ? VOCAB_DETAILS[currentCard.id] : undefined;

  // 筛选或队列模式切换时归位
  useEffect(() => {
    setCardIndex(0);
    setFlipped(false);
  }, [filter, queueMode]);

  const handleSpeak = useCallback(
    (text: string) => {
      speakText(text, {
        accent: state.speech.accent,
        rate: state.speech.rate,
        engine: state.speech.engine,
      });
    },
    [state.speech.accent, state.speech.rate, state.speech.engine],
  );

  const handleRate = useCallback(
    (rating: Sm2Rating) => {
      if (!currentCard) return;
      setFlipped(false);
      rateVocab(currentCard.id, rating);
      setSessionReviewed((c) => c + 1);
      if (queueMode === 'all') {
        setCardIndex((prev) => (prev + 1 < activeQueue.length ? prev + 1 : 0));
      } else {
        setCardIndex((prev) => (prev >= activeQueue.length - 1 ? 0 : prev));
      }
    },
    [currentCard, rateVocab, queueMode, activeQueue.length],
  );

  const markThumbBroken = (file: string) => {
    setBrokenThumbs((prev) => (prev[file] ? prev : { ...prev, [file]: true }));
  };

  // 键盘快捷键：Space 翻转、1-4 评分、R 朗读、I 图解用途、左右方向键切卡
  useEffect(() => {
    if (viewMode !== 'cards' || settingsOpen || !currentCard) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'i' || e.key === 'I') {
        e.preventDefault();
        setDetailTarget((prev) => (prev ? null : { item: currentCard, imageIndex: 0 }));
        return;
      }

      // 弹窗打开时把其他快捷键留给弹窗内部处理
      if (detailTarget) return;

      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((prev) => !prev);
        return;
      }

      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleSpeak(currentCard.en);
        return;
      }

      if ((e.key === 'e' || e.key === 'E') && flipped) {
        e.preventDefault();
        handleSpeak(currentCard.exampleEn);
        return;
      }

      if (flipped && (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4')) {
        e.preventDefault();
        handleRate(Number(e.key) as Sm2Rating);
        return;
      }

      if (queueMode === 'all' && activeQueue.length > 1) {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          setFlipped(false);
          setCardIndex((prev) => (prev + 1) % activeQueue.length);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          setFlipped(false);
          setCardIndex((prev) => (prev - 1 + activeQueue.length) % activeQueue.length);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    viewMode,
    settingsOpen,
    currentCard,
    detailTarget,
    flipped,
    handleSpeak,
    handleRate,
    queueMode,
    activeQueue.length,
  ]);

  const getMasteryBadge = (id: string) => {
    const s = state.sm2Vocab[id];
    if (!s || s.repetitions === 0) {
      return {
        label: '新词待学',
        cls: 'bg-zinc-200/80 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
      };
    }
    if (s.interval >= 6) {
      return {
        label: `已掌握 · ${s.interval}天间隔`,
        cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
      };
    }
    return {
      label: `巩固中 · ${s.interval}天间隔`,
      cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
    };
  };

  return (
    <div className="space-y-5">
      {/* 顶部筛选与统计控制栏 */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5 dark:border-zinc-800 dark:bg-zinc-900/90">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="flex items-center gap-2 text-lg font-bold text-zinc-900 dark:text-zinc-50">
              <Layers className="h-5 w-5 text-emerald-500" />
              <span>农机核心词汇闪卡（SM-2 间隔重复）</span>
            </h1>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              覆盖 A–F 六大组 105 条农机高频词 · 配实景多图与零基础白话用途图解
            </p>
          </div>

          {/* 视图切换 + 队列模式 */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-zinc-200 bg-zinc-100/80 p-0.5 dark:border-zinc-700 dark:bg-zinc-950">
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  viewMode === 'cards'
                    ? 'bg-white text-emerald-700 shadow-xs dark:bg-zinc-800 dark:text-emerald-300'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                <span>闪卡刷词</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  viewMode === 'list'
                    ? 'bg-white text-emerald-700 shadow-xs dark:bg-zinc-800 dark:text-emerald-300'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                <span>词表速查 ({filteredPool.length})</span>
              </button>
            </div>

            {viewMode === 'cards' && (
              <div className="inline-flex rounded-xl border border-zinc-200 bg-zinc-100/80 p-0.5 dark:border-zinc-700 dark:bg-zinc-950">
                <button
                  type="button"
                  onClick={() => setQueueMode('due')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    queueMode === 'due'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400'
                  }`}
                >
                  待复习 ({stats.dueCount})
                </button>
                <button
                  type="button"
                  onClick={() => setQueueMode('all')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    queueMode === 'all'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400'
                  }`}
                >
                  全部浏览 ({stats.total})
                </button>
              </div>
            )}
          </div>
        </div>

        {/* 统计进度条 + 快捷语音调节 */}
        <div className="mt-4 flex flex-col gap-3 border-t border-zinc-200/80 pt-3.5 lg:flex-row lg:items-center lg:justify-between dark:border-zinc-800">
          <div className="flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-zinc-600 dark:text-zinc-300">
                  待复习：<strong className="font-mono text-amber-600 dark:text-amber-400">{stats.dueCount}</strong>
                </span>
                <span className="text-zinc-600 dark:text-zinc-300">
                  已学过：<strong className="font-mono text-emerald-600 dark:text-emerald-400">{stats.learnedCount}/{stats.total}</strong>
                </span>
                <span className="text-zinc-600 dark:text-zinc-300">
                  长期掌握：<strong className="font-mono text-cyan-600 dark:text-cyan-400">{stats.masteredCount}</strong>
                </span>
                {sessionReviewed > 0 && (
                  <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                    本次已刷 {sessionReviewed} 词
                  </span>
                )}
              </div>
              <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                {stats.pct}%
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${stats.pct}%` }}
              />
            </div>
          </div>

          {/* 语音口音与语速快捷条 */}
          <div className="flex flex-wrap items-center gap-2 lg:pl-4">
            <div className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 p-1 dark:border-zinc-800 dark:bg-zinc-950">
              <Volume2 className="ml-1 h-3.5 w-3.5 text-emerald-500" />
              {ACCENTS.map((a) => (
                <button
                  key={a.value}
                  type="button"
                  onClick={() => updateSpeech({ accent: a.value })}
                  className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition ${
                    state.speech.accent === a.value
                      ? 'bg-emerald-600 text-white'
                      : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                  }`}
                >
                  {a.label}
                </button>
              ))}
            </div>
            <div className="inline-flex items-center gap-0.5 rounded-lg border border-zinc-200 bg-zinc-50 p-1 dark:border-zinc-800 dark:bg-zinc-950">
              {RATES.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => updateSpeech({ rate: r })}
                  className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] font-medium transition ${
                    Math.abs(state.speech.rate - r) < 0.03
                      ? 'bg-zinc-900 text-white dark:bg-emerald-600'
                      : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                  }`}
                >
                  {r}x
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 词组与周次筛选胶囊 */}
        <div className="mt-3.5 space-y-2 border-t border-zinc-200/80 pt-3 dark:border-zinc-800">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFilter({ type: 'all' })}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                filter.type === 'all'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
              }`}
            >
              全部 ({VOCAB_LIST.length})
            </button>
            {GROUPS.map((g) => {
              const active = filter.type === 'group' && filter.value === g;
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => setFilter({ type: 'group', value: g })}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    active
                      ? 'bg-emerald-600 text-white'
                      : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
                  }`}
                >
                  {VOCAB_GROUP_LABELS[g]}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">按周次：</span>
            {WEEKS_NUM.map((w) => {
              const count = VOCAB_LIST.filter((v) => v.week === w).length;
              if (count === 0) return null;
              const active = filter.type === 'week' && filter.value === w;
              return (
                <button
                  key={w}
                  type="button"
                  onClick={() => setFilter({ type: 'week', value: w })}
                  className={`rounded-md px-2 py-0.5 font-mono text-xs font-medium transition ${
                    active
                      ? 'bg-zinc-900 text-white dark:bg-emerald-600'
                      : 'border border-zinc-200 bg-white text-zinc-600 hover:border-emerald-500/50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300'
                  }`}
                >
                  W{w} ({count})
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 主舞台：3D 翻转闪卡视图 */}
      {viewMode === 'cards' ? (
        currentCard ? (
          <section className="mx-auto max-w-2xl space-y-4">
            {/* 队列索引条 */}
            <div className="flex items-center justify-between px-1 text-xs text-zinc-500 dark:text-zinc-400">
              <span className="font-mono">
                {queueMode === 'due'
                  ? `剩余待复习：${activeQueue.length} 词`
                  : `第 ${safeIndex + 1} / ${activeQueue.length} 词`}
              </span>
              <span className="hidden items-center gap-1.5 sm:inline-flex">
                <Keyboard className="h-3.5 w-3.5" />
                <span>Space 翻转 · 1-4 评分 · R 朗读 · I 图解用途</span>
              </span>
            </div>

            {/* 3D 翻转卡片容器 */}
            <div
              className="perspective-1000 relative h-[540px] w-full cursor-pointer select-none sm:h-[505px]"
              onClick={() => setFlipped((prev) => !prev)}
            >
              <div
                className={`preserve-3d relative h-full w-full transition-transform duration-500 ${
                  flipped ? 'rotate-y-180' : ''
                }`}
              >
                {/* ==================== 正面 ==================== */}
                <div className="backface-hidden absolute inset-0 flex flex-col justify-between overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm sm:p-6 dark:border-zinc-800 dark:bg-zinc-900">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-emerald-600 px-2 py-0.5 font-mono text-xs font-bold text-white">
                        W{currentCard.week}
                      </span>
                      <span className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-xs font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                        {VOCAB_GROUP_LABELS[currentCard.group]}
                      </span>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        getMasteryBadge(currentCard.id).cls
                      }`}
                    >
                      {getMasteryBadge(currentCard.id).label}
                    </span>
                  </div>

                  <div className="my-auto flex flex-col items-center justify-center py-4 text-center">
                    <h2 className="break-words text-2xl font-bold tracking-tight text-zinc-900 sm:text-4xl dark:text-zinc-50">
                      {currentCard.en}
                    </h2>
                    <p className="mt-2 font-mono text-sm text-zinc-500 sm:text-base dark:text-zinc-400">
                      {currentCard.ipa}
                    </p>

                    <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSpeak(currentCard.en);
                        }}
                        className="inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-500/20 dark:text-emerald-300"
                      >
                        <Volume2 className="h-4 w-4" />
                        <span>朗读发音 (R)</span>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDetailTarget({ item: currentCard, imageIndex: 0 });
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/40 bg-sky-500/10 px-4 py-2 text-xs font-semibold text-sky-700 transition hover:bg-sky-500/20 dark:text-sky-300"
                      >
                        <ImageIcon className="h-4 w-4" />
                        <span>看图与用途 (I)</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-center gap-1.5 text-center text-xs text-zinc-400 dark:text-zinc-500">
                    <RotateCw className="h-3.5 w-3.5 shrink-0" />
                    <span>点击翻转卡片或按空格键查看释义、配图与实战例句</span>
                  </div>
                </div>

                {/* ==================== 背面 ==================== */}
                <div className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col justify-between gap-2.5 overflow-y-auto rounded-2xl border border-emerald-500/40 bg-white p-4 shadow-sm sm:gap-3 sm:p-5 dark:border-emerald-500/30 dark:bg-zinc-900">
                  {/* 顶栏术语 + 读词 */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1 flex flex-col gap-0.5 sm:flex-row sm:flex-wrap sm:items-baseline sm:gap-x-2">
                      <span className="break-words text-sm font-bold text-zinc-900 sm:text-base dark:text-zinc-50">
                        {currentCard.en}
                      </span>
                      <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                        {currentCard.ipa}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSpeak(currentCard.en);
                      }}
                      className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:border-emerald-500/50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                    >
                      <Volume2 className="h-3.5 w-3.5 text-emerald-500" />
                      <span>读词</span>
                    </button>
                  </div>

                  {/* 中部核心区：中文释义 + 配图预览条 + 用途摘要 + 例句 */}
                  <div className="space-y-2.5 sm:space-y-3">
                    <div>
                      <div className="text-[10px] font-semibold tracking-wider text-emerald-600 uppercase dark:text-emerald-400">
                        中文释义
                      </div>
                      <div className="mt-0.5 text-lg font-bold text-zinc-900 sm:text-xl dark:text-zinc-50">
                        {currentCard.zh}
                      </div>
                    </div>

                    {/* 嵌入的多图预览条 + 用来做什么摘要框 */}
                    {currentDetail && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="space-y-2"
                      >
                        {currentDetail.visuals.length > 0 && (
                          <div
                            className={`grid gap-2 ${
                              currentDetail.visuals.length === 2 ? 'grid-cols-2' : 'grid-cols-3'
                            }`}
                          >
                            {currentDetail.visuals.map((v, idx) => (
                              <button
                                key={`${v.image}-${idx}`}
                                type="button"
                                onClick={() =>
                                  setDetailTarget({ item: currentCard, imageIndex: idx })
                                }
                                title={v.captionZh}
                                className="group relative aspect-video w-full overflow-hidden rounded-xl border border-zinc-200 bg-zinc-100 transition hover:border-emerald-500 dark:border-zinc-800 dark:bg-zinc-950"
                              >
                                {brokenThumbs[v.image] ? (
                                  <div className="flex h-full w-full items-center justify-center text-zinc-400">
                                    <ImageOff className="h-4 w-4" />
                                  </div>
                                ) : (
                                  <img
                                    src={resolveVocabImageUrl(v.image)}
                                    alt={v.captionZh}
                                    loading="lazy"
                                    onError={() => markThumbBroken(v.image)}
                                    className="h-full w-full object-cover transition duration-200 group-hover:scale-105"
                                  />
                                )}
                                <span className="absolute right-1 bottom-1 rounded-md bg-zinc-950/65 p-1 text-white opacity-85 transition group-hover:bg-emerald-600 group-hover:opacity-100">
                                  <Maximize2 className="h-2.5 w-2.5" />
                                </span>
                              </button>
                            ))}
                          </div>
                        )}

                        <div className="flex flex-col gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/8 px-3 py-2 sm:flex-row sm:items-center sm:justify-between dark:bg-emerald-500/10">
                          <p className="line-clamp-2 text-xs leading-relaxed text-zinc-800 dark:text-zinc-100">
                            <strong className="text-emerald-700 dark:text-emerald-300">
                              用来做什么：
                            </strong>
                            {currentDetail.purposeZh}
                          </p>
                          <button
                            type="button"
                            onClick={() =>
                              setDetailTarget({ item: currentCard, imageIndex: 0 })
                            }
                            className="inline-flex shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-emerald-500"
                          >
                            <span>查看完整图解与原理</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    )}

                    {/* FAE 现场例句 */}
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="rounded-xl border border-zinc-200 bg-zinc-50/90 p-3 dark:border-zinc-800 dark:bg-zinc-950/80"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold tracking-wider text-zinc-500 uppercase dark:text-zinc-400">
                          农机 FAE 现场例句
                        </span>
                        <button
                          type="button"
                          onClick={() => handleSpeak(currentCard.exampleEn)}
                          className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md bg-emerald-500/12 px-2 py-0.5 text-[11px] font-medium text-emerald-700 transition hover:bg-emerald-500/20 dark:text-emerald-300"
                        >
                          <Volume2 className="h-3 w-3" />
                          <span>朗读例句 (E)</span>
                        </button>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed font-medium text-zinc-900 sm:text-sm dark:text-zinc-100">
                        {currentCard.exampleEn}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                        {currentCard.exampleZh}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 text-center text-[11px] text-zinc-400 dark:text-zinc-500">
                    下方 1–4 评分记录熟练度 · 按 I 查看大图与 FAE 实战要点
                  </div>
                </div>
              </div>
            </div>

            {/* 评分按钮或翻转按钮 */}
            {flipped ? (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {RATING_BUTTONS.map((btn) => (
                  <button
                    key={btn.rating}
                    type="button"
                    onClick={() => handleRate(btn.rating)}
                    className={`flex flex-col items-center justify-center rounded-xl border px-3 py-3 transition active:scale-[0.98] ${btn.className}`}
                  >
                    <div className="flex items-center gap-1.5 text-sm font-bold">
                      <span className="rounded bg-black/10 px-1.5 py-0.5 font-mono text-[10px] dark:bg-white/10">
                        {btn.keyHint}
                      </span>
                      <span>{btn.label}</span>
                    </div>
                    <span className="mt-1 text-[11px] opacity-85">
                      {previewNextInterval(currentSm2, btn.rating)}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-center gap-3">
                {queueMode === 'all' && activeQueue.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      setFlipped(false);
                      setCardIndex((prev) => (prev - 1 + activeQueue.length) % activeQueue.length);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span>上一词</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setFlipped(true)}
                  className="inline-flex flex-1 max-w-xs items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-500 active:scale-[0.99]"
                >
                  <RotateCw className="h-4 w-4" />
                  <span>显示释义与图解（Space）</span>
                </button>

                {queueMode === 'all' && activeQueue.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      setFlipped(false);
                      setCardIndex((prev) => (prev + 1) % activeQueue.length);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
                  >
                    <span>下一词</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            )}
          </section>
        ) : (
          /* 待复习队列已清空 */
          <section className="mx-auto max-w-xl rounded-2xl border border-emerald-500/30 bg-white p-8 text-center shadow-xs dark:bg-zinc-900/90">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h2 className="mt-3 text-lg font-bold text-zinc-900 dark:text-zinc-50">
              当前筛选下的待复习词汇已全部刷完！
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
              SM-2 间隔重复算法已为你安排好下次复习节奏。接下来可以切换到「全部浏览」看图巩固，或去场景话术中直接把这些词说出口！
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => setQueueMode('all')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-500"
              >
                <Sparkles className="h-4 w-4" />
                <span>切换到全部浏览巩固</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('phrases')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-xs font-medium text-zinc-700 transition hover:border-emerald-500/50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
              >
                <BookOpen className="h-4 w-4 text-emerald-500" />
                <span>前往 20 场景话术 →</span>
              </button>
            </div>
          </section>
        )
      ) : (
        /* ==================== 全词表速查视图 ==================== */
        <section className="rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5 dark:border-zinc-800 dark:bg-zinc-900/90">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索英文术语、中文释义、白话用途或例句（如 RTK、轮角、画龙）..."
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2.5 pr-4 pl-10 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>

          <div className="mt-4 divide-y divide-zinc-200/80 dark:divide-zinc-800">
            {searchedList.length === 0 ? (
              <div className="py-10 text-center text-sm text-zinc-500 dark:text-zinc-400">
                没有找到匹配「{searchQuery}」的词条，试试清空搜索词或切换到「全部」。
              </div>
            ) : (
              searchedList.map((item) => {
                const badge = getMasteryBadge(item.id);
                const expanded = expandedListId === item.id;
                const detail = VOCAB_DETAILS[item.id];
                return (
                  <div key={item.id} className="py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setExpandedListId(expanded ? null : item.id)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                          <span className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                            {item.en}
                          </span>
                          <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                            {item.ipa}
                          </span>
                          <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                            {item.zh}
                          </span>
                        </div>
                      </button>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                          W{item.week}·{item.group}
                        </span>
                        <span className={`hidden rounded-full px-2 py-0.5 text-[10px] font-medium sm:inline ${badge.cls}`}>
                          {badge.label}
                        </span>
                        <button
                          type="button"
                          onClick={() => setDetailTarget({ item, imageIndex: 0 })}
                          className="inline-flex items-center gap-1 rounded-lg border border-sky-500/35 bg-sky-500/10 px-2 py-1 text-[11px] font-semibold text-sky-700 transition hover:bg-sky-500/20 dark:text-sky-300"
                          title="查看配图与用途图解"
                          aria-label={`查看 ${item.en} 图解`}
                        >
                          <ImageIcon className="h-3.5 w-3.5" />
                          <span>图解</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSpeak(item.en)}
                          className="rounded-lg border border-zinc-200 p-1.5 text-zinc-600 transition hover:border-emerald-500/50 hover:text-emerald-600 dark:border-zinc-700 dark:text-zinc-300"
                          title="朗读发音"
                          aria-label={`朗读 ${item.en}`}
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {expanded && (
                      <div className="mt-2.5 space-y-2.5 rounded-xl border border-zinc-200/80 bg-zinc-50 p-3 text-xs dark:border-zinc-800 dark:bg-zinc-950">
                        {/* 展开行内的配图预览与用途说明 */}
                        {detail && (
                          <div className="space-y-2">
                            {detail.visuals.length > 0 && (
                              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                                {detail.visuals.map((v, idx) => (
                                  <button
                                    key={`${v.image}-${idx}`}
                                    type="button"
                                    onClick={() => setDetailTarget({ item, imageIndex: idx })}
                                    className="group relative aspect-video w-full overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100 transition hover:border-emerald-500 dark:border-zinc-800 dark:bg-zinc-900"
                                    title={v.captionZh}
                                  >
                                    {brokenThumbs[v.image] ? (
                                      <div className="flex h-full w-full items-center justify-center text-zinc-400">
                                        <ImageOff className="h-4 w-4" />
                                      </div>
                                    ) : (
                                      <img
                                        src={resolveVocabImageUrl(v.image)}
                                        alt={v.captionZh}
                                        loading="lazy"
                                        onError={() => markThumbBroken(v.image)}
                                        className="h-full w-full object-cover transition duration-200 group-hover:scale-105"
                                      />
                                    )}
                                    <span className="absolute right-1 bottom-1 rounded bg-zinc-950/65 p-1 text-white">
                                      <Maximize2 className="h-2.5 w-2.5" />
                                    </span>
                                  </button>
                                ))}
                              </div>
                            )}

                            <div className="flex flex-col gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/8 px-3 py-2 sm:flex-row sm:items-center sm:justify-between">
                              <p className="leading-relaxed text-zinc-800 dark:text-zinc-200">
                                <strong className="text-emerald-700 dark:text-emerald-300">
                                  用来做什么：
                                </strong>
                                {detail.purposeZh}
                              </p>
                              <button
                                type="button"
                                onClick={() => setDetailTarget({ item, imageIndex: 0 })}
                                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap font-semibold text-emerald-700 hover:underline dark:text-emerald-300"
                              >
                                <span>完整图解</span>
                                <ArrowUpRight className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        )}

                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-medium text-zinc-800 dark:text-zinc-100">
                              {item.exampleEn}
                            </p>
                            <p className="mt-1 text-zinc-500 dark:text-zinc-400">
                              {item.exampleZh}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleSpeak(item.exampleEn)}
                            className="shrink-0 rounded-md bg-emerald-500/12 px-2 py-1 text-[11px] font-medium text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
                          >
                            读例句
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>
      )}

      {/* 多图配图 + 白话用途解释弹窗 */}
      <VocabDetailModal
        item={detailTarget?.item ?? null}
        detail={detailTarget ? VOCAB_DETAILS[detailTarget.item.id] : undefined}
        initialImageIndex={detailTarget?.imageIndex ?? 0}
        onClose={() => setDetailTarget(null)}
        onSpeak={handleSpeak}
      />
    </div>
  );
}
