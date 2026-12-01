import type { ChapterId, Locale, Settings } from '../engine/types';
import { CHAPTERS } from '../engine/types';
import { CARD_IDS } from '../levels/handbook';
import { DEFAULT_SETTINGS } from '../engine/reducer';

/* 浏览器能力的封装：全部“可能失败”，失败时降级，不影响游玩。 */

const KEY = 'protocol-ghost:settings:v1';

export function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/** 读取设置。存储不可用或数据非法时回落到默认值（把存储内容当不可信输入）。 */
export function loadSettings(): Settings {
  const base: Settings = {
    ...DEFAULT_SETTINGS,
    locale: navigator.language?.toLowerCase().startsWith('zh') ? 'zh' : 'en',
    reducedMotion: prefersReducedMotion(),
  };
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return base;
    const v = JSON.parse(raw) as Record<string, unknown>;
    const locale: Locale = v.locale === 'en' || v.locale === 'zh' ? v.locale : base.locale;
    return {
      locale,
      reducedMotion: typeof v.reducedMotion === 'boolean' ? v.reducedMotion || base.reducedMotion : base.reducedMotion,
      sound: typeof v.sound === 'boolean' ? v.sound : base.sound,
      relaxed: typeof v.relaxed === 'boolean' ? v.relaxed : base.relaxed,
      unlockAll: typeof v.unlockAll === 'boolean' ? v.unlockAll : base.unlockAll,
    };
  } catch {
    return base;
  }
}

export function saveSettings(s: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* 存储不可用：仅在本次会话内生效 */
  }
}

/* ---------- 进度：只存“已通关的章节”，带版本号；读到非法数据就当没有 ---------- */

const PROGRESS_KEY = 'protocol-ghost:progress';
const PROGRESS_VERSION = 1;

export interface Progress {
  cleared: ChapterId[];
  best: Partial<Record<ChapterId, number>>;
  handbook: string[];
}

const EMPTY: Progress = { cleared: [], best: {}, handbook: [] };

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return EMPTY;
    const v = JSON.parse(raw) as { v?: unknown; cleared?: unknown; best?: unknown; handbook?: unknown };
    if (v.v !== PROGRESS_VERSION || !Array.isArray(v.cleared)) return EMPTY;
    const best: Progress['best'] = {};
    if (v.best && typeof v.best === 'object') {
      for (const c of CHAPTERS) {
        const n = (v.best as Record<string, unknown>)[c];
        if (typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 3) best[c] = n;
      }
    }
    return {
      cleared: CHAPTERS.filter((c) => (v.cleared as unknown[]).includes(c)),
      best,
      handbook: Array.isArray(v.handbook) ? CARD_IDS.filter((id) => (v.handbook as unknown[]).includes(id)) : [],
    };
  } catch {
    return EMPTY;
  }
}

export function saveProgress(p: Progress): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify({ v: PROGRESS_VERSION, ...p }));
  } catch {
    /* 存储不可用：进度只在本次会话内有效 */
  }
}

/* ---------- 音效：全部用 WebAudio 现场合成，没有外部音频文件 ----------
 * 只在玩家操作之后才创建 AudioContext；任何失败都退化为无声。
 * 音效只是氛围与反馈，从不携带线索。音量很低。 */

export type Sfx = 'click' | 'error' | 'haunt' | 'dispel' | 'sms' | 'chat' | 'card' | 'ok';

let ctx: AudioContext | null = null;
let audioBroken = false;

function audio(): AudioContext | null {
  if (audioBroken) return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    audioBroken = true;
    return null;
  }
}

/**
 * 整体音量。离线测量（scripts/sfx-check.mjs）显示原来的峰值只有 −29 到 −37 dBFS，常规音量下几乎听不见；
 * 乘 3.5（约 +11 dB）后峰值在 −18 到 −26 dBFS，几个音叠在一起也不会削波。
 */
const MASTER = 3.5;

