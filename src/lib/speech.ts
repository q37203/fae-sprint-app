import type { AccentType, SpeechEngine } from '../types';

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

export interface SpeakTextOptions {
  accent: AccentType;
  rate: number;
  engine?: SpeechEngine;
  onEnd?: () => void;
  onError?: (msg: string) => void;
}

const MAX_ONLINE_CHUNK_LEN = 180;

// 复用单一 HTMLAudioElement，确保 iOS Safari 在点击回调内同步触发 play() 不被拦截
let sharedAudio: HTMLAudioElement | null = null;
// 模块级强引用当前 SpeechSynthesisUtterance，防止 iOS/Android 过早回收导致播报中断
let activeUtterance: SpeechSynthesisUtterance | null = null;
// 自增播放序号，彻底隔离快速连点造成的串音或旧回调误触发
let playSeq = 0;
let pendingSystemTimer: ReturnType<typeof setTimeout> | null = null;
let cachedVoices: SpeechSynthesisVoice[] = [];

function getSharedAudio(): HTMLAudioElement | null {
  if (typeof Audio === 'undefined') {
    return null;
  }
  if (!sharedAudio) {
    sharedAudio = new Audio();
    sharedAudio.preload = 'auto';
  }
  return sharedAudio;
}

function clampAudioRate(rate: number): number {
  const safe = Number.isFinite(rate) ? rate : 1;
  return Math.min(1.5, Math.max(0.6, safe));
}

function clampSystemRate(rate: number): number {
  const safe = Number.isFinite(rate) ? rate : 1;
  return Math.min(2, Math.max(0.5, safe));
}

function emitSpeechError(msg: string, onError?: (msg: string) => void): void {
  onError?.(msg);
  if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
    window.dispatchEvent(new CustomEvent('speech-error', { detail: msg }));
  }
}

function refreshVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return [];
  }
  try {
    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      cachedVoices = voices;
    }
  } catch {
    // 忽略部分 WebView 的异常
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

function isCloudGoogleVoice(voice: SpeechSynthesisVoice): boolean {
  return voice.localService === false && /google/i.test(voice.name);
}

/**
 * 严格优先挑选本地离线可用的英文语音（localService === true），
 * 严禁优先挑选国内手机无法连通的 Google 云端语音。
 */
function pickEnglishVoice(accent: AccentType): SpeechSynthesisVoice | undefined {
  const voices = refreshVoices();
  if (voices.length === 0) {
    return undefined;
  }

  const target = normalizeLang(accent);
  const localVoices = voices.filter((v) => v.localService === true);

  // 1. 优先精确匹配目标口音的本地语音
  const exactLocal = localVoices.filter((v) => normalizeLang(v.lang) === target);
  if (exactLocal.length > 0) {
    return exactLocal.find((v) => v.default) ?? exactLocal[0];
  }

  // 2. 匹配目标口音前缀的本地语音
  const prefixLocal = localVoices.filter((v) => normalizeLang(v.lang).startsWith(target));
  if (prefixLocal.length > 0) {
    return prefixLocal[0];
  }

  // 3. 回退到任意本地英文语音
  const anyLocalEnglish = localVoices.filter((v) => normalizeLang(v.lang).startsWith('en'));
  if (anyLocalEnglish.length > 0) {
    return anyLocalEnglish.find((v) => v.default) ?? anyLocalEnglish[0];
  }

  // 4. 仅在无任何 localService===true 英文语音时，兜底非 Google 云端英文语音
  const safeRemoteEnglish = voices.filter(
    (v) => normalizeLang(v.lang).startsWith('en') && !isCloudGoogleVoice(v),
  );
  if (safeRemoteEnglish.length > 0) {
    const exactRemote = safeRemoteEnglish.find((v) => normalizeLang(v.lang) === target);
    return exactRemote ?? safeRemoteEnglish[0];
  }

  // 5. 若仅剩不可靠的云端语音或无英文语音，返回 undefined 让系统依据 utterance.lang 自行处理
  return undefined;
}

/**
 * 将长句按标点或空格拆分为不超过 180 字符的片段，供在线音频引擎顺序朗读。
 */
export function splitSpeechChunks(
  text: string,
  maxLen: number = MAX_ONLINE_CHUNK_LEN,
): string[] {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized) {
    return [];
  }
  if (normalized.length <= maxLen) {
    return [normalized];
  }

  const chunks: string[] = [];
  let remaining = normalized;

  while (remaining.length > maxLen) {
    const slice = remaining.slice(0, maxLen);
    let splitAt = -1;

    // 优先在句子标点处切分
    for (let i = slice.length - 1; i >= 40; i--) {
      if (/[.!?;:,]/.test(slice[i])) {
        splitAt = i + 1;
        break;
      }
    }

    // 其次在空格处切分
    if (splitAt === -1) {
      const lastSpace = slice.lastIndexOf(' ');
      if (lastSpace >= 40) {
        splitAt = lastSpace;
      }
    }

    // 极端超长无空格串则按上限截断
    if (splitAt === -1) {
      splitAt = maxLen;
    }

    const head = remaining.slice(0, splitAt).trim();
    if (head) {
      chunks.push(head);
    }
    remaining = remaining.slice(splitAt).trim();
  }

  if (remaining) {
    chunks.push(remaining);
  }
  return chunks;
}

