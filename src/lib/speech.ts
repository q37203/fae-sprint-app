import type { AccentType } from '../types';

interface SpeechRecognitionAlternativeLike {
  readonly transcript: string;
  readonly confidence: number;
}

interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultListLike {
  readonly length: number;
  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike {
  readonly error: string;
  readonly message?: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

interface WindowWithSpeechRecognition extends Window {
  SpeechRecognition?: SpeechRecognitionCtor;
  webkitSpeechRecognition?: SpeechRecognitionCtor;
}

let cachedVoices: SpeechSynthesisVoice[] = [];

function refreshVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return [];
  }
  const voices = window.speechSynthesis.getVoices();
  if (voices.length > 0) {
    cachedVoices = voices;
  }
  return cachedVoices;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  refreshVoices();
  window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices);
}

function normalizeLang(lang: string): string {
  return lang.replace('_', '-').toLowerCase();
}

function pickEnglishVoice(accent: AccentType): SpeechSynthesisVoice | undefined {
  const voices = refreshVoices();
  if (voices.length === 0) {
    return undefined;
  }

  const target = normalizeLang(accent);

  // 1. 优先精确匹配指定地区口音（如 en-US / en-GB / en-AU）
  const exactMatches = voices.filter((v) => normalizeLang(v.lang) === target);
  if (exactMatches.length > 0) {
    const preferred = exactMatches.find((v) =>
      /natural|neural|google|microsoft|samantha|daniel|karen/i.test(v.name),
    );
    return preferred ?? exactMatches[0];
  }

  // 2. 匹配以相同地区前缀开头的语音
  const prefixMatches = voices.filter((v) => normalizeLang(v.lang).startsWith(target));
  if (prefixMatches.length > 0) {
    return prefixMatches[0];
  }

  // 3. 优雅回退至任意英文语音
  const anyEnglish = voices.filter((v) => normalizeLang(v.lang).startsWith('en'));
  if (anyEnglish.length > 0) {
    const preferred = anyEnglish.find((v) => v.default) ?? anyEnglish[0];
    return preferred;
  }

  return undefined;
}

/**
 * 使用浏览器 Web Speech Synthesis 朗读英文文本。
 * 每次朗读前自动 cancel() 防止语音队列堆积，并优先匹配目标口音。
 */
export function speakText(
  text: string,
  opts: { accent: AccentType; rate: number; onEnd?: () => void },
): void {
  const cleaned = text.trim();
  if (!cleaned || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    opts.onEnd?.();
    return;
  }

  try {
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(cleaned);
    utterance.lang = opts.accent;
    utterance.rate = Math.min(2, Math.max(0.5, Number.isFinite(opts.rate) ? opts.rate : 1));

    const voice = pickEnglishVoice(opts.accent);
    if (voice) {
      utterance.voice = voice;
    }

    let ended = false;
    const finish = () => {
      if (!ended) {
        ended = true;
        opts.onEnd?.();
      }
    };

    utterance.onend = finish;
    utterance.onerror = finish;

    window.speechSynthesis.speak(utterance);
  } catch {
    opts.onEnd?.();
  }
}

/**
 * 立即停止当前所有正在朗读或排队中的语音。
 */
export function stopSpeaking(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return;
  }
  try {
    window.speechSynthesis.cancel();
  } catch {
    // 忽略浏览器内部异常
  }
}

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const win = window as WindowWithSpeechRecognition;
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

/**
 * 检测当前浏览器是否支持 Web Speech API 语音识别（兼容 SpeechRecognition 与 webkitSpeechRecognition）。
 */
export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

function formatRecognitionError(code: string): string {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return '未获得麦克风权限，请在浏览器地址栏允许麦克风访问（手机端需使用 HTTPS）。';
    case 'no-speech':
      return '未检测到语音输入，请靠近麦克风再试一次。';
    case 'audio-capture':
      return '未检测到可用麦克风设备，请检查硬件连接。';
    case 'network':
      return '语音识别服务连接失败，请检查网络或切换为文字输入。';
    case 'aborted':
      return '语音识别已停止。';
    default:
      return `语音识别出现异常（${code}），请重试或改用文字输入。`;
  }
}

/**
 * 启动浏览器语音识别，返回 stop() 控制句柄。
 */
export function startListening(opts: {
  lang?: string;
  onResult: (text: string, isFinal: boolean) => void;
  onError?: (err: string) => void;
  onEnd?: () => void;
}): { stop: () => void } {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) {
    opts.onError?.('当前浏览器不支持语音识别，建议使用桌面或移动端 Chrome / Edge 浏览器。');
    opts.onEnd?.();
    return { stop: () => {} };
  }

  let stopped = false;
  let endedCalled = false;
  const finish = () => {
    if (!endedCalled) {
      endedCalled = true;
      opts.onEnd?.();
    }
  };

  try {
    const recognition = new Ctor();
    recognition.lang = opts.lang ?? 'en-US';
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      let combined = '';
      let isFinal = false;
      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i];
        if (res && res[0]?.transcript) {
          combined += res[0].transcript;
        }
        if (res?.isFinal) {
          isFinal = true;
        }
      }
      const trimmed = combined.trim();
      if (trimmed) {
        opts.onResult(trimmed, isFinal);
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
      if (event.error === 'aborted' && stopped) {
        return;
      }
      opts.onError?.(formatRecognitionError(event.error));
    };

    recognition.onend = () => {
      finish();
    };

    recognition.start();

    return {
      stop: () => {
        if (stopped) return;
        stopped = true;
        try {
          recognition.stop();
        } catch {
          finish();
        }
      },
    };
  } catch {
    opts.onError?.('启动语音识别失败，请检查麦克风权限后重试。');
    finish();
    return { stop: () => {} };
  }
}
