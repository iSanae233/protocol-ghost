import type { ChapterId, ChapterState, GameState, Observation } from '../engine/types';
import { CHAPTERS } from '../engine/types';
import { isUnlocked } from '../engine/reducer';
import { LEVELS } from '../levels';
import {
  EXCEPTION_ID,
  EXT_RULE,
  IPS,
  POLICY_ID,
  TARGET,
  advertisesQuic,
  brokenAssets,
  extInstalled,
  pageKind,
  type PageKind,
  PROXY_ADDR,
} from '../levels/world';
import { CARDS } from '../levels/handbook';
import { walkChat, type Who } from '../levels/chat';
import { TRUTH } from '../truth/dns';

export const cur = (s: GameState): ChapterState => s.chapters[s.current];

export const chapterIndex = (c: ChapterId) => CHAPTERS.indexOf(c);

/* ---------- 标题：章节列表 ---------- */

export function chapterList(s: GameState) {
  return CHAPTERS.map((c) => ({
    id: c,
    unlocked: isUnlocked(s.cleared, c, s.settings.unlockAll),
    cleared: s.cleared.includes(c),
    stars: s.best[c] ?? 0,
  }));
}

/* ---------- 浏览器 ---------- */

export const pageFor = (s: GameState, d: string): PageKind => pageKind(s.current, cur(s), d);
export const bookmarks = (s: GameState) => LEVELS[s.current].bookmarks;
export const hasExtension = (s: GameState) => extInstalled(s.current);

export interface NetRow {
  name: string;
  proto: string;
  status: string;
  /** 文案键，用于状态列的说明 */
  noteKey?: string;
  tone: 'ok' | 'bad' | 'warn';
}

/** 开发者工具 · 网络：显示当前页面最近一次加载的请求。与引擎同源。 */
export function netRows(s: GameState, d: string): NetRow[] {
  const ch = cur(s);
  if (ch.lastVisit?.domain !== d) return [];
  const kind = pageFor(s, d);
  if (kind === 'nxdomain') return [{ name: d, proto: '—', status: 'net::ERR_NAME_NOT_RESOLVED', tone: 'bad' }];
  if (kind === 'proxy') return [{ name: d, proto: '—', status: 'net::ERR_PROXY_CONNECTION_FAILED', noteKey: 'net.viaProxy', tone: 'bad' }];
  if (kind === 'refused') return [{ name: d, proto: '—', status: 'net::ERR_CONNECTION_REFUSED', noteKey: 'net.remote127', tone: 'bad' }];
  if (kind === 'portal') return [{ name: d, proto: 'http/1.1', status: '302 → portal.pumpkincafe.lan', noteKey: 'net.redirected', tone: 'warn' }];
  if (kind === 'reset') return [{ name: d, proto: 'h2', status: 'net::ERR_CONNECTION_RESET', tone: 'bad' }];
  const rows: NetRow[] = [];
  if (d === 'event.test' && ch.eventLoad) {
    if (ch.eventLoad.quic)
      rows.push({ name: d, proto: 'h3 (QUIC)', status: 'QUIC_HANDSHAKE_FAILED', noteKey: 'net.fallback', tone: 'warn' });
    rows.push({ name: d, proto: 'h2', status: '200', noteKey: 'net.document', tone: 'ok' });
    rows.push({ name: 'style.css', proto: 'h2', status: '200', tone: 'ok' });
    rows.push(
      ch.eventLoad.script
        ? { name: 'join.js', proto: 'h2', status: '200', tone: 'ok' }
        : { name: 'join.js', proto: '—', status: 'net::ERR_BLOCKED_BY_CLIENT', tone: 'bad' },
    );
    return rows;
  }
  rows.push({ name: d, proto: 'h2', status: '200', noteKey: 'net.document', tone: 'ok' });
  for (const a of LEVEL_ASSETS(s, d)) rows.push(a);
  return rows;
}

/** 页面依赖的子资源（第一天的百科图片与出装数据） */
function LEVEL_ASSETS(s: GameState, d: string): NetRow[] {
  if (d !== 'gamewiki.test') return [];
  const broken = brokenAssets(s.current, cur(s), d);
  return [
    { name: 'style.css', proto: 'h2', status: '200', tone: 'ok' },
    ...['img.gamewiki.test/hero.png', 'img.gamewiki.test/build.json'].map(
      (name): NetRow =>
        broken.length
          ? { name, proto: '—', status: 'net::ERR_NAME_NOT_RESOLVED', tone: 'bad' }
          : { name, proto: 'h2', status: '200', tone: 'ok' },
    ),
  ];
}

