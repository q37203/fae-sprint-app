import { useEffect, useMemo, useState } from 'react';
import {
  CalendarCheck2,
  Cpu,
  Flame,
  Headphones,
  Layers,
  MessageSquareText,
  Moon,
  Radio,
  Settings,
  Sun,
  WifiOff,
  X,
} from 'lucide-react';
import { SettingsDrawer } from './components/SettingsDrawer';
import { AppProvider, useApp } from './context/AppContext';
import { VOCAB_LIST } from './data';
import { hasAiKey } from './lib/aiClient';
import { computeScheduleInfo, computeStreak, getTodayStr } from './lib/schedule';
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
    desc: '学习流计时 · 8周打卡',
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
  } = useApp();

  const [offlineBannerOpen, setOfflineBannerOpen] = useState(false);

  const todayStr = useMemo(() => getTodayStr(), []);
  const scheduleInfo = useMemo(
    () => computeScheduleInfo(state.schedule, todayStr),
    [state.schedule, todayStr],
  );
  const streak = useMemo(
    () => computeStreak(state.dayCheckIns, todayStr),
    [state.dayCheckIns, todayStr],
  );
  const dueVocabCount = useMemo(
    () => VOCAB_LIST.filter((v) => isDue(state.sm2Vocab[v.id], todayStr)).length,
    [state.sm2Vocab, todayStr],
  );
  const aiConfigured = hasAiKey(state.ai);

  // 监听 PWA 离线缓存完成事件
  useEffect(() => {
    const onOfflineReady = () => {
      setOfflineBannerOpen(true);
    };
    window.addEventListener('pwa-offline-ready', onOfflineReady);
    return () => window.removeEventListener('pwa-offline-ready', onOfflineReady);
  }, []);

  // 切换主 Tab 时回到顶部
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeTab]);

  const handleToggleTheme = () => {
    updateTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  };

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

          {/* 周次与连胜徽章 */}
          <div className="mt-3 flex items-center gap-2">
            <span className="inline-flex items-center rounded-lg bg-emerald-500/12 px-2.5 py-1 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300">
              W{scheduleInfo.currentWeek} / 8
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg border border-amber-500/25 bg-amber-500/10 px-2.5 py-1 font-mono text-xs font-semibold text-amber-700 dark:text-amber-300">
              <Flame className="h-3.5 w-3.5 text-amber-500" />
              <span>{streak} 天连胜</span>
            </span>
          </div>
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
              {aiConfigured && (
                <span
                  className="h-1.5 w-1.5 rounded-full bg-emerald-500"
                  title="已配置 AI API Key"
                />
              )}
            </button>
          </div>
        </div>
      </aside>

      {/* ==================== 移动端顶部轻量 Header ==================== */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-zinc-200/90 bg-white/90 px-4 py-2.5 backdrop-blur-md lg:hidden dark:border-zinc-800 dark:bg-zinc-950/90">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600 text-white">
            <Radio className="h-4 w-4" />
          </div>
          <span className="font-mono text-sm font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            FAE Sprint · 8W
          </span>
          <span className="rounded-md bg-emerald-500/12 px-1.5 py-0.5 font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
            W{scheduleInfo.currentWeek}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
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
            {aiConfigured && (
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