/** 一个简单的音：振荡器 + 包络 */
function tone(a: BaseAudioContext, o: { type: OscillatorType; f0: number; f1?: number; at?: number; dur: number; vol?: number; vib?: number }) {
  const t = a.currentTime + (o.at ?? 0);
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = o.type;
  osc.frequency.setValueAtTime(o.f0, t);
  if (o.f1) osc.frequency.exponentialRampToValueAtTime(o.f1, t + o.dur);
  if (o.vib) {
    const lfo = a.createOscillator();
    const lg = a.createGain();
    lfo.frequency.value = o.vib;
    lg.gain.value = o.f0 * 0.04;
    lfo.connect(lg).connect(osc.frequency);
    lfo.start(t);
    lfo.stop(t + o.dur);
  }
  const v = (o.vol ?? 0.04) * MASTER;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
  osc.connect(g).connect(a.destination);
  osc.start(t);
  osc.stop(t + o.dur + 0.02);
}

export function sfx(kind: Sfx): void {
  const a = audio();
  if (!a) return;
  try {
    playSfxOn(a, kind);
  } catch {
    audioBroken = true;
  }
}

/** 把一个音效排进给定的音频上下文。开发脚本用 OfflineAudioContext 调它来离线渲染、测量音量 */
export function playSfxOn(a: BaseAudioContext, kind: Sfx): void {
  {
    switch (kind) {
      case 'click':
        tone(a, { type: 'square', f0: 900, f1: 600, dur: 0.04, vol: 0.015 });
        break;
      case 'error':
        // 原来 180→140 Hz：一半能量在 250 Hz 以下，笔记本和手机扬声器放不出来
        tone(a, { type: 'sawtooth', f0: 330, f1: 247, dur: 0.18, vol: 0.022 });
        break;
      case 'haunt':
        // 幽灵的“呜——”：低音滑上去再下来，带颤音
        tone(a, { type: 'sine', f0: 330, f1: 494, dur: 0.5, vol: 0.035, vib: 6 });
        tone(a, { type: 'sine', f0: 494, f1: 294, at: 0.45, dur: 0.6, vol: 0.03, vib: 5 });
        break;
      case 'dispel':
        [523, 659, 784, 1047].forEach((f, i) => tone(a, { type: 'triangle', f0: f, at: i * 0.08, dur: 0.35, vol: 0.03 }));
        break;
      case 'sms':
        // 妈妈的短信最重要：原来是 120 Hz 的嗡嗡声，七成能量在小扬声器放不出的低频；改成手机提示音式的两声
        tone(a, { type: 'triangle', f0: 1175, dur: 0.11, vol: 0.03 });
        tone(a, { type: 'triangle', f0: 1175, at: 0.16, dur: 0.11, vol: 0.03 });
        tone(a, { type: 'square', f0: 587, dur: 0.11, vol: 0.008 });
        tone(a, { type: 'square', f0: 587, at: 0.16, dur: 0.11, vol: 0.008 });
        break;
      case 'chat':
        tone(a, { type: 'sine', f0: 880, f1: 1320, dur: 0.09, vol: 0.025 });
        break;
      case 'card':
        tone(a, { type: 'triangle', f0: 660, dur: 0.12, vol: 0.025 });
        tone(a, { type: 'triangle', f0: 990, at: 0.1, dur: 0.2, vol: 0.025 });
        break;
      case 'ok':
        tone(a, { type: 'triangle', f0: 520, f1: 780, dur: 0.16, vol: 0.03 });
        break;
    }
  }
}

/** 兼容旧调用 */
export const blip = (k: 'ok' | 'soft') => sfx(k === 'ok' ? 'ok' : 'click');

/* ---------- 全屏：只在玩家操作后请求；失败返回 false ---------- */

export const fullscreenSupported = () =>
  typeof document !== 'undefined' && document.fullscreenEnabled === true;

export async function toggleFullscreen(): Promise<boolean> {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
    return true;
  } catch {
    return false;
  }
}
