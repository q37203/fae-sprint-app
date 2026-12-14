import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Mic,
  RotateCcw,
  Save,
  Square,
} from 'lucide-react';
import { saveRecording } from '../lib/audioDb';
import type { RecordingMeta } from '../types';

export interface AudioRecorderInlineProps {
  label?: string;
  defaultTitle?: string;
  week?: number;
  tag?: 'call' | 'training' | 'phrase';
  saveToLibrary?: boolean;
  onSaved?: () => void;
  compact?: boolean;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function pickSupportedMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  for (const mime of candidates) {
    if (typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return '';
}

export function AudioRecorderInline({
  label,
  defaultTitle,
  week = 1,
  tag = 'phrase',
  saveToLibrary = false,
  onSaved,
  compact = false,
}: AudioRecorderInlineProps) {
  const isSupported =
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    !!navigator.mediaDevices?.getUserMedia &&
    typeof MediaRecorder !== 'undefined';

  const [status, setStatus] = useState<'idle' | 'recording' | 'recorded'>('idle');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [title, setTitle] = useState(defaultTitle || label || '口语实战录音');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);
  const elapsedRef = useRef(0);

  useEffect(() => {
    setTitle(defaultTitle || label || '口语实战录音');
  }, [defaultTitle, label]);

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const revokeUrl = () => {
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
  };

  useEffect(() => {
    return () => {
      clearTimer();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // 忽略卸载清理时的异常
        }
      }
      stopStream();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [audioUrl]);

  const startRecording = async () => {
    setErrorMsg(null);
    setSavedNotice(false);

    if (!isSupported) {
      setErrorMsg('当前浏览器不支持录音，请使用新版 Chrome / Edge / Safari 并在 HTTPS 环境下打开。');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = pickSupportedMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        clearTimer();
        stopStream();
        const finalType = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: finalType });
        revokeUrl();
        const nextUrl = URL.createObjectURL(blob);
        setRecordedBlob(blob);
        setAudioUrl(nextUrl);
        setStatus('recorded');
      };

      recorder.onerror = () => {
        clearTimer();
        stopStream();
        setStatus('idle');
        setErrorMsg('录音过程出现异常，请重新尝试。');
      };

      elapsedRef.current = 0;
      setElapsedSec(0);
      recorder.start(250);
      setStatus('recording');

      timerRef.current = window.setInterval(() => {
        elapsedRef.current += 1;
        setElapsedSec(elapsedRef.current);
      }, 1000);
    } catch (err) {
      stopStream();
      clearTimer();
      setStatus('idle');
      const name = err instanceof DOMException ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setErrorMsg('未获得麦克风权限：请在浏览器地址栏允许访问麦克风后重试。');
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setErrorMsg('未检测到可用麦克风设备，请检查耳机或系统音频输入设置。');
      } else if (name === 'SecurityError' || (typeof window !== 'undefined' && !window.isSecureContext)) {
        setErrorMsg('手机或非本机访问需通过 HTTPS 站点才能使用麦克风录音功能。');
      } else {
        setErrorMsg('无法启动录音，请确认麦克风未被其他应用占用。');
      }
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    } else {
      clearTimer();
      stopStream();
      setStatus('idle');
    }
  };

  const resetRecording = () => {
    revokeUrl();
    setAudioUrl(null);
    setRecordedBlob(null);
    setElapsedSec(0);
    elapsedRef.current = 0;
    setSavedNotice(false);
    setErrorMsg(null);
    setStatus('idle');
  };

  const handleSaveToLibrary = async () => {
    if (!recordedBlob || saving) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      const meta: RecordingMeta = {
        id: `rec-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: title.trim() || defaultTitle || label || '口语实战录音',
        week,
        tag,
        durationSec: Math.max(1, elapsedRef.current || elapsedSec),
        mimeType: recordedBlob.type || 'audio/webm',
        createdAt: new Date().toISOString(),
      };
      await saveRecording(meta, recordedBlob);
      setSavedNotice(true);
      onSaved?.();
    } catch {
      setErrorMsg('保存到本地录音库失败，请检查浏览器存储空间是否充足。');
    } finally {
      setSaving(false);
    }
  };

  if (!isSupported) {
    return (
      <div
        className={`flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-200 ${
          compact ? 'px-3 py-2 text-xs' : 'p-3.5 text-sm'
        }`}
      >
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          当前浏览器环境不支持网页录音（移动设备请通过 HTTPS 网址或 localhost 打开以启用麦克风）。
        </span>
      </div>
    );
  }

  return (
    <div
      className={`rounded-xl border border-zinc-200 bg-zinc-50/80 dark:border-zinc-800 dark:bg-zinc-900/70 ${
        compact ? 'p-2.5' : 'p-4'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        {label && (
          <span
            className={`font-medium text-zinc-700 dark:text-zinc-200 ${
              compact ? 'text-xs' : 'text-sm'
            }`}
          >
            {label}
          </span>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {status === 'idle' && (
            <button
              type="button"
              onClick={startRecording}
              className={`inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 font-medium text-white shadow-xs transition hover:bg-emerald-500 active:scale-[0.98] ${
                compact ? 'px-2.5 py-1.5 text-xs' : 'px-3.5 py-2 text-sm'
              }`}
            >
              <Mic className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
              <span>开始跟读录音</span>
            </button>
          )}

          {status === 'recording' && (
            <>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 font-mono text-xs font-semibold text-rose-600 tabular-nums dark:text-rose-400">
                <span className="h-2 w-2 animate-pulse rounded-full bg-rose-500" />
                <span>录制中 {formatDuration(elapsedSec)}</span>
              </span>
              <button
                type="button"
                onClick={stopRecording}
                className={`inline-flex items-center gap-1.5 rounded-lg bg-rose-600 font-medium text-white transition hover:bg-rose-500 ${
                  compact ? 'px-2.5 py-1.5 text-xs' : 'px-3.5 py-2 text-sm'
                }`}
              >
                <Square className={compact ? 'h-3 w-3 fill-current' : 'h-3.5 w-3.5 fill-current'} />
                <span>停止录制</span>
              </button>
            </>
          )}

          {status === 'recorded' && (
            <>
              <span className="rounded-md bg-zinc-200/80 px-2 py-0.5 font-mono text-xs text-zinc-700 tabular-nums dark:bg-zinc-800 dark:text-zinc-300">
                时长 {formatDuration(elapsedSec)}
              </span>
              <button
                type="button"
                onClick={resetRecording}
                className={`inline-flex items-center gap-1 rounded-lg border border-zinc-300 bg-white font-medium text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700 ${
                  compact ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-xs'
                }`}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>重录</span>
              </button>
            </>
          )}
        </div>
      </div>

      {status === 'recorded' && audioUrl && (
        <div className="mt-2.5 space-y-2.5">
          <audio
            controls
            src={audioUrl}
            className="h-9 w-full rounded-lg accent-emerald-600"
          />

          {saveToLibrary && (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setSavedNotice(false);
                }}
                placeholder="给这段录音起个标题..."
                className="min-w-0 flex-1 rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
              <button
                type="button"
                disabled={saving || savedNotice}
                onClick={handleSaveToLibrary}
                className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  savedNotice
                    ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-60'
                }`}
              >
                {savedNotice ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>已存入录音库</span>
                  </>
                ) : (
                  <>
                    <Save className="h-3.5 w-3.5" />
                    <span>{saving ? '保存中...' : '存入录音库'}</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}

      {errorMsg && (
        <div className="mt-2 flex items-start gap-1.5 text-xs text-rose-600 dark:text-rose-400">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
    </div>
  );
}

export default AudioRecorderInline;
