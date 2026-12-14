import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  CloudDownload,
  CloudUpload,
  Compass,
  Cpu,
  Database,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Minus,
  Monitor,
  Moon,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sun,
  Upload,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AI_PRESETS, testAiConnection } from '../lib/aiClient';
import { testGitSyncConnection } from '../lib/gitSync';
import { getDayInWeek, getWeekForDay } from '../lib/schedule';
import { speakText, stopSpeaking } from '../lib/speech';
import { exportStateJson, parseAndValidateImport } from '../lib/storage';
import type { AccentType, AiConfig, SpeechEngine, ThemeMode } from '../types';

const THEME_OPTIONS: { value: ThemeMode; label: string; desc: string; Icon: typeof Monitor }[] = [
  { value: 'system', label: '跟随系统', desc: '自动切换', Icon: Monitor },
  { value: 'dark', label: '暗色护眼', desc: '夜间推荐', Icon: Moon },
  { value: 'light', label: '浅色户外', desc: '日光高对比', Icon: Sun },
];

const ENGINE_OPTIONS: { value: SpeechEngine; label: string; desc: string }[] = [
  { value: 'auto', label: '自动', desc: '在线优先·推荐手机' },
  { value: 'online', label: '仅在线发音', desc: '云端清晰人声' },
  { value: 'system', label: '仅系统本地', desc: '完全离线兜底' },
];

const ACCENT_OPTIONS: { value: AccentType; label: string; tag: string }[] = [
  { value: 'en-US', label: '美式英语', tag: 'US' },
  { value: 'en-GB', label: '英式英语', tag: 'UK' },
  { value: 'en-AU', label: '澳式英语', tag: 'AU' },
];

const RATE_OPTIONS = [0.75, 0.95, 1.0, 1.15];

const PROVIDER_KEYS: AiConfig['provider'][] = [
  'deepseek',
  'openai',
  'siliconflow',
  'qwen',
  'moonshot',
  'custom',
];