export const pageBroken = (s: GameState, d: string) => brokenAssets(s.current, cur(s), d);

export interface ConsoleLine {
  key: string;
  tone: 'info' | 'warn' | 'error';
  params?: Record<string, string>;
}

export function consoleLines(s: GameState, d: string): ConsoleLine[] {
  const ch = cur(s);
  if (ch.lastVisit?.domain !== d) return [];
  const kind = pageFor(s, d);
  if (kind === 'nxdomain') return [{ key: 'con.nx', tone: 'error', params: { domain: d } }];
  if (kind === 'proxy') return [{ key: 'con.proxy', tone: 'error', params: { proxy: PROXY_ADDR } }];
  if (kind === 'refused') return [{ key: 'con.refused', tone: 'error', params: { domain: d } }];
  if (kind === 'portal') return [{ key: 'con.portal', tone: 'warn', params: { domain: d } }];
  if (kind === 'reset') return [{ key: 'con.reset', tone: 'error', params: { domain: d } }];
  const out: ConsoleLine[] = [];
  if (pageBroken(s, d).length) out.push({ key: 'con.asset', tone: 'error', params: { asset: pageBroken(s, d)[0] } });
  if (d === 'event.test' && ch.eventLoad) {
    if (ch.eventLoad.quic) out.push({ key: 'con.quic', tone: 'info' });
    if (!ch.eventLoad.script) out.push({ key: 'con.blocked', tone: 'error' });
    if (!ch.eventLoad.script && ch.observed['console.join']) out.push({ key: 'con.join', tone: 'error' });
  }
  return out;
}

/** 扩展弹窗：当前页面被拦截的项目 */
export function extBlocked(s: GameState): { item: string; rule: string }[] {
  const ch = cur(s);
  if (!hasExtension(s) || ch.lastVisit?.domain !== 'event.test' || !ch.eventLoad || ch.eventLoad.script) return [];
  if (ch.extMode !== 'none') return [];
  return [{ item: 'event.test/static/join.js', rule: EXT_RULE }];
}

export const usesQuic = (d: string) => advertisesQuic(d);

/* ---------- 路由器拦截记录 ---------- */

export interface LogRow {
  domain: string;
  action: 'block' | 'allow' | 'allow-ex';
}

export function logRows(s: GameState): LogRow[] {
  return cur(s).lookups.map((l) => {
    const [domain, action] = l.split(':');
    return { domain, action: action as LogRow['action'] };
  });
}

/* ---------- 游戏内时间 ---------- */

