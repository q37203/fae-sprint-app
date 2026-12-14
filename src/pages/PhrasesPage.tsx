import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Car,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Handshake,
  Hotel,
  Lightbulb,
  Loader2,
  Mail,
  MessageSquareText,
  Mic,
  Plane,
  RotateCcw,
  Search,
  Settings,
  ShieldAlert,
  Sparkles,
  Tractor,
  Utensils,
  Volume2,
} from 'lucide-react';
import { AudioRecorderInline } from '../components/AudioRecorderInline';
import { useApp } from '../context/AppContext';
import {
  buildEmailPolishPrompt,
  EMAIL_TEMPLATES,
  EXTERNAL_AI_LINKS,
  PHRASE_SCENARIOS,
  TRAVEL_SCENARIOS,
} from '../data';
import { chatCompletion, hasAiKey } from '../lib/aiClient';
import { getTodayStr } from '../lib/schedule';
import { isDue, previewNextInterval } from '../lib/sm2';
import { speakText } from '../lib/speech';
import type { EmailTemplate, Sm2Rating } from '../types';

type SubTab = 'scenarios' | 'emails' | 'travel';

const TRAVEL_ICON_MAP: Record<string, typeof Plane> = {
  Plane,
  Hotel,
  Car,
  Handshake,
  Tractor,
  Utensils,
  ShieldAlert,
};

const SM2_COMPACT_BTNS: { rating: Sm2Rating; label: string; cls: string }[] = [
  { rating: 1, label: '1 忘了', cls: 'hover:border-rose-500/60 hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-300' },
  { rating: 2, label: '2 模糊', cls: 'hover:border-amber-500/60 hover:bg-amber-500/10 hover:text-amber-600 dark:hover:text-amber-300' },
  { rating: 3, label: '3 认识', cls: 'hover:border-emerald-500/60 hover:bg-emerald-500/10 hover:text-emerald-600 dark:hover:text-emerald-300' },
  { rating: 4, label: '4 秒答', cls: 'hover:border-cyan-500/60 hover:bg-cyan-500/10 hover:text-cyan-600 dark:hover:text-cyan-300' },
];

function fillTemplateText(raw: string, values: Record<string, string>): string {
  return raw.replace(/\{\{(\w+)\}\}/g, (_, key: string) => values[key] ?? `{{${key}}}`);
}

function buildDefaultFields(tpl: EmailTemplate): Record<string, string> {
  const map: Record<string, string> = {};
  for (const f of tpl.fields) {
    map[f.key] = f.defaultValue;
  }
  return map;
}