function formatSyncTime(iso?: string): string {
  if (!iso) return '尚未同步';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '已同步';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export function SettingsDrawer() {
  const {
    state,
    settingsOpen,
    setSettingsOpen,
    updateTheme,
    setCurrentPlanDay,
    updateSpeech,
    updateAi,
    updateGitSync,
    syncStatus,
    syncMessage,
    syncPushToGit,
    syncPullFromGit,
    importAppState,
    resetAppState,
  } = useApp();

  const [showAiKey, setShowAiKey] = useState(false);
  const [showGitToken, setShowGitToken] = useState(false);
  const [testingAi, setTestingAi] = useState(false);
  const [aiTestResult, setAiTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [gitBusy, setGitBusy] = useState<'test' | 'push' | 'pull' | null>(null);
  const [gitFeedback, setGitFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [backupFeedback, setBackupFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [speakingPreview, setSpeakingPreview] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!settingsOpen) {
      setConfirmReset(false);
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSettingsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [settingsOpen, setSettingsOpen]);

  if (!settingsOpen) return null;

  const currentDay = state.schedule.currentDay;
  const totalDays = state.schedule.totalDays || 56;
  const currentWeek = getWeekForDay(currentDay);
  const dayInWeek = getDayInWeek(currentDay);

  const handleProviderChange = (provider: AiConfig['provider']) => {
    setAiTestResult(null);
    const preset = AI_PRESETS[provider];
    if (provider === 'custom') {
      updateAi({ provider });
    } else if (preset) {
      updateAi({
        provider,
        baseUrl: preset.baseUrl,
        model: preset.defaultModel,
      });
    }
  };

  const handleTestAiConnection = async () => {
    setTestingAi(true);
    setAiTestResult(null);
    try {
      const res = await testAiConnection(state.ai);
      setAiTestResult(res);
    } catch (err) {
      setAiTestResult({
        ok: false,
        message: err instanceof Error ? err.message : '连接测试失败，请检查配置。',
      });
    } finally {
      setTestingAi(false);
    }
  };

  const handleTestGitConnection = async () => {
    setGitBusy('test');
    setGitFeedback(null);
    try {
      const res = await testGitSyncConnection(state.gitSync);
      setGitFeedback(res);
    } catch (err) {
      setGitFeedback({
        ok: false,
        message: err instanceof Error ? err.message : 'GitHub 仓库连接测试失败。',
      });
    } finally {
      setGitBusy(null);
    }
  };

  const handlePushGit = async () => {
    setGitBusy('push');
    setGitFeedback(null);
    try {
      const res = await syncPushToGit();
      setGitFeedback(res);
    } catch (err) {
      setGitFeedback({
        ok: false,
        message: err instanceof Error ? err.message : '保存到 Git 失败。',
      });
    } finally {
      setGitBusy(null);
    }
  };

  const handlePullGit = async () => {
    setGitBusy('pull');
    setGitFeedback(null);
    try {
      const res = await syncPullFromGit(true);
      setGitFeedback(res);
    } catch (err) {
      setGitFeedback({
        ok: false,
        message: err instanceof Error ? err.message : '从 Git 拉取失败。',
      });
    } finally {
      setGitBusy(null);
    }
  };

  const handleSpeakPreview = () => {
    if (speakingPreview) {
      stopSpeaking();
      setSpeakingPreview(false);
      return;
    }
    setSpeakingPreview(true);
    speakText(
      'Good morning. Could you check if the RTK status shows Fix, Float, or Single on the display?',
      {
        accent: state.speech.accent,
        rate: state.speech.rate,
        engine: state.speech.engine,
        onEnd: () => setSpeakingPreview(false),
        onError: () => setSpeakingPreview(false),
      },
    );
  };

  const handleExportJson = () => {
    try {
      const json = exportStateJson(state);
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `fae-sprint-day${currentDay}-backup.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setBackupFeedback({ ok: true, text: '已导出 JSON 备份文件，建议同步保存或配合上方 Git 云同步。' });
    } catch {
      setBackupFeedback({ ok: false, text: '导出失败，请重试。' });
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseAndValidateImport(text);
      importAppState(parsed);
      setBackupFeedback({ ok: true, text: `已成功导入「${file.name}」，所有学习进度已恢复。` });
    } catch (err) {
      setBackupFeedback({
        ok: false,
        text: err instanceof Error ? err.message : '导入失败：文件格式不合法。',
      });
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleConfirmReset = () => {
    resetAppState();
    setConfirmReset(false);
    setAiTestResult(null);
    setGitFeedback(null);
    setBackupFeedback({ ok: true, text: '已重置全部学习数据为初始默认状态。' });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-end sm:items-stretch"
      role="dialog"
      aria-modal="true"
      aria-label="应用设置"
    >
      {/* 遮罩 */}
      <div
        className="fixed inset-0 bg-zinc-950/60 backdrop-blur-xs transition-opacity"
        onClick={() => setSettingsOpen(false)}
      />

      {/* 抽屉主体：桌面端右侧，移动端底部大抽屉 */}
      <div className="relative z-10 flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl border-t border-zinc-200 bg-white shadow-2xl sm:max-h-full sm:max-w-md sm:rounded-none sm:border-t-0 sm:border-l dark:border-zinc-800 dark:bg-zinc-950">
        {/* 顶栏 */}
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4 dark:border-zinc-800">
          <div>
            <h2 className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
              系统设置与云端同步
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              本地优先存储 · 可选配置 Git 私有仓库跨端同步
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSettingsOpen(false)}
            className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            aria-label="关闭设置"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 内容滚动区 */}
        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5 pb-10">
          {/* 1. 外观主题 */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-zinc-500 uppercase dark:text-zinc-400">
              <Sun className="h-3.5 w-3.5 text-emerald-500" />
              <span>外观主题</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {THEME_OPTIONS.map(({ value, label, desc, Icon }) => {
                const active = state.theme === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => updateTheme(value)}
                    className={`flex flex-col items-center gap-1 rounded-xl border p-3 text-center transition ${
                      active
                        ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'border-zinc-200 bg-zinc-50/70 text-zinc-700 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-300 dark:hover:border-zinc-700'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="text-xs font-semibold">{label}</span>
                    <span className="text-[11px] opacity-75">{desc}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. 学习计划天数（彻底去日期化） */}
          <section className="space-y-3 border-t border-zinc-200 pt-5 dark:border-zinc-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-zinc-500 uppercase dark:text-zinc-400">
                <Compass className="h-3.5 w-3.5 text-emerald-500" />
                <span>学习计划进度</span>
              </div>
              <button
                type="button"
                onClick={() => setCurrentPlanDay(1)}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2 py-1 text-[11px] font-medium text-zinc-600 transition hover:border-emerald-500/50 hover:text-emerald-600 dark:border-zinc-800 dark:text-zinc-300"
              >
                <RotateCcw className="h-3 w-3" />
                <span>回到第 1 天</span>
              </button>
            </div>

            <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-3.5 space-y-3 dark:border-zinc-800 dark:bg-zinc-900/60">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    当前处于第{' '}
                    <span className="font-mono text-sm text-emerald-600 dark:text-emerald-400">
                      {currentDay}
                    </span>{' '}
                    / {totalDays} 天
                  </div>
                  <div className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                    第 {currentWeek} 周 · 本周第 {dayInWeek}/7 天（不绑定真实日历，按自己节奏推进）
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={currentDay <= 1}
                    onClick={() => setCurrentPlanDay(currentDay - 1)}
                    className="rounded-lg border border-zinc-300 bg-white p-1.5 text-zinc-700 transition hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
                    aria-label="计划天数减一"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={totalDays}
                    value={currentDay}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (Number.isFinite(val) && val >= 1) {
                        setCurrentPlanDay(val);
                      }
                    }}
                    aria-label="当前计划天数"
                    className="w-12 rounded-lg border border-zinc-300 bg-white py-1 text-center font-mono text-xs font-bold text-zinc-900 focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                  />
                  <button
                    type="button"
                    disabled={currentDay >= totalDays}
                    onClick={() => setCurrentPlanDay(currentDay + 1)}
                    className="rounded-lg border border-zinc-300 bg-white p-1.5 text-zinc-700 transition hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
                    aria-label="计划天数加一"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <input
                type="range"
                min={1}
                max={totalDays}
                value={currentDay}
                onChange={(e) => setCurrentPlanDay(Number(e.target.value))}
                className="w-full accent-emerald-600"
              />
            </div>
          </section>

          {/* 3. Git 进度云同步（GitHub） */}
          <section className="space-y-3 border-t border-zinc-200 pt-5 dark:border-zinc-800">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-zinc-500 uppercase dark:text-zinc-400">
                <Cloud className="h-3.5 w-3.5 text-emerald-500" />
                <span>Git 进度云同步（GitHub）</span>
              </div>
              <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                上次：{formatSyncTime(state.gitSync.lastSyncedAt)}
              </span>
            </div>

            {/* 安全提示与 3 步获取 Token 指引 */}
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/8 p-3 text-xs leading-relaxed text-emerald-800 space-y-2 dark:text-emerald-200">
              <div className="flex items-start gap-1.5 font-medium">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                <span>
                  安全保障：你的 AI API Key 与 GitHub Token 仅存于本机浏览器，<strong>绝不会上传到 Git</strong>。
                </span>
              </div>
              <div className="border-t border-emerald-500/20 pt-2 text-[11px] space-y-1 opacity-95">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">3 步获取私有仓库 Token：</span>
                  <a
                    href="https://github.com/settings/personal-access-tokens/new"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-emerald-500"
                  >
                    <span>去生成 Token</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <p>1. 打开链接 → Repository access 选 <code>Only select repositories</code></p>
                <p>2. 勾选私有进度仓库 <code>{state.gitSync.repo || 'fae-sprint-progress'}</code></p>
                <p>3. Repository permissions 中 <code>Contents</code> 选 <code>Read and write</code> → 生成并粘贴</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  所有者 (Owner)
                </span>
                <input
                  type="text"
                  value={state.gitSync.owner}
                  onChange={(e) => updateGitSync({ owner: e.target.value })}
                  placeholder="q37203"
                  className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 font-mono text-xs text-zinc-900 focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  仓库名 (Repo)
                </span>
                <input
                  type="text"
                  value={state.gitSync.repo}
                  onChange={(e) => updateGitSync({ repo: e.target.value })}
                  placeholder="fae-sprint-progress"
                  className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 font-mono text-xs text-zinc-900 focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  分支 (Branch)
                </span>
                <input
                  type="text"
                  value={state.gitSync.branch}
                  onChange={(e) => updateGitSync({ branch: e.target.value })}
                  placeholder="main"
                  className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 font-mono text-xs text-zinc-900 focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  文件路径 (Path)
                </span>
                <input
                  type="text"
                  value={state.gitSync.path}
                  onChange={(e) => updateGitSync({ path: e.target.value })}
                  placeholder="progress.json"
                  className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 font-mono text-xs text-zinc-900 focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                GitHub Token（仅存本机浏览器）
              </span>
              <div className="relative">
                <input
                  type={showGitToken ? 'text' : 'password'}
                  value={state.gitSync.token}
                  onChange={(e) => {
                    setGitFeedback(null);
                    updateGitSync({ token: e.target.value });
                  }}
                  placeholder="github_pat_..."
                  autoComplete="off"
                  className="w-full rounded-lg border border-zinc-300 bg-white py-2 pr-10 pl-3 font-mono text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
                <button
                  type="button"
                  onClick={() => setShowGitToken((prev) => !prev)}
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                  aria-label={showGitToken ? '隐藏 Token' : '显示 Token'}
                >
                  {showGitToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 py-2.5 dark:border-zinc-800 dark:bg-zinc-900/60">
              <div>
                <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-100">
                  学习变动自动同步到 Git
                </div>
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  打卡、刷词或记卡壳后自动防抖提交，换设备打开自动拉取最新进度
                </div>
              </div>
              <input
                type="checkbox"
                checked={state.gitSync.autoSync}
                onChange={(e) => updateGitSync({ autoSync: e.target.checked })}
                className="h-4 w-4 shrink-0 rounded accent-emerald-600"
              />
            </label>

            {/* 3 个同步操作按钮 */}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={gitBusy !== null || syncStatus === 'syncing'}
                onClick={handleTestGitConnection}
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-zinc-300 bg-white px-2 py-2 text-xs font-medium text-zinc-700 transition hover:border-emerald-500/50 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
              >
                {gitBusy === 'test' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                )}
                <span>测试连接</span>
              </button>

              <button
                type="button"
                disabled={gitBusy !== null || syncStatus === 'syncing'}
                onClick={handlePushGit}
                className="inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-600 px-2 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
              >
                {gitBusy === 'push' || syncStatus === 'syncing' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CloudUpload className="h-3.5 w-3.5" />
                )}
                <span>保存到 Git</span>
              </button>

              <button
                type="button"
                disabled={gitBusy !== null || syncStatus === 'syncing'}
                onClick={handlePullGit}
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-zinc-300 bg-white px-2 py-2 text-xs font-medium text-zinc-700 transition hover:border-emerald-500/50 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
              >
                {gitBusy === 'pull' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CloudDownload className="h-3.5 w-3.5 text-emerald-500" />
                )}
                <span>拉取覆盖</span>
              </button>
            </div>

            {/* 同步状态或操作反馈 */}
            {(gitFeedback || syncMessage) && (
              <div
                className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs ${
                  gitFeedback
                    ? gitFeedback.ok
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                    : syncStatus === 'error'
                      ? 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                      : 'border-zinc-200 bg-zinc-50 text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300'
                }`}
              >
                {gitFeedback ? (
                  gitFeedback.ok ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  )
                ) : (
                  <Cloud className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                )}
                <span>{gitFeedback ? gitFeedback.message : syncMessage}</span>
              </div>
            )}
          </section>

          {/* 4. 语音朗读偏好（双引擎） */}
          <section className="space-y-3 border-t border-zinc-200 pt-5 dark:border-zinc-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-zinc-500 uppercase dark:text-zinc-400">
                <Volume2 className="h-3.5 w-3.5 text-emerald-500" />
                <span>语音朗读偏好（双引擎）</span>
              </div>
              <button
                type="button"
                onClick={handleSpeakPreview}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-700 transition hover:bg-emerald-500/20 dark:text-emerald-300"
              >
                {speakingPreview ? (
                  <>
                    <VolumeX className="h-3.5 w-3.5" />
                    <span>停止试听</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>试听一句话</span>
                  </>
                )}
              </button>
            </div>

            {/* 语音引擎三选一 */}
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                发音引擎（手机端无声建议保持「自动」或「仅在线」）
              </div>
              <div className="grid grid-cols-3 gap-2">
                {ENGINE_OPTIONS.map((opt) => {
                  const active = (state.speech.engine ?? 'auto') === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => updateSpeech({ engine: opt.value })}
                      className={`flex flex-col items-center gap-0.5 rounded-xl border px-2 py-2.5 text-center transition ${
                        active
                          ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                          : 'border-zinc-200 bg-zinc-50/70 text-zinc-700 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-300'
                      }`}
                    >
                      <span className="text-xs font-semibold">{opt.label}</span>
                      <span className="text-[10px] leading-tight opacity-75">{opt.desc}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium text-zinc-700 dark:text-zinc-300">英语口音</div>
              <div className="grid grid-cols-3 gap-2">
                {ACCENT_OPTIONS.map((opt) => {
                  const active = state.speech.accent === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => updateSpeech({ accent: opt.value })}
                      className={`rounded-lg border px-2.5 py-2 text-xs font-medium transition ${
                        active
                          ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                          : 'border-zinc-200 bg-zinc-50/70 text-zinc-700 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-300'
                      }`}
                    >
                      <span className="mr-1 font-mono text-[10px] opacity-70">{opt.tag}</span>
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-zinc-700 dark:text-zinc-300">
                <span>默认朗读语速</span>
                <span className="font-mono text-emerald-600 dark:text-emerald-400">
                  {state.speech.rate.toFixed(2).replace(/\.00$/, '.0')}x
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {RATE_OPTIONS.map((r) => {
                  const active = Math.abs(state.speech.rate - r) < 0.03;
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => updateSpeech({ rate: r })}
                      className={`rounded-lg border py-1.5 font-mono text-xs font-medium transition ${
                        active
                          ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                          : 'border-zinc-200 bg-zinc-50/70 text-zinc-700 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-300'
                      }`}
                    >
                      {r}x
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 5. AI 陪练接口 */}
          <section className="space-y-3 border-t border-zinc-200 pt-5 dark:border-zinc-800">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-zinc-500 uppercase dark:text-zinc-400">
              <Cpu className="h-3.5 w-3.5 text-emerald-500" />
              <span>AI 陪练接口（可选，仅存本机浏览器）</span>
            </div>

            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/8 px-3 py-2.5 text-xs leading-relaxed text-emerald-800 dark:text-emerald-200">
              不填 API Key 也能完整使用本应用：所有 AI 场景均提供<strong>免 Key 一键复制 Prompt</strong> 模式，直接粘贴到豆包 / DeepSeek / ChatGPT 即可开练。
            </div>

            <div className="space-y-2.5">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  服务商预设
                </span>
                <select
                  value={state.ai.provider}
                  onChange={(e) => handleProviderChange(e.target.value as AiConfig['provider'])}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                >
                  {PROVIDER_KEYS.map((key) => (
                    <option key={key} value={key}>
                      {AI_PRESETS[key]?.label ?? key}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Base URL（OpenAI 兼容接口地址）
                </span>
                <input
                  type="url"
                  value={state.ai.baseUrl}
                  onChange={(e) => {
                    setAiTestResult(null);
                    updateAi({ baseUrl: e.target.value });
                  }}
                  placeholder="https://api.deepseek.com/v1"
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  模型名称（Model）
                </span>
                <input
                  type="text"
                  value={state.ai.model}
                  onChange={(e) => {
                    setAiTestResult(null);
                    updateAi({ model: e.target.value });
                  }}
                  placeholder="deepseek-chat"
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  API Key（仅保存在当前设备 localStorage）
                </span>
                <div className="relative">
                  <input
                    type={showAiKey ? 'text' : 'password'}
                    value={state.ai.apiKey}
                    onChange={(e) => {
                      setAiTestResult(null);
                      updateAi({ apiKey: e.target.value });
                    }}
                    placeholder="sk-..."
                    autoComplete="off"
                    className="w-full rounded-lg border border-zinc-300 bg-white py-2 pr-10 pl-3 font-mono text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAiKey((prev) => !prev)}
                    className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                    aria-label={showAiKey ? '隐藏 API Key' : '显示 API Key'}
                  >
                    {showAiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </label>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={testingAi}
                  onClick={handleTestAiConnection}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-zinc-800 disabled:opacity-60 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                >
                  {testingAi ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  )}
                  <span>{testingAi ? '正在测试...' : '测试连通性'}</span>
                </button>
                {state.ai.apiKey && (
                  <button
                    type="button"
                    onClick={() => {
                      updateAi({ apiKey: '' });
                      setAiTestResult(null);
                    }}
                    className="rounded-lg border border-zinc-300 px-3 py-2 text-xs font-medium text-zinc-600 transition hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                  >
                    清除 Key
                  </button>
                )}
              </div>

              {aiTestResult && (
                <div
                  className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs ${
                    aiTestResult.ok
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {aiTestResult.ok ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  )}
                  <span>{aiTestResult.message}</span>
                </div>
              )}
            </div>
          </section>

          {/* 6. 离线数据备份 */}
          <section className="space-y-3 border-t border-zinc-200 pt-5 dark:border-zinc-800">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-zinc-500 uppercase dark:text-zinc-400">
              <Database className="h-3.5 w-3.5 text-emerald-500" />
              <span>离线数据备份与重置</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-xs font-medium text-zinc-800 transition hover:border-emerald-500/60 hover:bg-emerald-500/5 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              >
                <Download className="h-4 w-4 text-emerald-500" />
                <span>导出 JSON 备份</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-xs font-medium text-zinc-800 transition hover:border-emerald-500/60 hover:bg-emerald-500/5 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              >
                <Upload className="h-4 w-4 text-emerald-500" />
                <span>导入 JSON 恢复</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImportFile}
                className="hidden"
              />
            </div>

            {backupFeedback && (
              <div
                className={`rounded-xl border px-3 py-2 text-xs ${
                  backupFeedback.ok
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                }`}
              >
                {backupFeedback.text}
              </div>
            )}

            <div className="rounded-xl border border-rose-500/25 bg-rose-500/5 p-3">
              {!confirmReset ? (
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                      清空并重置学习数据
                    </div>
                    <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      将清空打卡、闪卡进度、卡壳本与设置（录音库单独管理）
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-rose-500/40 px-2.5 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-500/10 dark:text-rose-400"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>重置</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex items-start gap-2 text-xs font-medium text-rose-700 dark:text-rose-300">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>确认要清空所有学习记录与进度吗？此操作无法撤销，建议先导出备份。</span>
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                    >
                      取消
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmReset}
                      className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-500"
                    >
                      确认清空重置
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

export default SettingsDrawer;
