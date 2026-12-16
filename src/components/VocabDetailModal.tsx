import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  ImageOff,
  MapPin,
  Maximize2,
  Target,
  Volume2,
  Wrench,
  X,
} from 'lucide-react';
import { VOCAB_GROUP_LABELS } from '../data';
import type { VocabExplanation, VocabItem } from '../types';

export interface VocabDetailModalProps {
  item: VocabItem | null;
  detail?: VocabExplanation;
  initialImageIndex?: number;
  onClose: () => void;
  onSpeak: (text: string) => void;
}

export function resolveVocabImageUrl(filename: string): string {
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}vocab-images/${filename}`;
}

export function VocabDetailModal({
  item,
  detail,
  initialImageIndex = 0,
  onClose,
  onSpeak,
}: VocabDetailModalProps) {
  const visuals = detail?.visuals ?? [];
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [failedFiles, setFailedFiles] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!item) {
      setLightboxOpen(false);
      return;
    }
    const maxIdx = Math.max(0, visuals.length - 1);
    setSelectedIndex(Math.min(Math.max(0, initialImageIndex), maxIdx));
    setLightboxOpen(false);
  }, [item, initialImageIndex, visuals.length]);

  useEffect(() => {
    if (!item) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (lightboxOpen) {
          setLightboxOpen(false);
        } else {
          onClose();
        }
        return;
      }

      if (visuals.length > 1) {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          setSelectedIndex((prev) => (prev + 1) % visuals.length);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          setSelectedIndex((prev) => (prev - 1 + visuals.length) % visuals.length);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [item, lightboxOpen, onClose, visuals.length]);

  if (!item) return null;

  const activeVisual = visuals[selectedIndex] ?? visuals[0];
  const markImageFailed = (file: string) => {
    setFailedFiles((prev) => (prev[file] ? prev : { ...prev, [file]: true }));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${item.en} 术语图解与用途`}
      onClick={onClose}
    >
      {/* 背景遮罩 */}
      <div className="fixed inset-0 bg-zinc-950/65 backdrop-blur-xs transition-opacity" />

      {/* 弹窗主体：桌面端居中大弹窗，移动端底部大抽屉 */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border border-zinc-200 bg-white shadow-2xl sm:max-h-[90dvh] sm:rounded-2xl dark:border-zinc-800 dark:bg-zinc-950"
      >
        {/* 头部信息 */}
        <div className="flex items-start justify-between gap-3 border-b border-zinc-200 px-4 py-3.5 sm:px-6 sm:py-4 dark:border-zinc-800">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-md bg-emerald-600 px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                W{item.week}
              </span>
              <span className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
                {VOCAB_GROUP_LABELS[item.group]}
              </span>
            </div>
            <div className="flex flex-col gap-0.5 sm:flex-row sm:flex-wrap sm:items-baseline sm:gap-x-2.5">
              <h2 className="break-words text-lg font-bold tracking-tight text-zinc-900 sm:text-xl dark:text-zinc-50">
                {item.en}
              </h2>
              <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                {item.ipa}
              </span>
            </div>
            <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
              {item.zh}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => onSpeak(item.en)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-500/20 dark:text-emerald-300"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>朗读</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-1.5 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              aria-label="关闭图解弹窗"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* 主内容滚动区 */}
        <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4 pb-8 sm:px-6 sm:py-5">
          {/* 1. 多图配图画廊区 */}
          {activeVisual && (
            <section className="space-y-2.5">
              <div className="group relative overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900">
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  className="relative block aspect-video w-full overflow-hidden text-left focus:outline-none"
                  title="点击放大全屏预览"
                >
                  {failedFiles[activeVisual.image] ? (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-6 text-zinc-400 dark:text-zinc-500">
                      <ImageOff className="h-8 w-8" />
                      <span className="text-xs">配图加载中或暂不可用（{activeVisual.image}）</span>
                    </div>
                  ) : (
                    <img
                      src={resolveVocabImageUrl(activeVisual.image)}
                      alt={activeVisual.captionZh}
                      loading="lazy"
                      onError={() => markImageFailed(activeVisual.image)}
                      className="h-full w-full object-contain transition duration-300 group-hover:scale-[1.015]"
                    />
                  )}

                  {/* 左上角序号徽章 */}
                  {visuals.length > 1 && (
                    <span className="absolute top-2.5 left-2.5 rounded-full bg-zinc-950/70 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-white backdrop-blur-xs">
                      {selectedIndex + 1} / {visuals.length}
                    </span>
                  )}

                  {/* 右上角放大提示 */}
                  {!failedFiles[activeVisual.image] && (
                    <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-zinc-950/70 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-xs transition group-hover:bg-emerald-600/90">
                      <Maximize2 className="h-3 w-3" />
                      <span>放大预览</span>
                    </span>
                  )}
                </button>

                {/* 专属图注说明条 */}
                <div className="border-t border-zinc-200/80 bg-white/95 px-3.5 py-2.5 text-xs leading-relaxed text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900/95 dark:text-zinc-200">
                  <span className="mr-1.5 font-mono text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                    图解 {selectedIndex + 1}
                  </span>
                  <span>{activeVisual.captionZh}</span>
                </div>
              </div>

              {/* 多张缩略图切换条 */}
              {visuals.length > 1 && (
                <div
                  className={`grid gap-2 ${
                    visuals.length === 2 ? 'grid-cols-2' : 'grid-cols-3'
                  }`}
                >
                  {visuals.map((v, idx) => {
                    const active = idx === selectedIndex;
                    return (
                      <button
                        key={`${v.image}-${idx}`}
                        type="button"
                        onClick={() => setSelectedIndex(idx)}
                        className={`group overflow-hidden rounded-xl border text-left transition ${
                          active
                            ? 'border-emerald-500 ring-2 ring-emerald-500/25'
                            : 'border-zinc-200 opacity-80 hover:border-zinc-300 hover:opacity-100 dark:border-zinc-800 dark:hover:border-zinc-700'
                        }`}
                      >
                        <div className="relative aspect-video w-full overflow-hidden bg-zinc-100 dark:bg-zinc-900">
                          {failedFiles[v.image] ? (
                            <div className="flex h-full w-full items-center justify-center text-zinc-400">
                              <ImageOff className="h-4 w-4" />
                            </div>
                          ) : (
                            <img
                              src={resolveVocabImageUrl(v.image)}
                              alt={v.captionZh}
                              loading="lazy"
                              onError={() => markImageFailed(v.image)}
                              className="h-full w-full object-cover transition duration-200 group-hover:scale-105"
                            />
                          )}
                          <span
                            className={`absolute bottom-1 left-1 rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                              active
                                ? 'bg-emerald-600 text-white'
                                : 'bg-zinc-950/65 text-zinc-100'
                            }`}
                          >
                            0{idx + 1}
                          </span>
                        </div>
                        <div className="truncate bg-zinc-50 px-2 py-1 text-[11px] text-zinc-600 dark:bg-zinc-900 dark:text-zinc-300">
                          {v.captionZh}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* 2. 4 张结构化白话用途卡片 */}
          {detail ? (
            <section className="grid gap-3 sm:grid-cols-2">
              {/* 卡片 1：这是什么 */}
              <div className="rounded-2xl border border-sky-500/25 bg-sky-500/6 p-3.5 sm:p-4 dark:bg-sky-500/10">
                <div className="flex items-center gap-2 text-xs font-bold text-sky-700 dark:text-sky-300">
                  <HelpCircle className="h-4 w-4 shrink-0" />
                  <span>这是什么（白话秒懂）</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-zinc-800 sm:text-[13px] dark:text-zinc-200">
                  {detail.whatIsItZh}
                </p>
              </div>

              {/* 卡片 2：用来做什么（翠绿重点高亮） */}
              <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 shadow-2xs sm:p-4 dark:bg-emerald-500/12">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  <Target className="h-4 w-4 shrink-0" />
                  <span>用来做什么（核心用途）</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed font-medium text-zinc-900 sm:text-[13px] dark:text-zinc-100">
                  {detail.purposeZh}
                </p>
              </div>

              {/* 卡片 3：装在哪 / 何时用到 */}
              <div className="rounded-2xl border border-amber-500/25 bg-amber-500/6 p-3.5 sm:p-4 dark:bg-amber-500/10">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-700 dark:text-amber-300">
                  <MapPin className="h-4 w-4 shrink-0" />
                  <span>装在哪 / 何时用到</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-zinc-800 sm:text-[13px] dark:text-zinc-200">
                  {detail.whereOrWhenZh}
                </p>
              </div>

              {/* 卡片 4：海外 FAE 实战要点 */}
              <div className="rounded-2xl border border-violet-500/25 bg-violet-500/6 p-3.5 sm:p-4 dark:bg-violet-500/10">
                <div className="flex items-center gap-2 text-xs font-bold text-violet-700 dark:text-violet-300">
                  <Wrench className="h-4 w-4 shrink-0" />
                  <span>海外 FAE 实战要点</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-zinc-800 sm:text-[13px] dark:text-zinc-200">
                  {detail.faeTipZh}
                </p>
              </div>
            </section>
          ) : (
            <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4 text-xs text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
              该术语暂无扩展图解说明，可先结合下方 FAE 实战例句理解记忆。
            </div>
          )}

          {/* 3. 底部实战例句区 */}
          <section className="rounded-2xl border border-zinc-200 bg-zinc-50/90 p-4 dark:border-zinc-800 dark:bg-zinc-900/80">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold tracking-wider text-zinc-500 uppercase dark:text-zinc-400">
                农机 FAE 现场例句
              </span>
              <button
                type="button"
                onClick={() => onSpeak(item.exampleEn)}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/12 px-2.5 py-1 text-xs font-medium text-emerald-700 transition hover:bg-emerald-500/20 dark:text-emerald-300"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>朗读例句</span>
              </button>
            </div>
            <p className="mt-2 text-sm leading-relaxed font-medium text-zinc-900 dark:text-zinc-100">
              {item.exampleEn}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
              {item.exampleZh}
            </p>
          </section>
        </div>
      </div>

      {/* 全屏大图 Lightbox 预览 */}
      {lightboxOpen && activeVisual && !failedFiles[activeVisual.image] && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            setLightboxOpen(false);
          }}
          className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-zinc-950/92 p-4 backdrop-blur-sm"
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLightboxOpen(false);
            }}
            className="absolute top-4 right-4 rounded-full bg-white/10 p-2 text-white transition hover:bg-white/20"
            aria-label="退出全屏预览"
          >
            <X className="h-5 w-5" />
          </button>

          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[82dvh] w-full max-w-5xl flex-col items-center"
          >
            <div className="relative flex w-full items-center justify-center">
              {visuals.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setSelectedIndex((prev) => (prev - 1 + visuals.length) % visuals.length)
                  }
                  className="absolute left-1 z-10 rounded-full bg-zinc-900/80 p-2 text-white transition hover:bg-emerald-600 sm:left-3"
                  aria-label="上一张配图"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              )}

              <img
                src={resolveVocabImageUrl(activeVisual.image)}
                alt={activeVisual.captionZh}
                loading="lazy"
                className="max-h-[72dvh] w-auto max-w-full rounded-xl object-contain shadow-2xl"
              />

              {visuals.length > 1 && (
                <button
                  type="button"
                  onClick={() => setSelectedIndex((prev) => (prev + 1) % visuals.length)}
                  className="absolute right-1 z-10 rounded-full bg-zinc-900/80 p-2 text-white transition hover:bg-emerald-600 sm:right-3"
                  aria-label="下一张配图"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              )}
            </div>

            <div className="mt-3 max-w-2xl rounded-xl bg-zinc-900/90 px-4 py-2 text-center text-xs leading-relaxed text-zinc-100">
              {visuals.length > 1 && (
                <span className="mr-2 font-mono text-emerald-400">
                  {selectedIndex + 1}/{visuals.length}
                </span>
              )}
              <span>{activeVisual.captionZh}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default VocabDetailModal;
