import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Cpu,
  Database,
  Download,
  Eye,
  EyeOff,
  Loader2,
  Monitor,
  Moon,
  RotateCcw,
  Sun,
  Upload,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AI_PRESETS, testAiConnection } from '../lib/aiClient';
import { getTodayStr } from '../lib/schedule';
import { speakText, stopSpeaking } from '../lib/speech';
import { exportStateJson, parseAndValidateImport } from '../lib/storage';
import type { AccentType, AiConfig, ThemeMode } from '../types';

const THEME_OPTIONS: { value: ThemeMode; label: string; desc: string; Icon: typeof Monitor }[] = [
  { value: 'system', label: '跟随系统', desc: '自动切换', Icon: Monitor },
  { value: 'dark', label: '暗色护眼', desc: '夜间推荐', Icon: Moon },
  { value: 'light', label: '浅色户外', desc: '日光高对比', Icon: Sun },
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

export function SettingsDrawer() {
  const {
    state,
    settingsOpen,
    setSettingsOpen,
    updateTheme,
    updateSchedule,
    updateSpeech,
    updateAi,
    importAppState,
    resetAppState,
  } = useApp();

  const [showKey, setShowKey] = useState(false);
  const [testingAi, setTestingAi] = useState(false);
  const [aiTestResult, setAiTestResult] = useState<{ ok: boolean; message: string } | null>(null);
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

  const handleTestConnection = async () => {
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
        onEnd: () => setSpeakingPreview(false),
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
      a.download = `fae-sprint-backup-${getTodayStr()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setBackupFeedback({ ok: true, text: '已导出 JSON 备份文件，建议同步到云盘或手机备忘。' });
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
              系统设置与数据管理
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              所有配置与进度默认仅保存于本机浏览器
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

          {/* 2. 日程排期 */}
          <section className="space-y-3 border-t border-zinc-200 pt-5 dark:border-zinc-800">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-zinc-500 uppercase dark:text-zinc-400">
              <Calendar className="h-3.5 w-3.5 text-emerald-500" />
              <span>日程排期与春节顺延</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  起始学习日
                </span>
                <input
                  type="date"
                  value={state.schedule.startDate}
                  onChange={(e) => {
                    if (e.target.value) updateSchedule({ startDate: e.target.value });
                  }}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-2 font-mono text-xs text-zinc-900 focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </label>
              <label className="space-y-1">
                <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  目标入职日
                </span>
                <input
                  type="date"
                  value={state.schedule.onboardingDate}
                  onChange={(e) => {
                    if (e.target.value) updateSchedule({ onboardingDate: e.target.value });
                  }}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-2 font-mono text-xs text-zinc-900 focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </label>
            </div>
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 py-3 dark:border-zinc-800 dark:bg-zinc-900/60">
              <div>
                <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-100">
                  2027 春节自动顺延（2/5 – 2/11）
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                  开启后春节 7 天不计入有效学习周，进度自动后移不焦虑
                </div>
              </div>
              <input
                type="checkbox"
                checked={state.schedule.skipSpringFestival}
                onChange={(e) => updateSchedule({ skipSpringFestival: e.target.checked })}
                className="h-4 w-4 shrink-0 rounded accent-emerald-600"
              />
            </label>
          </section>

          {/* 3. 语音朗读偏好 */}
          <section className="space-y-3 border-t border-zinc-200 pt-5 dark:border-zinc-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-zinc-500 uppercase dark:text-zinc-400">
                <Volume2 className="h-3.5 w-3.5 text-emerald-500" />
                <span>语音朗读偏好（TTS）</span>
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

          {/* 4. AI 陪练接口 */}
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
                    type={showKey ? 'text' : 'password'}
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
                    onClick={() => setShowKey((prev) => !prev)}
                    className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                    aria-label={showKey ? '隐藏 API Key' : '显示 API Key'}
                  >
                    {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </label>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={testingAi}
                  onClick={handleTestConnection}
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

          {/* 5. 离线数据备份 */}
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