export const hhmm = (m: number) =>
  `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

export interface ClockView {
  label: string;
  start: string;
  home: string;
  used: number;
  remaining: number;
  /** 0 无预警；1 第一次短信；2 快到家 */
  warn: 0 | 1 | 2;
  relaxed: boolean;
}

export function clockView(s: GameState): ClockView {
  const ch = cur(s);
  const { start, budget, warnAt } = LEVELS[s.current].clock;
  const remaining = Math.max(0, budget - ch.now);
  const calm = ch.verified || s.settings.relaxed || ch.status !== 'investigating';
  const warn: ClockView['warn'] = calm ? 0 : remaining <= warnAt[1] ? 2 : remaining <= warnAt[0] ? 1 : 0;
  return {
    label: hhmm(start + ch.now),
    start: hhmm(start),
    home: hhmm(start + budget),
    used: ch.now,
    remaining,
    warn,
    relaxed: s.settings.relaxed,
  };
}

/* ---------- 群聊：Galgame 式分支对话；链接可以直接在浏览器打开 ---------- */

export interface ChatMsg {
  id: string;
  who: Who;
  key: string;
  time?: string;
  link?: string;
}

export function chatView(s: GameState): { msgs: ChatMsg[]; options: { id: string; key: string }[] } {
  const { lines, options } = walkChat(s.current, cur(s));
  return {
    msgs: lines.map((m, i) => ({ ...m, id: `${s.current}.${i}` })),
    options: options.map((o) => ({ id: o.id, key: o.key })),
  };
}

export const chatMessages = (s: GameState) => chatView(s).msgs;

/* ---------- 下一步与提示（不说出原因） ---------- */

export function nextStepKey(s: GameState): string {
  const ch = cur(s);
  if (ch.status !== 'investigating') return 'step.done';
  return LEVELS[s.current].nextStep(ch);
}

export function hintKey(s: GameState): string | null {
  const lv = cur(s).hintLevel;
  return lv > 0 ? `hint.${s.current}.${lv}` : null;
}

/* ---------- 复盘 ---------- */

export interface DebriefView {
  chapter: ChapterId;
  flow: { key: string; tone?: 'bad' | 'good' | 'detour' }[];
  truth: string[];
  lessons: string[];
  /** 玩家这一局里实际看到的关键结果（自动整理，不需要玩家收集） */
  seen: Observation[];
  after: Observation | null;
  notes: string[];
  stars: { precise: boolean; grounded: boolean };
  usedHints: number;
  params: Record<string, string>;
  used: number;
  left: number;
  isLast: boolean;
}

/** 仅在通关后才读取真值；其他阶段返回 null。 */
export function debriefView(s: GameState): DebriefView | null {
  const ch = cur(s);
  if (ch.status !== 'cleared') return null;
  const lv = LEVELS[s.current];
  const t = TRUTH[s.current];
  return {
    chapter: s.current,
    flow: t.flow,
    truth: t.truth,
    lessons: t.lessons,
    seen: lv.seenOrder.map((id) => ch.observed[id]).filter(Boolean),
    after: ch.observed[lv.afterId] ?? null,
    notes: lv.notes(ch),
    stars: lv.stars(ch),
    usedHints: ch.hintLevel,
    params: {
      policy: POLICY_ID,
      ex: EXCEPTION_ID,
      rule: EXT_RULE,
      ip: IPS[TARGET[s.current]],
      wikiIp: IPS['gamewiki.test'],
      comIp: IPS['community.test'],
    },
    used: ch.now,
    left: Math.max(0, lv.clock.budget - ch.now),
    isLast: chapterIndex(s.current) === CHAPTERS.length - 1,
  };
}

/* ---------- 怪谈手册 ---------- */

export function handbookView(s: GameState) {
  return CARDS.map((c) => ({ id: c.id, group: c.group, unlocked: s.handbook.includes(c.id) }));
}

/* ---------- 闹鬼程度：随游戏内时间加深，通关后散去 ---------- */

/**
 * 0 平静 / 1 有点怪 / 2 天色变暗 / 3 快到家了。
 * 只由时间决定，和故障原因无关，所以不会泄露答案。
 */
export function spookLevel(s: GameState): 0 | 1 | 2 | 3 {
  const ch = cur(s);
  if (ch.verified || ch.status !== 'investigating') return 0;
  const r = ch.now / LEVELS[s.current].clock.budget;
  return r >= 0.85 ? 3 : r >= 0.6 ? 2 : r >= 0.3 ? 1 : 0;
}

/**
 * 已经被玩家看到、还没解决的故障，留在了哪个应用里（幽灵漂在那个窗口上）。
 * 只看玩家已触发的观察，不会提前暴露原因。
 */
export function hauntedApps(s: GameState): { browser: boolean; terminal: boolean } {
  const ch = cur(s);
  if (ch.verified) return { browser: false, terminal: false };
  const ids = Object.keys(ch.observed);
  return {
    browser: ids.some(
      (id) =>
        /^visit\..*\.(fail|reset|partial|certdate|lossy|refused|proxy|portal|udp|lag)$/.test(id) ||
        ['console.join', 'voice.bad', 'visit.fake', 'voice.udp', 'voice.lag', 'router.unreach'].includes(id),
    ),
    terminal: ids.some((id) => /^(probe\..*\.(reset|nx|notyet|refused|portal)|ping\..*\.(loss|local|unreach|timeout|slow)|dns\.cafe\.timeout)$/.test(id)),
  };
}

/** 管家小幽是否应该主动出声：连续 3 个耗时动作都没有进展，或者妈妈快到家了 */
export const ghostShouldOffer = (s: GameState) => {
  const ch = cur(s);
  return ch.status === 'investigating' && (ch.stuck >= 3 || clockView(s).warn > 0);
};