function buildOnlineVoiceUrl(chunk: string, accent: AccentType): string {
  // 配合 index.html 的 <meta name="referrer" content="no-referrer" />，百度翻译 TTS 国内直连支持单词、斜杠短语与长句
  const lan = accent === 'en-US' ? 'en' : 'uk';
  return `https://fanyi.baidu.com/gettts?lan=${lan}&text=${encodeURIComponent(chunk)}&spd=3&source=web`;
}

function clearPendingSystemTimer(): void {
  if (pendingSystemTimer !== null) {
    clearTimeout(pendingSystemTimer);
    pendingSystemTimer = null;
  }
}

function resetSharedAudio(): void {
  if (!sharedAudio) return;
  sharedAudio.onended = null;
  sharedAudio.onerror = null;
  sharedAudio.onloadedmetadata = null;
  sharedAudio.onplay = null;
  try {
    sharedAudio.pause();
  } catch {
    // 忽略暂停异常
  }
}

function cancelSystemSpeechOnly(): boolean {
  clearPendingSystemTimer();
  activeUtterance = null;
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }
  try {
    const synth = window.speechSynthesis;
    if (synth.speaking || synth.pending) {
      synth.cancel();
      return true;
    }
  } catch {
    // 忽略浏览器内部异常
  }
  return false;
}

/**
 * 立即停止在线音频与系统语音的播放。
 */
export function stopSpeaking(): void {
  playSeq += 1;
  resetSharedAudio();
  cancelSystemSpeechOnly();
}

function speakWithSystem(
  text: string,
  opts: SpeakTextOptions,
  seq: number,
  finishOnce: () => void,
): void {
  if (seq !== playSeq) {
    return;
  }

  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    emitSpeechError(
      '当前浏览器不支持系统语音，请联网后切换“自动”或“仅在线发音”。',
      opts.onError,
    );
    finishOnce();
    return;
  }

  try {
    const synth = window.speechSynthesis;
    const wasActive = cancelSystemSpeechOnly();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = opts.accent;
    utterance.rate = clampSystemRate(opts.rate);

    const voice = pickEnglishVoice(opts.accent);
    if (voice) {
      utterance.voice = voice;
    }

    activeUtterance = utterance;

    utterance.onend = () => {
      if (activeUtterance === utterance) {
        activeUtterance = null;
      }
      if (seq === playSeq) {
        finishOnce();
      }
    };

    utterance.onerror = (event) => {
      if (activeUtterance === utterance) {
        activeUtterance = null;
      }
      if (seq !== playSeq) {
        return;
      }
      const errCode = (event as SpeechSynthesisErrorEvent | undefined)?.error ?? '';
      if (errCode !== 'canceled' && errCode !== 'interrupted') {
        emitSpeechError(
          '手机处于静音或离线无英文语音包，请检查音量开关或联网后切换在线发音。',
          opts.onError,
        );
      }
      finishOnce();
    };

    const startSpeak = () => {
      if (seq !== playSeq) return;
      try {
        if (synth.paused) {
          synth.resume();
        }
        synth.speak(utterance);
        if (synth.paused) {
          synth.resume();
        }
      } catch {
        emitSpeechError(
          '手机处于静音或离线无英文语音包，请检查音量开关或联网后切换在线发音。',
          opts.onError,
        );
        finishOnce();
      }
    };

    // 仅在刚 cancel 掉前一条播报时做 35ms 保护防移动端同步吞音；常态保持同步触发兼容 iOS
    if (wasActive) {
      pendingSystemTimer = setTimeout(() => {
        pendingSystemTimer = null;
        startSpeak();
      }, 35);
    } else {
      startSpeak();
    }
  } catch {
    emitSpeechError(
      '手机处于静音或离线无英文语音包，请检查音量开关或联网后切换在线发音。',
      opts.onError,
    );
    finishOnce();
  }
}