export default function PhrasesPage() {
  const { state, setSettingsOpen, ratePhrase } = useApp();
  const todayStr = useMemo(() => getTodayStr(), []);
  const [subTab, setSubTab] = useState<SubTab>('scenarios');

  // --- Tab 1: 20 场景话术状态 ---
  const [reciteMask, setReciteMask] = useState(false);
  const [revealedLines, setRevealedLines] = useState<Record<string, boolean>>({});
  const [recorderLineId, setRecorderLineId] = useState<string | null>(null);
  const [weekFilter, setWeekFilter] = useState<number | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [phraseSearch, setPhraseSearch] = useState('');
  const [collapsedScenarios, setCollapsedScenarios] = useState<Record<number, boolean>>({});

  // --- Tab 2: 3 大邮件模板状态 ---
  const [selectedTplId, setSelectedTplId] = useState<string>(EMAIL_TEMPLATES[0]?.id ?? '');
  const selectedTemplate = useMemo(
    () => EMAIL_TEMPLATES.find((t) => t.id === selectedTplId) ?? EMAIL_TEMPLATES[0],
    [selectedTplId],
  );
  const [fieldValues, setFieldValues] = useState<Record<string, string>>(() =>
    selectedTemplate ? buildDefaultFields(selectedTemplate) : {},
  );
  const [editedSubject, setEditedSubject] = useState('');
  const [editedBody, setEditedBody] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // AI 写/润色邮件区
  const [zhPoints, setZhPoints] = useState('');
  const [polishCaseId, setPolishCaseId] = useState('');
  const [aiPolishing, setAiPolishing] = useState(false);
  const [aiPolishResult, setAiPolishResult] = useState('');
  const [aiPolishError, setAiPolishError] = useState<string | null>(null);

  // --- Tab 3: 出差生存英语搜索 ---
  const [travelSearch, setTravelSearch] = useState('');

  // 切换邮件模板时重置字段
  useEffect(() => {
    if (!selectedTemplate) return;
    const defaults = buildDefaultFields(selectedTemplate);
    setFieldValues(defaults);
    setEditedSubject(fillTemplateText(selectedTemplate.subject, defaults));
    setEditedBody(fillTemplateText(selectedTemplate.body, defaults));
  }, [selectedTemplate]);

  const handleFieldChange = (key: string, value: string) => {
    if (!selectedTemplate) return;
    const next = { ...fieldValues, [key]: value };
    setFieldValues(next);
    setEditedSubject(fillTemplateText(selectedTemplate.subject, next));
    setEditedBody(fillTemplateText(selectedTemplate.body, next));
  };

  const handleResetTemplateFields = () => {
    if (!selectedTemplate) return;
    const defaults = buildDefaultFields(selectedTemplate);
    setFieldValues(defaults);
    setEditedSubject(fillTemplateText(selectedTemplate.subject, defaults));
    setEditedBody(fillTemplateText(selectedTemplate.body, defaults));
  };

  const copyText = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1800);
    } catch {
      // 剪贴板不可用时的兼容降级
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    }
  };

  const speakLine = (text: string, rateOverride?: number) => {
    speakText(text, {
      accent: state.speech.accent,
      rate: rateOverride ?? state.speech.rate,
      engine: state.speech.engine,
    });
  };

  // 话术分类与统计
  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const s of PHRASE_SCENARIOS) set.add(s.category);
    return Array.from(set);
  }, []);

  const phraseStats = useMemo(() => {
    let total = 0;
    let learned = 0;
    let due = 0;
    for (const s of PHRASE_SCENARIOS) {
      for (const l of s.lines) {
        total += 1;
        const st = state.sm2Phrases[l.id];
        if (st && st.repetitions >= 1) learned += 1;
        if (isDue(st, todayStr)) due += 1;
      }
    }
    return { total, learned, due };
  }, [state.sm2Phrases, todayStr]);

  const filteredScenarios = useMemo(() => {
    const q = phraseSearch.trim().toLowerCase();
    return PHRASE_SCENARIOS.filter((s) => {
      if (weekFilter !== 'all' && s.week !== weekFilter) return false;
      if (categoryFilter !== 'all' && s.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        s.titleZh.toLowerCase().includes(q) ||
        s.titleEn.toLowerCase().includes(q) ||
        s.lines.some(
          (l) => l.en.toLowerCase().includes(q) || l.zh.toLowerCase().includes(q),
        )
      );
    });
  }, [weekFilter, categoryFilter, phraseSearch]);

  const filteredTravel = useMemo(() => {
    const q = travelSearch.trim().toLowerCase();
    if (!q) return TRAVEL_SCENARIOS;
    return TRAVEL_SCENARIOS.map((sc) => ({
      ...sc,
      lines: sc.lines.filter(
        (l) =>
          sc.titleZh.toLowerCase().includes(q) ||
          l.en.toLowerCase().includes(q) ||
          l.zh.toLowerCase().includes(q),
      ),
    })).filter((sc) => sc.lines.length > 0);
  }, [travelSearch]);

  const aiEnabled = hasAiKey(state.ai);

  const handleAiPolishEmail = async () => {
    const points = zhPoints.trim();
    if (!points) {
      setAiPolishError('请先输入想告诉客户的中文要点（例如问题现状、排查结论、下一步安排）。');
      return;
    }
    setAiPolishError(null);
    setAiPolishing(true);
    try {
      const prompt = buildEmailPolishPrompt(points, polishCaseId.trim() || undefined);
      const reply = await chatCompletion(state.ai, [
        {
          role: 'system',
          content:
            'You are a senior overseas agricultural machinery FAE technical support engineer. Write clear, polite, concise, engineering-accurate English emails to dealers.',
        },
        { role: 'user', content: prompt },
      ]);
      setAiPolishResult(reply);
    } catch (err) {
      setAiPolishError(
        err instanceof Error ? err.message : 'AI 生成失败，请检查设置中的 API 配置。',
      );
    } finally {
      setAiPolishing(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* 顶部子 Tab 栏 */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5 dark:border-zinc-800 dark:bg-zinc-900/90">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="flex items-center gap-2 text-lg font-bold text-zinc-900 dark:text-zinc-50">
              <MessageSquareText className="h-5 w-5 text-emerald-500" />
              <span>话术实战 · 技术邮件 · 出差生存英语</span>
            </h1>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              20 个电话/现场高频话术（支持背诵遮罩与跟读录音）、3 套可填表邮件模板与 7 大出差场景
            </p>
          </div>

          <div className="grid w-full grid-cols-3 rounded-xl border border-zinc-200 bg-zinc-100/80 p-1 sm:inline-flex sm:w-auto sm:shrink-0 dark:border-zinc-700 dark:bg-zinc-950">
            <button
              type="button"
              onClick={() => setSubTab('scenarios')}
              className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-1.5 text-[11px] font-semibold transition sm:px-3 sm:text-xs ${
                subTab === 'scenarios'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <MessageSquareText className="hidden h-3.5 w-3.5 sm:inline" />
              <span>20 场景话术</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('emails')}
              className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-1.5 text-[11px] font-semibold transition sm:px-3 sm:text-xs ${
                subTab === 'emails'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <Mail className="hidden h-3.5 w-3.5 sm:inline" />
              <span>3 大邮件模板</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('travel')}
              className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-1.5 text-[11px] font-semibold transition sm:px-3 sm:text-xs ${
                subTab === 'travel'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <Plane className="hidden h-3.5 w-3.5 sm:inline" />
              <span>7 项出差英语</span>
            </button>
          </div>
        </div>
      </section>

      {/* ==================== TAB 1: 20 场景话术 ==================== */}
      {subTab === 'scenarios' && (
        <div className="space-y-4">
          {/* 话术控制条 */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-4 space-y-3 dark:border-zinc-800 dark:bg-zinc-900/90">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              {/* 学习模式 vs 背诵遮罩模式 */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-xl border border-zinc-200 bg-zinc-100/80 p-0.5 dark:border-zinc-700 dark:bg-zinc-950">
                  <button
                    type="button"
                    onClick={() => {
                      setReciteMask(false);
                      setRevealedLines({});
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      !reciteMask
                        ? 'bg-white text-emerald-700 shadow-xs dark:bg-zinc-800 dark:text-emerald-300'
                        : 'text-zinc-600 dark:text-zinc-400'
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>学习模式</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setReciteMask(true);
                      setRevealedLines({});
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      reciteMask
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'text-zinc-600 dark:text-zinc-400'
                    }`}
                  >
                    <EyeOff className="h-3.5 w-3.5" />
                    <span>背诵遮罩模式</span>
                  </button>
                </div>

                <span className="text-xs text-zinc-500 dark:text-zinc-400">
                  已练 <strong className="font-mono text-emerald-600 dark:text-emerald-400">{phraseStats.learned}/{phraseStats.total}</strong> 句 · 今日到期 <strong className="font-mono text-amber-600 dark:text-amber-400">{phraseStats.due}</strong>
                </span>
              </div>

              {/* 搜索框 */}
              <div className="relative w-full md:w-72">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  value={phraseSearch}
                  onChange={(e) => setPhraseSearch(e.target.value)}
                  placeholder="搜索场景或中英文句子..."
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-1.5 pr-3 pl-8 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>
            </div>

            {/* 周次与分类过滤 */}
            <div className="flex flex-wrap items-center gap-1.5 border-t border-zinc-200/70 pt-2.5 dark:border-zinc-800">
              <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">分类：</span>
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  categoryFilter === 'all'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300'
                }`}
              >
                全部 ({PHRASE_SCENARIOS.length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    categoryFilter === cat
                      ? 'bg-emerald-600 text-white'
                      : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">周次：</span>
              <button
                type="button"
                onClick={() => setWeekFilter('all')}
                className={`rounded-md px-2 py-0.5 font-mono text-xs font-medium transition ${
                  weekFilter === 'all'
                    ? 'bg-zinc-900 text-white dark:bg-emerald-600'
                    : 'border border-zinc-200 bg-white text-zinc-600 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300'
                }`}
              >
                全部周
              </button>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((w) => {
                const count = PHRASE_SCENARIOS.filter((s) => s.week === w).length;
                if (count === 0) return null;
                return (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setWeekFilter(w)}
                    className={`rounded-md px-2 py-0.5 font-mono text-xs font-medium transition ${
                      weekFilter === w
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

          {/* 场景卡片列表 */}
          {filteredScenarios.length === 0 ? (
            <div className="rounded-2xl border border-zinc-200 bg-white py-12 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900">
              当前筛选条件下暂无话术，试试切换周次或清空搜索。
            </div>
          ) : (
            <div className="space-y-4">
              {filteredScenarios.map((scenario) => {
                const isCollapsed = Boolean(collapsedScenarios[scenario.id]);
                return (
                  <article
                    key={scenario.id}
                    className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900/90"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setCollapsedScenarios((prev) => ({
                          ...prev,
                          [scenario.id]: !prev[scenario.id],
                        }))
                      }
                      className="flex w-full items-center justify-between gap-3 border-b border-zinc-200/80 bg-zinc-50/70 px-5 py-3.5 text-left transition hover:bg-zinc-100/70 dark:border-zinc-800 dark:bg-zinc-950/60 dark:hover:bg-zinc-800/40"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-emerald-600 px-2 py-0.5 font-mono text-xs font-bold text-white">
                          #{String(scenario.id).padStart(2, '0')}
                        </span>
                        <span className="rounded-md bg-zinc-200/80 px-2 py-0.5 font-mono text-[11px] font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                          W{scenario.week}
                        </span>
                        <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                          {scenario.category}
                        </span>
                        <h2 className="text-sm font-bold text-zinc-900 sm:text-base dark:text-zinc-50">
                          {scenario.titleZh}
                        </h2>
                        <span className="text-xs text-zinc-500 dark:text-zinc-400">
                          {scenario.titleEn}
                        </span>
                      </div>
                      {isCollapsed ? (
                        <ChevronDown className="h-4 w-4 shrink-0 text-zinc-400" />
                      ) : (
                        <ChevronUp className="h-4 w-4 shrink-0 text-zinc-400" />
                      )}
                    </button>

                    {!isCollapsed && (
                      <div className="p-4 sm:p-5 space-y-3">
                        {scenario.tipZh && (
                          <div className="flex items-start gap-2 rounded-xl border border-amber-500/25 bg-amber-500/8 px-3.5 py-2.5 text-xs leading-relaxed text-amber-800 dark:text-amber-200">
                            <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                            <span>
                              <strong>实战提示：</strong>
                              {scenario.tipZh}
                            </span>
                          </div>
                        )}

                        <div className="space-y-3">
                          {scenario.lines.map((line) => {
                            const sm2 = state.sm2Phrases[line.id];
                            const isHidden = reciteMask && !revealedLines[line.id];
                            const showRecorder = recorderLineId === line.id;

                            return (
                              <div
                                key={line.id}
                                className="rounded-xl border border-zinc-200/90 bg-zinc-50/50 p-3.5 dark:border-zinc-800 dark:bg-zinc-950/60"
                              >
                                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                                  <div className="min-w-0 flex-1 space-y-1.5">
                                    {/* 中文始终可见，背诵模式作为提示 */}
                                    <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                                      {line.zh}
                                    </p>

                                    {isHidden ? (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setRevealedLines((prev) => ({
                                            ...prev,
                                            [line.id]: true,
                                          }))
                                        }
                                        className="inline-flex items-center gap-2 rounded-lg border border-dashed border-emerald-500/50 bg-emerald-500/8 px-3.5 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-500/15 dark:text-emerald-300"
                                      >
                                        <Eye className="h-3.5 w-3.5" />
                                        <span>先试着口述一遍，点击揭晓英文原句</span>
                                      </button>
                                    ) : (
                                      <div className="flex items-start gap-2">
                                        <p className="text-sm leading-relaxed font-semibold text-zinc-900 dark:text-zinc-50">
                                          {line.en}
                                        </p>
                                        {reciteMask && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setRevealedLines((prev) => ({
                                                ...prev,
                                                [line.id]: false,
                                              }))
                                            }
                                            className="shrink-0 rounded px-1.5 py-0.5 text-[11px] text-zinc-400 hover:bg-zinc-200/70 hover:text-zinc-700 dark:hover:bg-zinc-800"
                                          >
                                            遮住
                                          </button>
                                        )}
                                      </div>
                                    )}
                                  </div>

                                  {/* 朗读 + 录音开关 */}
                                  <div className="flex shrink-0 items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => speakLine(line.en)}
                                      className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:border-emerald-500/50 hover:text-emerald-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                                      title="朗读此句"
                                    >
                                      <Volume2 className="h-3.5 w-3.5 text-emerald-500" />
                                      <span>朗读</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setRecorderLineId(showRecorder ? null : line.id)
                                      }
                                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                                        showRecorder
                                          ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                          : 'border-zinc-200 bg-white text-zinc-700 hover:border-emerald-500/50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200'
                                      }`}
                                      title="展开单句跟读录音"
                                    >
                                      <Mic className="h-3.5 w-3.5" />
                                      <span>跟读</span>
                                    </button>
                                  </div>
                                </div>

                                {/* SM-2 熟练度评分条 */}
                                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200/70 pt-2 dark:border-zinc-800/80">
                                  <div className="flex flex-wrap items-center gap-1">
                                    {SM2_COMPACT_BTNS.map((b) => (
                                      <button
                                        key={b.rating}
                                        type="button"
                                        onClick={() => ratePhrase(line.id, b.rating)}
                                        title={`下次复习：${previewNextInterval(sm2, b.rating)}`}
                                        className={`rounded-md border border-zinc-200 bg-white px-2 py-0.5 text-[11px] font-medium text-zinc-600 transition dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 ${b.cls}`}
                                      >
                                        {b.label}
                                      </button>
                                    ))}
                                  </div>

                                  <span className="font-mono text-[11px] text-zinc-400 dark:text-zinc-500">
                                    {sm2 && sm2.repetitions > 0
                                      ? `已练 ${sm2.repetitions} 次 · 间隔 ${sm2.interval} 天${isDue(sm2, todayStr) ? ' · 待复习' : ''}`
                                      : '尚未评分'}
                                  </span>
                                </div>

                                {/* 展开的单句跟读录音 */}
                                {showRecorder && (
                                  <div className="mt-2.5">
                                    <AudioRecorderInline
                                      compact
                                      label="跟读录音回放对比"
                                      defaultTitle={`#${scenario.id} ${scenario.titleZh} (${line.id})`}
                                      week={scenario.week}
                                      tag="phrase"
                                      saveToLibrary
                                    />
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 2: 3 大邮件模板 ==================== */}
      {subTab === 'emails' && selectedTemplate && (
        <div className="space-y-5">
          {/* 模板选择器 */}
          <div className="grid gap-3 md:grid-cols-3">
            {EMAIL_TEMPLATES.map((tpl) => {
              const active = tpl.id === selectedTemplate.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setSelectedTplId(tpl.id)}
                  className={`rounded-2xl border p-4 text-left transition ${
                    active
                      ? 'border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/30'
                      : 'border-zinc-200 bg-white hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                      {tpl.titleZh}
                    </span>
                    {active && (
                      <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                        已选
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                    {tpl.scenarioZh}
                  </p>
                </button>
              );
            })}
          </div>

          {/* 填表 + 实时预览双栏 */}
          <div className="grid gap-5 lg:grid-cols-12">
            {/* 左侧参数表单 */}
            <div className="rounded-2xl border border-zinc-200 bg-white p-5 lg:col-span-5 dark:border-zinc-800 dark:bg-zinc-900/90">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                  填写关键字段（自动替换正文）
                </h2>
                <button
                  type="button"
                  onClick={handleResetTemplateFields}
                  className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-emerald-600 dark:text-zinc-400"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>恢复示例</span>
                </button>
              </div>

              <div className="mt-4 space-y-3">
                {selectedTemplate.fields.map((field) => (
                  <label key={field.key} className="block space-y-1">
                    <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      {field.labelZh}
                      <span className="ml-1.5 font-mono text-[10px] text-zinc-400">
                        {`{{${field.key}}}`}
                      </span>
                    </span>
                    <input
                      type="text"
                      value={fieldValues[field.key] ?? ''}
                      onChange={(e) => handleFieldChange(field.key, e.target.value)}
                      className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                    />
                  </label>
                ))}
              </div>
            </div>

            {/* 右侧实时预览与复制 */}
            <div className="flex flex-col rounded-2xl border border-zinc-200 bg-white p-5 lg:col-span-7 dark:border-zinc-800 dark:bg-zinc-900/90">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                  英文邮件实时预览（可直接二次微调）
                </h2>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => copyText(editedBody, 'email-body')}
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:border-emerald-500/50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
                  >
                    {copiedId === 'email-body' ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                        <span>已复制正文</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>仅复制正文</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(`Subject: ${editedSubject}\n\n${editedBody}`, 'email-all')
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500"
                  >
                    {copiedId === 'email-all' ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>已复制整封邮件</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>一键复制全部</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="mt-3.5 space-y-3 flex-1 flex flex-col">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    邮件主题（Subject）
                  </span>
                  <input
                    type="text"
                    value={editedSubject}
                    onChange={(e) => setEditedSubject(e.target.value)}
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 font-mono text-xs text-zinc-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                  />
                </label>

                <label className="flex flex-1 flex-col space-y-1">
                  <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    邮件正文（Body）
                  </span>
                  <textarea
                    rows={11}
                    value={editedBody}
                    onChange={(e) => setEditedBody(e.target.value)}
                    className="w-full flex-1 rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 font-mono text-xs leading-relaxed text-zinc-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* 中文要点 → AI 写/润色英文邮件 */}
          <section className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/90">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-emerald-500" />
                <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                  中文要点 → AI 写 / 润色英文技术邮件
                </h2>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                  aiEnabled
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                }`}
              >
                {aiEnabled ? '已配置 API Key · 支持直接生成' : '免 Key 模式 · 一键复制 Prompt'}
              </span>
            </div>

            <div className="mt-3.5 grid gap-3 sm:grid-cols-4">
              <label className="block space-y-1 sm:col-span-1">
                <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  Case 号（可选）
                </span>
                <input
                  type="text"
                  value={polishCaseId}
                  onChange={(e) => setPolishCaseId(e.target.value)}
                  placeholder="如 #2027-018"
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 font-mono text-xs text-zinc-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </label>

              <label className="block space-y-1 sm:col-span-3">
                <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  输入你想沟通的中文要点
                </span>
                <textarea
                  rows={3}
                  value={zhPoints}
                  onChange={(e) => setZhPoints(e.target.value)}
                  placeholder="例如：感谢客户发来日志；研发已定位是 NTRIP 端口配置错导致只有 Float 解；请他们把端口改为 8002 并确认天线周围无遮挡；若还有问题我们明天北京时间下午三点远程看。"
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-xs leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </label>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              {aiEnabled && (
                <button
                  type="button"
                  disabled={aiPolishing}
                  onClick={handleAiPolishEmail}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-60"
                >
                  {aiPolishing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  <span>{aiPolishing ? 'AI 撰写中...' : 'AI 直接生成英文邮件'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  copyText(
                    buildEmailPolishPrompt(
                      zhPoints.trim() || '（请在此补充中文要点）',
                      polishCaseId.trim() || undefined,
                    ),
                    'email-prompt',
                  )
                }
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  aiEnabled
                    ? 'border border-zinc-300 bg-white text-zinc-700 hover:border-emerald-500/50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200'
                    : 'bg-emerald-600 text-white hover:bg-emerald-500'
                }`}
              >
                {copiedId === 'email-prompt' ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>已复制润色 Prompt</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>免 Key 一键复制润色 Prompt</span>
                  </>
                )}
              </button>

              {!aiEnabled && (
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 px-3 py-2 text-xs font-medium text-zinc-600 hover:border-emerald-500/50 hover:text-emerald-600 dark:border-zinc-700 dark:text-zinc-300"
                >
                  <Settings className="h-3.5 w-3.5" />
                  <span>配置 API Key 直出</span>
                </button>
              )}

              {/* 外部 AI 快捷链接 */}
              <div className="flex flex-wrap items-center gap-1.5 sm:ml-auto">
                {EXTERNAL_AI_LINKS.map((link) => (
                  <a
                    key={link.name}
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] font-medium text-zinc-600 transition hover:border-emerald-500/50 hover:text-emerald-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400 dark:hover:text-emerald-300"
                    title={link.noteZh}
                  >
                    <span>{link.name}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ))}
              </div>
            </div>

            {aiPolishError && (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{aiPolishError}</span>
              </div>
            )}

            {aiPolishResult && (
              <div className="mt-4 rounded-xl border border-emerald-500/30 bg-zinc-50 p-4 dark:bg-zinc-950">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    AI 生成结果
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(aiPolishResult, 'ai-email-result')}
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                  >
                    {copiedId === 'ai-email-result' ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                        <span>已复制</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>复制结果</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="mt-2.5 whitespace-pre-wrap font-mono text-xs leading-relaxed text-zinc-800 dark:text-zinc-100">
                  {aiPolishResult}
                </pre>
              </div>
            )}
          </section>
        </div>
      )}

      {/* ==================== TAB 3: 7 项出差生存英语 ==================== */}
      {subTab === 'travel' && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800 dark:bg-zinc-900/90">
            <div className="text-xs text-zinc-600 dark:text-zinc-400">
              全部 7 大出差高频场景均已内置离线缓存，飞机落地无网也能随时点开看并朗读。
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={travelSearch}
                onChange={(e) => setTravelSearch(e.target.value)}
                placeholder="搜索入境、酒店、农机现场、餐馆..."
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-1.5 pr-3 pl-8 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {filteredTravel.map((sc) => {
              const IconComp = TRAVEL_ICON_MAP[sc.icon] ?? Compass;
              return (
                <section
                  key={sc.id}
                  className="rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5 dark:border-zinc-800 dark:bg-zinc-900/90"
                >
                  <div className="flex items-center gap-2.5 border-b border-zinc-200/80 pb-3 dark:border-zinc-800">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                      <IconComp className="h-4 w-4" />
                    </div>
                    <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                      {sc.titleZh}
                    </h2>
                    <span className="ml-auto font-mono text-[11px] text-zinc-400">
                      {sc.lines.length} 句
                    </span>
                  </div>

                  <div className="mt-3 divide-y divide-zinc-200/70 dark:divide-zinc-800/80">
                    {sc.lines.map((line, i) => {
                      const lineKey = `${sc.id}-${i}`;
                      return (
                        <div
                          key={lineKey}
                          className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                              {line.en}
                            </p>
                            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                              {line.zh}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => speakLine(line.en)}
                              className="rounded-lg border border-zinc-200 p-1.5 text-zinc-600 transition hover:border-emerald-500/50 hover:text-emerald-600 dark:border-zinc-700 dark:text-zinc-300"
                              title="朗读"
                              aria-label={`朗读 ${line.en}`}
                            >
                              <Volume2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => copyText(line.en, lineKey)}
                              className="rounded-lg border border-zinc-200 p-1.5 text-zinc-500 transition hover:border-emerald-500/50 hover:text-emerald-600 dark:border-zinc-700 dark:text-zinc-400"
                              title="复制英文"
                              aria-label="复制英文句子"
                            >
                              {copiedId === lineKey ? (
                                <Check className="h-3.5 w-3.5 text-emerald-500" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
