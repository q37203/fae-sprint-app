import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CalendarCheck2,
  CheckCircle2,
  Cloud,
  CloudOff,
  CloudUpload,
  Cpu,
  Headphones,
  Layers,
  MessageSquareText,
  Moon,
  Radio,
  RefreshCw,
  Settings,
  Sun,
  VolumeX,
  WifiOff,
  X,
} from 'lucide-react';
import { SettingsDrawer } from './components/SettingsDrawer';
import { AppProvider, useApp } from './context/AppContext';
import { VOCAB_LIST } from './data';
import { hasAiKey } from './lib/aiClient';
import { hasGitSyncConfig } from './lib/gitSync';
import { computePlanSummary, getTodayStr } from './lib/schedule';
import { isDue } from './lib/sm2';
import AiLabPage from './pages/AiLabPage';
import FlashcardsPage from './pages/FlashcardsPage';
import PhrasesPage from './pages/PhrasesPage';
import TodayPage from './pages/TodayPage';
import TroubleshootPage from './pages/TroubleshootPage';
import type { TabId } from './types';

interface NavItem {
  id: TabId;
  label: string;
  shortLabel: string;
  desc: string;
  Icon: typeof CalendarCheck2;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'today',
    label: '今日 & 路线图',
    shortLabel: '今日',
    desc: '学习流计时 · 56天计划',
    Icon: CalendarCheck2,
  },
  {
    id: 'flashcards',
    label: '词汇闪卡',
    shortLabel: '闪卡',
    desc: 'SM-2 复习 · A-F 词库',
    Icon: Layers,
  },
  {
    id: 'phrases',
    label: '话术 & 邮件',
    shortLabel: '话术',
    desc: '20场景 · 邮件 · 出差',
    Icon: MessageSquareText,
  },
  {
    id: 'troubleshoot',
    label: '原理 & 排障',
    shortLabel: '排障',
    desc: '互动架构图 · 排障树',
    Icon: Cpu,
  },
  {
    id: 'ailab',
    label: 'AI 陪练 & 卡壳',
    shortLabel: '陪练',
    desc: '来电模拟 · 录音库',
    Icon: Headphones,
  },
];