function speakWithOnline(
  chunks: string[],
  opts: SpeakTextOptions,
  seq: number,
  allowFallbackToSystem: boolean,
  finishOnce: () => void,
): void {
  const audio = getSharedAudio();
  if (!audio) {
    if (allowFallbackToSystem) {
      speakWithSystem(chunks.join(' '), opts, seq, finishOnce);
    } else {
      emitSpeechError('当前环境不支持在线音频播放，请在设置中切换为“自动”模式。', opts.onError);
      finishOnce();
    }
    return;
  }

  const rate = clampAudioRate(opts.rate);
  let index = 0;
  let fellBack = false;

  const handleFailure = () => {
    if (seq !== playSeq || fellBack) {
      return;
    }
    resetSharedAudio();
    if (allowFallbackToSystem) {
      fellBack = true;
      const remainingText = chunks.slice(index).join(' ');
      speakWithSystem(remainingText, opts, seq, finishOnce);
    } else {
      emitSpeechError(
        '在线发音播放失败，请检查网络连接或手机静音开关，也可在设置中切回“自动”模式。',
        opts.onError,
      );
      finishOnce();
    }
  };

  const playChunk = (chunkIdx: number) => {
    if (seq !== playSeq) {
      return;
    }
    if (chunkIdx >= chunks.length) {
      resetSharedAudio();
      finishOnce();
      return;
    }

    index = chunkIdx;
    const chunk = chunks[chunkIdx];
    const url = buildOnlineVoiceUrl(chunk, opts.accent);

    resetSharedAudio();
    audio.src = url;
    audio.playbackRate = rate;

    audio.onloadedmetadata = () => {
      if (seq === playSeq && sharedAudio) {
        sharedAudio.playbackRate = rate;
      }
    };

    audio.onplay = () => {
      if (seq === playSeq && sharedAudio) {
        sharedAudio.playbackRate = rate;
      }
    };

    audio.onended = () => {
      if (seq !== playSeq) return;
      playChunk(chunkIdx + 1);
    };

    audio.onerror = () => {
      handleFailure();
    };

    try {
      // 在点击回调内同步调用 audio.play()，满足 iOS Safari 用户手势策略
      const playResult = audio.play();
      if (playResult && typeof playResult.catch === 'function') {
        playResult.catch(() => {
          handleFailure();
        });
      }
    } catch {
      handleFailure();
    }
  };

  playChunk(0);
}

/**
 * 双引擎英文朗读：
 * - auto（默认）：优先国内直连在线音频（fanyi.baidu.com/gettts，适配手机与 iOS Safari），离线或播放失败自动降级到本地系统 TTS
 * - online：仅使用在线音频
 * - system：仅使用修复后的本地系统 TTS
 */
export function speakText(text: string, opts: SpeakTextOptions): void {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) {
    opts.onEnd?.();
    return;
  }

  playSeq += 1;
  const seq = playSeq;
  let ended = false;
  const finishOnce = () => {
    if (!ended) {
      ended = true;
      opts.onEnd?.();
    }
  };

  // 先清理旧播放，但对共享 Audio 仅暂停不销毁以保留手势授权
  resetSharedAudio();

  const engine: SpeechEngine = opts.engine ?? 'auto';
  const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;

  if (engine === 'system') {
    speakWithSystem(cleaned, opts, seq, finishOnce);
    return;
  }

  if (isOffline) {
    if (engine === 'auto') {
      speakWithSystem(cleaned, opts, seq, finishOnce);
    } else {
      emitSpeechError(
        '当前处于离线状态，无法使用在线发音，请在设置中切换“自动”或“仅系统本地”。',
        opts.onError,
      );
      finishOnce();
    }
    return;
  }

  // 在线播报前清理可能残留的系统朗读
  cancelSystemSpeechOnly();
  const chunks = splitSpeechChunks(cleaned, MAX_ONLINE_CHUNK_LEN);
  speakWithOnline(chunks, opts, seq, engine === 'auto', finishOnce);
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
