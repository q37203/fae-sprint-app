import { useMemo, useState } from 'react';
import {
  Volume2,
  Square,
  Cpu,
  GitBranch,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  ArrowLeft,
  ArrowRight,
  BookmarkPlus,
  BookmarkCheck,
  Lightbulb,
  MessageSquare,
  Undo2,
  Sparkles,
  BookOpen,
  Eye,
} from 'lucide-react';
import { SystemDiagram } from '../components/SystemDiagram';
import { KNOWLEDGE_CARDS, TROUBLESHOOT_CASES } from '../data';
import { useApp } from '../context/AppContext';
import { speakText, stopSpeaking } from '../lib/speech';
import type {
  KnowledgeCard,
  TroubleshootCase,
  TroubleshootNode,
  TroubleshootOption,
} from '../types';

type SubTab = 'knowledge' | 'simulator';
type LangMode = 'bilingual' | 'en' | 'zh';

interface StepHistoryEntry {
  nodeId: string;
  chosenOption?: TroubleshootOption;
}

const DIFFICULTY_META: Record<
  TroubleshootCase['difficulty'],
  { label: string; className: string }
> = {
  easy: {
    label: '入门常见',
    className:
      'bg-emerald-500/12 text-emerald-700 border-emerald-500/25 dark:bg-emerald-400/15 dark:text-emerald-300 dark:border-emerald-400/25',
  },
  medium: {
    label: '进阶排查',
    className:
      'bg-amber-500/12 text-amber-700 border-amber-500/25 dark:bg-amber-400/15 dark:text-amber-300 dark:border-amber-400/25',
  },
  hard: {
    label: '高频难点',
    className:
      'bg-rose-500/12 text-rose-700 border-rose-500/25 dark:bg-rose-400/15 dark:text-rose-300 dark:border-rose-400/25',
  },
};

function getRtkBadgeStyle(
  card: KnowledgeCard,
  bullet: { label: string; enTerm: string }
): { dot: string; badge: string; tag: string } | null {
  const isRtkCard =
    /rtk/i.test(card.id) ||
    /rtk/i.test(card.titleEn) ||
    card.titleZh.includes('三种解');
  if (!isRtkCard) return null;

  const combined = `${bullet.label} ${bullet.enTerm}`.toLowerCase();
  if (combined.includes('fix')) {
    return {
      dot: 'bg-emerald-500',
      badge:
        'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300',
      tag: '厘米级 · 可作业',
    };
  }
  if (combined.includes('float')) {
    return {
      dot: 'bg-amber-500',
      badge:
        'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-300',
      tag: '分米级 · 需等待/检查差分',
    };
  }
  if (combined.includes('single') || combined.includes('standalone')) {
    return {
      dot: 'bg-rose-500',
      badge:
        'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:border-rose-400/30 dark:bg-rose-500/15 dark:text-rose-300',
      tag: '米级 · 无差分信号',
    };
  }
  return null;
}