function AppShell() {
  const {
    state,
    activeTab,
    setActiveTab,
    setSettingsOpen,
    resolvedTheme,
    updateTheme,
    syncStatus,
    syncMessage,
    syncPushToGit,
  } = useApp();

  const [offlineBannerOpen, setOfflineBannerOpen] = useState(false);
  const [speechErrorMsg, setSpeechErrorMsg] = useState<string | null>(null);
  const speechToastTimerRef = useRef<number | null>(null);

  const todayStr = useMemo(() => getTodayStr(), []);
  const planSummary = useMemo(
    () => computePlanSummary(state.schedule, state.dayCheckIns),
    [state.schedule, state.dayCheckIns],
  );
  const dueVocabCount = useMemo(
    () => VOCAB_LIST.filter((v) => isDue(state.sm2Vocab[v.id], todayStr)).length,
    [state.sm2Vocab, todayStr],
  );
  const aiConfigured = hasAiKey(state.ai);
  const gitConfigured = hasGitSyncConfig(state.gitSync);

  // 监听 PWA 离线缓存完成事件
  useEffect(() => {
    const onOfflineReady = () => {
      setOfflineBannerOpen(true);
    };
    window.addEventListener('pwa-offline-ready', onOfflineReady);
    return () => window.removeEventListener('pwa-offline-ready', onOfflineReady);
  }, []);

  // 监听语音朗读异常事件，5 秒自动消失
  useEffect(() => {
    const onSpeechError = (ev: Event) => {
      const detail = (ev as CustomEvent<string>).detail;
      const msg =
        typeof detail === 'string' && detail.trim()
          ? detail
          : '语音播放失败，请检查手机静音开关或尝试在设置中切换发音引擎。';
      setSpeechErrorMsg(msg);
      if (speechToastTimerRef.current !== null) {
        window.clearTimeout(speechToastTimerRef.current);
      }
      speechToastTimerRef.current = window.setTimeout(() => {
        setSpeechErrorMsg(null);
        speechToastTimerRef.current = null;
      }, 5000);
    };
    window.addEventListener('speech-error', onSpeechError);
    return () => {
      window.removeEventListener('speech-error', onSpeechError);
      if (speechToastTimerRef.current !== null) {
        window.clearTimeout(speechToastTimerRef.current);
      }
    };
  }, []);

  // 切换主 Tab 时回到顶部
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeTab]);

  const handleToggleTheme = () => {
    updateTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  };

  const handleGitSyncClick = () => {
    if (!gitConfigured) {
      setSettingsOpen(true);
      return;
    }
    if (syncStatus === 'syncing') return;
    void syncPushToGit();
  };

  const gitBadge = useMemo(() => {
    if (!gitConfigured) {
      return {
        label: '未配置 Git',
        shortLabel: 'Git',
        Icon: CloudOff,
        iconClass: '',
        cls: 'border-zinc-200 bg-zinc-100/80 text-zinc-600 hover:border-emerald-500/50 hover:text-emerald-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:text-emerald-300',
        title: '点击打开设置配置 GitHub 私有仓库进度自动同步',
      };
    }
    if (syncStatus === 'syncing') {
      return {
        label: '同步中…',
        shortLabel: '同步中',
        Icon: RefreshCw,
        iconClass: 'animate-spin',
        cls: 'border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
        title: syncMessage || '正在同步进度到 GitHub...',
      };
    }
    if (syncStatus === 'synced') {
      return {
        label: '已同步 Git',
        shortLabel: '已同步',
        Icon: Cloud,
        iconClass: '',
        cls: 'border-emerald-500/35 bg-emerald-500/12 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300',
        title: syncMessage || '进度已同步到 GitHub（点击可立即再同步一次）',
      };
    }
    if (syncStatus === 'dirty') {
      return {
        label: '待同步',
        shortLabel: '待同步',
        Icon: CloudUpload,
        iconClass: '',
        cls: 'border-amber-500/40 bg-amber-500/12 text-amber-700 hover:bg-amber-500/20 dark:text-amber-300',
        title: syncMessage || '有未同步的本地更改，点击立即保存到 Git',
      };
    }
    if (syncStatus === 'error') {
      return {
        label: '同步异常',
        shortLabel: '异常',
        Icon: AlertCircle,
        iconClass: '',
        cls: 'border-rose-500/40 bg-rose-500/12 text-rose-700 hover:bg-rose-500/20 dark:text-rose-300',
        title: syncMessage || '上次同步失败，点击重试同步',
      };
    }
    return {
      label: '已连 Git',
      shortLabel: 'Git',
      Icon: Cloud,
      iconClass: '',
      cls: 'border-emerald-500/30 bg-emerald-500/8 text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300',
      title: syncMessage || '点击立即保存学习进度到 GitHub',
    };
  }, [gitConfigured, syncStatus, syncMessage]);

  const GitIcon = gitBadge.Icon;

  return (
    <div className="min-h-dvh bg-zinc-50 text-zinc-900 transition-colors dark:bg-zinc-950 dark:text-zinc-100">
      {/* ==================== 桌面端左侧固定侧边栏 ==================== */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-zinc-200 bg-white lg:flex dark:border-zinc-800 dark:bg-zinc-950">
        {/* 品牌区 */}
        <div className="border-b border-zinc-200 px-5 py-4 dark:border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
              <Radio className="h-5 w-5" />
            </div>
            <div>
              <div className="font-mono text-sm font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                FAE Sprint · 8W
              </div>
              <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                农机自动驾驶出海突击营
              </div>
            </div>
          </div>

          {/* 计划天数与累计打卡天数徽章 */}
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center rounded-lg bg-emerald-500/12 px-2.5 py-1 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300">
              第 {planSummary.currentDay}/{planSummary.totalDays} 天
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/25 bg-emerald-500/8 px-2.5 py-1 font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              <span>打卡 {planSummary.checkedInDaysCount} 天</span>
            </span>
          </div>

          {/* Git 云同步状态按钮 */}
          <button
            type="button"
            onClick={handleGitSyncClick}
            title={gitBadge.title}
            className={`mt-2.5 flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${gitBadge.cls}`}
          >
            <span className="inline-flex items-center gap-1.5">
              <GitIcon className={`h-3.5 w-3.5 shrink-0 ${gitBadge.iconClass}`} />
              <span>{gitBadge.label}</span>
            </span>
            <span className="text-[10px] opacity-80">
              {gitConfigured ? '点此同步' : '去配置'}
            </span>
          </button>
        </div>

        {/* 主导航列表 */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="主导航">
          {NAV_ITEMS.map(({ id, label, desc, Icon }) => {
            const active = activeTab === id;
            const showDueBadge = id === 'flashcards' && dueVocabCount > 0;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                  active
                    ? 'bg-emerald-500/12 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                    : 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-900'
                }`}
              >
                <Icon
                  className={`h-4.5 w-4.5 shrink-0 ${
                    active
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-zinc-400 group-hover:text-zinc-600 dark:text-zinc-500 dark:group-hover:text-zinc-300'
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold">{label}</div>
                  <div className="truncate text-[11px] opacity-75">{desc}</div>
                </div>
                {showDueBadge && (
                  <span className="rounded-full bg-emerald-600 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                    {dueVocabCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* 底部工具按钮 */}
        <div className="border-t border-zinc-200 p-3 dark:border-zinc-800">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleToggleTheme}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-medium text-zinc-700 transition hover:border-emerald-500/50 hover:text-emerald-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:text-emerald-300"
              title="切换深浅色主题"
            >
              {resolvedTheme === 'dark' ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-amber-400" />
                  <span>浅色模式</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-emerald-600" />
                  <span>暗色护眼</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="relative inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-medium text-zinc-700 transition hover:border-emerald-500/50 hover:text-emerald-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:text-emerald-300"
            >
              <Settings className="h-3.5 w-3.5" />
              <span>系统设置</span>
              {(aiConfigured || gitConfigured) && (
                <span
                  className="h-1.5 w-1.5 rounded-full bg-emerald-500"
                  title="已配置云端/AI 服务"
                />
              )}
            </button>
          </div>
        </div>
      </aside>

      {/* ==================== 移动端顶部轻量 Header ==================== */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-zinc-200/90 bg-white/90 px-3.5 py-2.5 backdrop-blur-md lg:hidden dark:border-zinc-800 dark:bg-zinc-950/90">
        <div className="flex min-w-0 items-center gap-1.5">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white">
            <Radio className="h-4 w-4" />
          </div>
          <span className="truncate font-mono text-xs font-bold tracking-tight text-zinc-900 sm:text-sm dark:text-zinc-50">
            第 {planSummary.currentDay}/{planSummary.totalDays} 天
          </span>
          <span className="shrink-0 rounded-md bg-emerald-500/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
            打卡 {planSummary.checkedInDaysCount}天
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={handleGitSyncClick}
            title={gitBadge.title}
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition ${gitBadge.cls}`}
          >
            <GitIcon className={`h-3.5 w-3.5 shrink-0 ${gitBadge.iconClass}`} />
            <span className="whitespace-nowrap">{gitBadge.shortLabel}</span>
          </button>
          <button
            type="button"
            onClick={handleToggleTheme}
            className="rounded-lg border border-zinc-200 bg-zinc-50 p-1.5 text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
            aria-label="切换深浅色主题"
          >
            {resolvedTheme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-emerald-600" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="relative rounded-lg border border-zinc-200 bg-zinc-50 p-1.5 text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
            aria-label="打开设置"
          >
            <Settings className="h-4 w-4" />
            {(aiConfigured || gitConfigured) && (
              <span className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-emerald-500" />
            )}
          </button>
        </div>
      </header>

      {/* ==================== 主内容区 ==================== */}
      <div className="lg:pl-64">
        <main className="mx-auto max-w-5xl px-4 py-5 pb-24 sm:px-6 lg:py-7 lg:pb-10">
          {/* PWA 离线就绪提示条 */}
          {offlineBannerOpen && (
            <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:text-emerald-200">
              <div className="flex items-center gap-2">
                <WifiOff className="h-4 w-4 shrink-0 text-emerald-500" />
                <span>已缓存离线资源，出差飞行或农场无网环境下也可正常打开使用。</span>
              </div>
              <button
                type="button"
                onClick={() => setOfflineBannerOpen(false)}
                className="rounded-md p-1 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
                aria-label="关闭离线提示"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {activeTab === 'today' && <TodayPage />}
          {activeTab === 'flashcards' && <FlashcardsPage />}
          {activeTab === 'phrases' && <PhrasesPage />}
          {activeTab === 'troubleshoot' && <TroubleshootPage />}
          {activeTab === 'ailab' && <AiLabPage />}
        </main>
      </div>

      {/* 手机端语音播放异常底部浮层提示（5秒自动消失） */}
      {speechErrorMsg && (
        <div
          role="alert"
          className="fixed right-4 bottom-20 left-4 z-40 mx-auto flex max-w-lg items-start justify-between gap-3 rounded-xl border border-amber-500/40 bg-zinc-900/95 px-4 py-3 text-xs text-amber-100 shadow-lg backdrop-blur-md lg:bottom-6 lg:left-68 dark:bg-zinc-900"
        >
          <div className="flex items-start gap-2">
            <VolumeX className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <span className="leading-relaxed">{speechErrorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setSpeechErrorMsg(null)}
            className="shrink-0 rounded-md p-0.5 text-amber-300 hover:bg-white/10"
            aria-label="关闭语音提示"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* ==================== 移动端底部固定 5-Tab 导航 ==================== */}
      <nav
        aria-label="底部导航"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-200/90 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden dark:border-zinc-800 dark:bg-zinc-950/95"
      >
        <div className="grid grid-cols-5">
          {NAV_ITEMS.map(({ id, shortLabel, Icon }) => {
            const active = activeTab === id;
            const showDueBadge = id === 'flashcards' && dueVocabCount > 0;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 py-2 transition ${
                  active
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
                }`}
              >
                <div className="relative">
                  <Icon className="h-5 w-5" />
                  {showDueBadge && (
                    <span className="absolute -top-1 -right-2.5 flex min-w-4 items-center justify-center rounded-full bg-emerald-600 px-1 font-mono text-[9px] font-bold text-white">
                      {dueVocabCount > 99 ? '99+' : dueVocabCount}
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-semibold">{shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* 设置抽屉 */}
      <SettingsDrawer />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