export function TroubleshootPage() {
  const { state, selectedWeek, incrementTroubleshoot, addStuckItem } = useApp();
  const [subTab, setSubTab] = useState<SubTab>('knowledge');
  const [langMode, setLangMode] = useState<LangMode>('bilingual');
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);

  // 排障演练状态
  const [activeCaseId, setActiveCaseId] = useState<string | null>(null);
  const [history, setHistory] = useState<StepHistoryEntry[]>([]);
  const [hasCreditedRun, setHasCreditedRun] = useState(false);
  const [savedKeys, setSavedKeys] = useState<Record<string, boolean>>({});
  const [revealZhHintInEn, setRevealZhHintInEn] = useState(false);

  const activeCase = useMemo(
    () => TROUBLESHOOT_CASES.find((c) => c.id === activeCaseId) ?? null,
    [activeCaseId]
  );

  const currentEntry = history[history.length - 1];
  const currentNode: TroubleshootNode | null =
    activeCase && currentEntry
      ? activeCase.nodes[currentEntry.nodeId] ?? null
      : null;

  // 上一步选择的选项（用于判断是否为非最佳支路，给予温和纠正提示）
  const previousEntry =
    history.length >= 2 ? history[history.length - 2] : undefined;
  const previousChoice: TroubleshootOption | undefined =
    previousEntry?.chosenOption;
  const previousNodeHasBestPractice = Boolean(
    activeCase &&
      previousEntry &&
      activeCase.nodes[previousEntry.nodeId]?.options?.some(
        (o) => o.isBestPractice === true
      )
  );
  const isPreviousNonBestPractice = Boolean(
    previousChoice &&
      (previousChoice.isBestPractice === false ||
        (previousNodeHasBestPractice && !previousChoice.isBestPractice))
  );

  const completedCaseTypes = useMemo(
    () =>
      TROUBLESHOOT_CASES.filter(
        (c) => (state.troubleshootCompletions[c.id] ?? 0) > 0
      ).length,
    [state.troubleshootCompletions]
  );

  const handleSpeak = (key: string, text: string) => {
    if (!text.trim()) return;
    if (speakingKey === key) {
      stopSpeaking();
      setSpeakingKey(null);
      return;
    }
    setSpeakingKey(key);
    speakText(text, {
      accent: state.speech.accent,
      rate: state.speech.rate,
      engine: state.speech.engine,
      onEnd: () => setSpeakingKey((cur) => (cur === key ? null : cur)),
      onError: () => setSpeakingKey((cur) => (cur === key ? null : cur)),
    });
  };

  const startCase = (targetCase: TroubleshootCase) => {
    stopSpeaking();
    setSpeakingKey(null);
    setActiveCaseId(targetCase.id);
    setHistory([{ nodeId: targetCase.startNodeId }]);
    setHasCreditedRun(false);
    setRevealZhHintInEn(false);
  };

  const handleSelectOption = (option: TroubleshootOption) => {
    if (!activeCase || !currentNode) return;
    const nextNode = activeCase.nodes[option.nextNodeId];
    if (!nextNode) return;

    stopSpeaking();
    setSpeakingKey(null);
    setRevealZhHintInEn(false);

    setHistory((prev) => {
      const updated = [...prev];
      updated[updated.length - 1] = {
        ...updated[updated.length - 1],
        chosenOption: option,
      };
      updated.push({ nodeId: option.nextNodeId });
      return updated;
    });

    const isTerminal =
      Boolean(nextNode.isResolution) ||
      !nextNode.options ||
      nextNode.options.length === 0;
    if (isTerminal && !hasCreditedRun) {
      setHasCreditedRun(true);
      incrementTroubleshoot(activeCase.id);
    }
  };

  const handleStepBack = () => {
    if (history.length <= 1) return;
    stopSpeaking();
    setSpeakingKey(null);
    setRevealZhHintInEn(false);
    setHistory((prev) => {
      const sliced = prev.slice(0, -1);
      if (sliced.length > 0) {
        sliced[sliced.length - 1] = {
          nodeId: sliced[sliced.length - 1].nodeId,
        };
      }
      return sliced;
    });
  };

  const handleRestartCase = () => {
    if (!activeCase) return;
    startCase(activeCase);
  };

  const handleNextCase = () => {
    if (!activeCase || TROUBLESHOOT_CASES.length === 0) return;
    const idx = TROUBLESHOOT_CASES.findIndex((c) => c.id === activeCase.id);
    const nextCase = TROUBLESHOOT_CASES[(idx + 1) % TROUBLESHOOT_CASES.length];
    startCase(nextCase);
  };

  const handleSaveToStuck = (key: string, zh: string, en: string) => {
    if (savedKeys[key] || !en.trim()) return;
    addStuckItem({
      zh: zh || en,
      spokenEn: en,
      emailEn: en,
      week: selectedWeek,
    });
    setSavedKeys((prev) => ({ ...prev, [key]: true }));
  };

  const showZh = langMode === 'bilingual' || langMode === 'zh';
  const showEn = langMode === 'bilingual' || langMode === 'en';

  return (
    <div className="space-y-5">
      {/* 页面头部与 2 大子 Tab */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-900 sm:text-2xl dark:text-zinc-50">
            农机原理 & 交互式排障
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            看懂 RTK 自动驾驶系统链路，用英文逻辑一步步排查 6 类高频现场故障
          </p>
        </div>

        {/* 2 个子 Tab 切换 */}
        <div className="inline-flex rounded-xl border border-zinc-200 bg-zinc-100/80 p-1 dark:border-zinc-800 dark:bg-zinc-900">
          <button
            type="button"
            onClick={() => setSubTab('knowledge')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
              subTab === 'knowledge'
                ? 'bg-white text-emerald-700 shadow-xs dark:bg-zinc-800 dark:text-emerald-400'
                : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            <Cpu className="h-4 w-4" />
            系统原理与核心知识
          </button>
          <button
            type="button"
            onClick={() => setSubTab('simulator')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
              subTab === 'simulator'
                ? 'bg-white text-emerald-700 shadow-xs dark:bg-zinc-800 dark:text-emerald-400'
                : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            <GitBranch className="h-4 w-4" />
            交互式排障演练器
            <span className="ml-0.5 rounded-full bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
              {completedCaseTypes}/{TROUBLESHOOT_CASES.length}
            </span>
          </button>
        </div>
      </div>

      {/* 子 Tab 1：系统原理与核心知识 */}
      {subTab === 'knowledge' && (
        <div className="space-y-6">
          <SystemDiagram />

          {/* 6 大核心知识点速查 */}
          <section className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                  6 大农机核心知识点速查
                </h2>
              </div>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                点击任意英文术语即可一键 TTS 朗读
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {KNOWLEDGE_CARDS.map((card, cardIdx) => {
                const isRtkCard =
                  /rtk/i.test(card.id) ||
                  /rtk/i.test(card.titleEn) ||
                  card.titleZh.includes('三种解');
                return (
                  <article
                    key={card.id}
                    className={`flex flex-col rounded-2xl border bg-white p-5 shadow-xs transition dark:bg-zinc-900/70 ${
                      isRtkCard
                        ? 'border-emerald-500/35 ring-1 ring-emerald-500/10 dark:border-emerald-400/30'
                        : 'border-zinc-200 dark:border-zinc-800'
                    }`}
                  >
                    <div className="mb-3 flex items-start justify-between gap-3">
                      <div>
                        <div className="mb-1 flex items-center gap-2">
                          <span className="rounded-md bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                            0{cardIdx + 1}
                          </span>
                          <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-50">
                            {card.titleZh}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleSpeak(`kcard-${card.id}`, card.titleEn)
                          }
                          className="group inline-flex items-center gap-1.5 text-left text-xs font-medium text-emerald-700 transition hover:text-emerald-600 dark:text-emerald-400 dark:hover:text-emerald-300"
                          title="点击朗读英文标题"
                        >
                          {speakingKey === `kcard-${card.id}` ? (
                            <Square className="h-3 w-3 shrink-0 fill-current" />
                          ) : (
                            <Volume2 className="h-3 w-3 shrink-0 opacity-80 group-hover:opacity-100" />
                          )}
                          <span>{card.titleEn}</span>
                        </button>
                      </div>
                    </div>

                    <p className="mb-3.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                      {card.summaryZh}
                    </p>

                    <div className="mt-auto space-y-2">
                      {card.bullets.map((bullet, bIdx) => {
                        const rtkStyle = getRtkBadgeStyle(card, bullet);
                        const termKey = `kterm-${card.id}-${bIdx}`;
                        const isSpeaking = speakingKey === termKey;

                        return (
                          <div
                            key={bIdx}
                            className={`rounded-xl border p-3 transition ${
                              rtkStyle
                                ? rtkStyle.badge
                                : 'border-zinc-100 bg-zinc-50/80 dark:border-zinc-800 dark:bg-zinc-950/45'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                {rtkStyle && (
                                  <span
                                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${rtkStyle.dot}`}
                                  />
                                )}
                                <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                                  {bullet.label}
                                </span>
                                {rtkStyle && (
                                  <span className="rounded-full bg-white/70 px-2 py-0.5 text-[10px] font-semibold dark:bg-zinc-900/70">
                                    {rtkStyle.tag}
                                  </span>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={() =>
                                  handleSpeak(termKey, bullet.enTerm)
                                }
                                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-mono text-[11px] font-medium transition ${
                                  isSpeaking
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-white text-emerald-700 shadow-2xs ring-1 ring-zinc-200 hover:ring-emerald-400 dark:bg-zinc-900 dark:text-emerald-300 dark:ring-zinc-700 dark:hover:ring-emerald-500'
                                }`}
                                title={`朗读 ${bullet.enTerm}`}
                              >
                                {isSpeaking ? (
                                  <Square className="h-3 w-3 fill-current" />
                                ) : (
                                  <Volume2 className="h-3 w-3" />
                                )}
                                <span>{bullet.enTerm}</span>
                              </button>
                            </div>
                            <p className="mt-1.5 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
                              {bullet.descZh}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* 子 Tab 2：交互式排障演练器 */}
      {subTab === 'simulator' && (
        <div className="space-y-5">
          {/* 语言模式切换条 + 总进度 */}
          <div className="flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800 dark:bg-zinc-900/70">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                演练语言模式：
              </span>
              <div className="inline-flex rounded-xl bg-zinc-100 p-1 dark:bg-zinc-800">
                {(
                  [
                    { id: 'bilingual', label: '双语对照' },
                    { id: 'en', label: '纯英文（模拟实战）' },
                    { id: 'zh', label: '纯中文' },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => {
                      setLangMode(mode.id);
                      setRevealZhHintInEn(false);
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      langMode === mode.id
                        ? 'bg-emerald-600 text-white shadow-xs dark:bg-emerald-500 dark:text-zinc-950'
                        : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-zinc-100'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              <span>
                已覆盖{' '}
                <strong className="text-zinc-900 dark:text-zinc-100">
                  {completedCaseTypes} / {TROUBLESHOOT_CASES.length}
                </strong>{' '}
                类高频故障
              </span>
            </div>
          </div>

          {/* 案例选择列表视图 */}
          {!activeCase ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {TROUBLESHOOT_CASES.map((item, idx) => {
                const count = state.troubleshootCompletions[item.id] ?? 0;
                const diff = DIFFICULTY_META[item.difficulty];
                return (
                  <div
                    key={item.id}
                    className="group flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs transition hover:border-emerald-400 hover:shadow-sm dark:border-zinc-800 dark:bg-zinc-900/70 dark:hover:border-emerald-500/70"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${diff.className}`}
                        >
                          {diff.label}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium ${
                            count > 0
                              ? 'bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300'
                              : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'
                          }`}
                        >
                          {count > 0 ? (
                            <>
                              <CheckCircle2 className="h-3 w-3" />
                              已演练 {count} 次
                            </>
                          ) : (
                            '待演练'
                          )}
                        </span>
                      </div>

                      <div>
                        <div className="font-mono text-[11px] font-semibold text-zinc-400">
                          CASE 0{idx + 1}
                        </div>
                        {showZh && (
                          <h3 className="mt-0.5 text-base font-bold text-zinc-900 dark:text-zinc-50">
                            {item.titleZh}
                          </h3>
                        )}
                        {showEn && (
                          <p
                            className={`${
                              showZh
                                ? 'mt-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400'
                                : 'mt-0.5 text-base font-bold text-zinc-900 dark:text-zinc-50'
                            }`}
                          >
                            {item.titleEn}
                          </p>
                        )}
                      </div>

                      <div className="space-y-1 rounded-xl bg-zinc-50 p-3 text-xs leading-relaxed dark:bg-zinc-950/50">
                        <div className="font-semibold text-zinc-500 dark:text-zinc-400">
                          客户报障现象：
                        </div>
                        {showZh && (
                          <p className="text-zinc-700 dark:text-zinc-300">
                            {item.symptomZh}
                          </p>
                        )}
                        {showEn && (
                          <p className="text-zinc-600 dark:text-zinc-400">
                            {item.symptomEn}
                          </p>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => startCase(item)}
                      className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-500 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
                    >
                      {count > 0 ? '再次演练排查' : '开始分支演练'}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            /* 单个故障分支演练舞台 */
            <div className="space-y-4">
              {/* 顶部案例控制栏 */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    stopSpeaking();
                    setSpeakingKey(null);
                    setActiveCaseId(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  返回 6 大故障列表
                </button>

                <div className="flex items-center gap-2">
                  {history.length > 1 && (
                    <button
                      type="button"
                      onClick={handleStepBack}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
                    >
                      <Undo2 className="h-3.5 w-3.5" />
                      回退上一步
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleRestartCase}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    重来本案例
                  </button>
                </div>
              </div>

              {/* 客户报障现象摘要横幅 */}
              <div className="rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5 dark:border-zinc-800 dark:bg-zinc-900/70">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                          DIFFICULTY_META[activeCase.difficulty].className
                        }`}
                      >
                        {DIFFICULTY_META[activeCase.difficulty].label}
                      </span>
                      <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                        步骤 {history.length} · 已完成{' '}
                        {state.troubleshootCompletions[activeCase.id] ?? 0} 次
                      </span>
                    </div>
                    <h2 className="text-base font-bold text-zinc-900 sm:text-lg dark:text-zinc-50">
                      {showZh ? activeCase.titleZh : activeCase.titleEn}
                      {langMode === 'bilingual' && (
                        <span className="ml-2 text-sm font-medium text-emerald-700 dark:text-emerald-400">
                          {activeCase.titleEn}
                        </span>
                      )}
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      handleSpeak(
                        `symptom-${activeCase.id}`,
                        activeCase.symptomEn
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-700 transition hover:border-emerald-400 hover:text-emerald-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                  >
                    {speakingKey === `symptom-${activeCase.id}` ? (
                      <Square className="h-3.5 w-3.5 fill-current" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5" />
                    )}
                    听客户报障
                  </button>
                </div>

                <div className="mt-3 rounded-xl bg-zinc-50 p-3 text-sm dark:bg-zinc-950/60">
                  {showEn && (
                    <p className="font-medium text-zinc-800 dark:text-zinc-200">
                      “{activeCase.symptomEn}”
                    </p>
                  )}
                  {showZh && (
                    <p
                      className={
                        showEn
                          ? 'mt-1 text-xs text-zinc-500 dark:text-zinc-400'
                          : 'font-medium text-zinc-800 dark:text-zinc-200'
                      }
                    >
                      客户现象：{activeCase.symptomZh}
                    </p>
                  )}
                </div>
              </div>

              {/* 已走排查路径面包屑 */}
              {history.length > 1 && (
                <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50/70 p-3.5 dark:border-zinc-800 dark:bg-zinc-900/40">
                  <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                    已执行排查记录
                  </div>
                  <ol className="space-y-1.5">
                    {history.slice(0, -1).map((entry, idx) => (
                      <li
                        key={`${entry.nodeId}-${idx}`}
                        className="flex items-start gap-2 text-xs text-zinc-600 dark:text-zinc-400"
                      >
                        <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                          {idx + 1}
                        </span>
                        <div className="flex-1">
                          <span>
                            {showEn && entry.chosenOption?.labelEn}
                            {langMode === 'bilingual' && ' · '}
                            {showZh && entry.chosenOption?.labelZh}
                          </span>
                          {entry.chosenOption &&
                            activeCase.nodes[entry.nodeId]?.options?.some(
                              (o) => o.isBestPractice === true
                            ) &&
                            !entry.chosenOption.isBestPractice && (
                              <span className="ml-1.5 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                                非首选支路
                              </span>
                            )}
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {/* 当前排障节点主卡片 */}
              {currentNode && (
                <div className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900/80">
                  {/* 非最佳支路温和提示 */}
                  {isPreviousNonBestPractice && (
                    <div className="flex flex-col gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-900 sm:flex-row sm:items-center sm:justify-between dark:border-amber-400/30 dark:bg-amber-500/12 dark:text-amber-200">
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                        <div>
                          <span className="font-semibold">
                            支路温和提醒：
                          </span>
                          刚才选择的排查顺序并非现场最优先路径（通常先查成本最低、概率最高的项）。你可以继续往下走观察反馈，或点击回退尝试最佳排查顺序。
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleStepBack}
                        className="shrink-0 self-start rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-500 sm:self-center"
                      >
                        回退重选
                      </button>
                    </div>
                  )}

                  {/* 模拟客户回复气泡 */}
                  {(currentNode.customerReplyEn ||
                    currentNode.customerReplyZh) && (
                    <div className="rounded-xl border border-sky-500/25 bg-sky-500/8 p-4 dark:border-sky-400/25 dark:bg-sky-500/10">
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 dark:text-sky-300">
                          <MessageSquare className="h-3.5 w-3.5" />
                          现场经销商 / 客户反馈
                        </span>
                        {currentNode.customerReplyEn && (
                          <button
                            type="button"
                            onClick={() =>
                              handleSpeak(
                                `reply-${activeCase.id}-${currentNode.id}`,
                                currentNode.customerReplyEn ?? ''
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-lg bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-sky-700 transition hover:bg-white dark:bg-zinc-900/70 dark:text-sky-300"
                          >
                            {speakingKey ===
                            `reply-${activeCase.id}-${currentNode.id}` ? (
                              <Square className="h-3 w-3 fill-current" />
                            ) : (
                              <Volume2 className="h-3 w-3" />
                            )}
                            听客户说
                          </button>
                        )}
                      </div>
                      {showEn && currentNode.customerReplyEn && (
                        <p className="text-sm font-medium leading-relaxed text-zinc-900 dark:text-zinc-100">
                          “{currentNode.customerReplyEn}”
                        </p>
                      )}
                      {showZh && currentNode.customerReplyZh && (
                        <p
                          className={
                            showEn
                              ? 'mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400'
                              : 'text-sm font-medium leading-relaxed text-zinc-900 dark:text-zinc-100'
                          }
                        >
                          {currentNode.customerReplyZh}
                        </p>
                      )}
                    </div>
                  )}

                  {/* 当前 FAE 排查提问 */}
                  <div className="space-y-3 rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/50">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        {currentNode.isResolution
                          ? '最终确认话术'
                          : `第 ${history.length} 步 · FAE 现场排查提问`}
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            handleSpeak(
                              `q-${activeCase.id}-${currentNode.id}`,
                              currentNode.questionEn
                            )
                          }
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                            speakingKey ===
                            `q-${activeCase.id}-${currentNode.id}`
                              ? 'bg-emerald-600 text-white'
                              : 'bg-emerald-500/12 text-emerald-700 hover:bg-emerald-500/20 dark:bg-emerald-400/15 dark:text-emerald-300'
                          }`}
                        >
                          {speakingKey ===
                          `q-${activeCase.id}-${currentNode.id}` ? (
                            <>
                              <Square className="h-3 w-3 fill-current" />
                              停止朗读
                            </>
                          ) : (
                            <>
                              <Volume2 className="h-3 w-3" />
                              朗读英文提问
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleSaveToStuck(
                              `stuck-${activeCase.id}-${currentNode.id}`,
                              currentNode.questionZh,
                              currentNode.questionEn
                            )
                          }
                          disabled={
                            savedKeys[
                              `stuck-${activeCase.id}-${currentNode.id}`
                            ]
                          }
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                            savedKeys[
                              `stuck-${activeCase.id}-${currentNode.id}`
                            ]
                              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                              : 'border-zinc-200 bg-white text-zinc-700 hover:border-emerald-400 hover:text-emerald-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300'
                          }`}
                        >
                          {savedKeys[
                            `stuck-${activeCase.id}-${currentNode.id}`
                          ] ? (
                            <>
                              <BookmarkCheck className="h-3.5 w-3.5" />
                              已收入卡壳本
                            </>
                          ) : (
                            <>
                              <BookmarkPlus className="h-3.5 w-3.5" />
                              把这句排障英文收入卡壳本
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {showEn && (
                      <p className="text-base font-semibold leading-relaxed text-zinc-900 dark:text-zinc-50">
                        {currentNode.questionEn}
                      </p>
                    )}
                    {showZh && (
                      <p
                        className={
                          showEn
                            ? 'text-sm leading-relaxed text-zinc-600 dark:text-zinc-400'
                            : 'text-base font-semibold leading-relaxed text-zinc-900 dark:text-zinc-50'
                        }
                      >
                        {currentNode.questionZh}
                      </p>
                    )}
                  </div>

                  {/* FAE 实操提示 hintZh */}
                  {currentNode.hintZh && (
                    <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-3.5 py-2.5 dark:border-emerald-400/20 dark:bg-emerald-500/10">
                      {langMode === 'en' && !revealZhHintInEn ? (
                        <button
                          type="button"
                          onClick={() => setRevealZhHintInEn(true)}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 hover:underline dark:text-emerald-300"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          纯英文实战模式：点击偷看中文 FAE 排查提示
                        </button>
                      ) : (
                        <div className="flex items-start gap-2 text-xs leading-relaxed text-emerald-900 dark:text-emerald-200">
                          <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          <div>
                            <span className="font-semibold">
                              FAE 实操提示：
                            </span>
                            {currentNode.hintZh}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* 分支选项 或 最终根因解决卡片 */}
                  {!currentNode.isResolution &&
                  currentNode.options &&
                  currentNode.options.length > 0 ? (
                    <div className="space-y-2.5 pt-1">
                      <div className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                        选择你的下一步排查动作：
                      </div>
                      <div className="grid grid-cols-1 gap-2.5">
                        {currentNode.options.map((opt, idx) => (
                          <div
                            key={`${opt.nextNodeId}-${idx}`}
                            className="group flex items-stretch gap-2"
                          >
                            <button
                              type="button"
                              onClick={() => handleSelectOption(opt)}
                              className="flex flex-1 items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white px-4 py-3 text-left transition hover:border-emerald-500 hover:bg-emerald-50/40 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:border-emerald-400 dark:hover:bg-emerald-950/30"
                            >
                              <div className="space-y-0.5">
                                {showEn && (
                                  <div className="text-sm font-semibold text-zinc-900 group-hover:text-emerald-800 dark:text-zinc-100 dark:group-hover:text-emerald-300">
                                    {opt.labelEn}
                                  </div>
                                )}
                                {showZh && (
                                  <div
                                    className={
                                      showEn
                                        ? 'text-xs text-zinc-500 dark:text-zinc-400'
                                        : 'text-sm font-semibold text-zinc-900 group-hover:text-emerald-800 dark:text-zinc-100 dark:group-hover:text-emerald-300'
                                    }
                                  >
                                    {opt.labelZh}
                                  </div>
                                )}
                              </div>
                              <ArrowRight className="h-4 w-4 shrink-0 text-zinc-400 transition group-hover:translate-x-0.5 group-hover:text-emerald-600 dark:group-hover:text-emerald-400" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleSpeak(
                                  `opt-${currentNode.id}-${idx}`,
                                  opt.labelEn
                                )
                              }
                              className="inline-flex shrink-0 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-zinc-600 transition hover:border-emerald-400 hover:text-emerald-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                              title="试听该排查步骤英文"
                            >
                              {speakingKey ===
                              `opt-${currentNode.id}-${idx}` ? (
                                <Square className="h-3.5 w-3.5 fill-current" />
                              ) : (
                                <Volume2 className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    /* 最终根因与解决方案达成卡片 */
                    <div className="space-y-4 rounded-2xl border border-emerald-500/40 bg-gradient-to-br from-emerald-500/12 via-emerald-500/5 to-transparent p-5 dark:border-emerald-400/35 dark:from-emerald-500/15">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="inline-flex items-center gap-2 text-sm font-bold text-emerald-700 dark:text-emerald-300">
                          <Sparkles className="h-4 w-4" />
                          定位成功！已记录本次排障演练次数
                        </div>
                        {currentNode.resolutionSummaryEn && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                handleSpeak(
                                  `res-${activeCase.id}-${currentNode.id}`,
                                  currentNode.resolutionSummaryEn ?? ''
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-500"
                            >
                              {speakingKey ===
                              `res-${activeCase.id}-${currentNode.id}` ? (
                                <Square className="h-3 w-3 fill-current" />
                              ) : (
                                <Volume2 className="h-3 w-3" />
                              )}
                              朗读总结
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleSaveToStuck(
                                  `stuck-res-${activeCase.id}-${currentNode.id}`,
                                  currentNode.resolutionSummaryZh ??
                                    activeCase.titleZh,
                                  currentNode.resolutionSummaryEn ?? ''
                                )
                              }
                              disabled={
                                savedKeys[
                                  `stuck-res-${activeCase.id}-${currentNode.id}`
                                ]
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/35 bg-white/80 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-white dark:bg-zinc-900/70 dark:text-emerald-300"
                            >
                              {savedKeys[
                                `stuck-res-${activeCase.id}-${currentNode.id}`
                              ] ? (
                                <>
                                  <BookmarkCheck className="h-3.5 w-3.5" />
                                  已收卡壳本
                                </>
                              ) : (
                                <>
                                  <BookmarkPlus className="h-3.5 w-3.5" />
                                  总结入卡壳本
                                </>
                              )}
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        {currentNode.resolutionSummaryEn && (
                          <p className="text-sm font-semibold leading-relaxed text-zinc-900 dark:text-zinc-50">
                            {currentNode.resolutionSummaryEn}
                          </p>
                        )}
                        {currentNode.resolutionSummaryZh && (
                          <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                            {currentNode.resolutionSummaryZh}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={handleRestartCase}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          重新演练（可换纯英文挑战）
                        </button>
                        <button
                          type="button"
                          onClick={handleNextCase}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
                        >
                          演练下一个故障案例
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default TroubleshootPage;
