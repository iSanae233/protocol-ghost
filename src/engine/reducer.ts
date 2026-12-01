import type { Action, ChapterId, ChapterState, GameState, Observation, ObsSource, Settings } from './types';
import { CHAPTERS } from './types';
import { COST, LEVELS } from '../levels';
import { MOM_CALL_MINUTES } from '../levels/types';
import { unlockedCards } from '../levels/handbook';
import { walkChat } from '../levels/chat';
import {
  CATEGORY,
  DOMAINS,
  EXCEPTION_ID,
  ASSETS,
  CERT_NAMES,
  EXT_RULE,
  IPS,
  POLICY_ID,
  TARGET,
  brokenAssets,
  covers,
  dnsBlocked,
  extInstalled,
  isKnownDomain,
  pageKind,
  scriptBlocked,
  slug,
  sniReset,
  validEntry,
  FAKE,
  GATEWAY,
  REAL_COMMUNITY,
  clockWrong,
  insecure,
  wifiLossy,
  HOSTS_FILE,
  bwSaturated,
  hostsLines,
  hostsOverride,
  onCafe,
  proxyBroken,
  viaRouter,
} from '../levels/world';

/* 纯函数引擎：不引用 DOM、实时时间或随机数。相同初态与动作序列产生相同结果。 */

export function emptyChapter(status: ChapterState['status']): ChapterState {
  return {
    status,
    observed: {},
    now: 0,
    hintLevel: 0,
    verified: false,
    lastVisit: null,
    lookups: [],
    exceptions: [],
    fixGrounded: null,
    quicEnabled: true,
    extMode: 'none',
    safetyOff: false,
    safetyEver: false,
    reboots: 0,
    eventLoad: null,
    loggedIn: false,
    chat: [],
    stuck: 0,
    band: '2.4',
    microwaveOff: false,
    clockFixed: false,
    certBypass: [],
    phished: false,
    pwChanged: false,
    hostsRemoved: [],
    hostsWiped: false,
    onHome: false,
    portalLogin: false,
    proxyOff: false,
    netReset: false,
    tvPaused: false,
    qosOn: false,
  };
}

export const DEFAULT_SETTINGS: Settings = { locale: 'zh', reducedMotion: false, sound: true, relaxed: false, unlockAll: false };

export const isUnlocked = (cleared: ChapterId[], c: ChapterId, unlockAll = false) => {
  const i = CHAPTERS.indexOf(c);
  return unlockAll || i === 0 || cleared.includes(CHAPTERS[i - 1]);
};

export function createInitialState(
  settings: Settings = DEFAULT_SETTINGS,
  cleared: ChapterId[] = [],
  best: GameState['best'] = {},
  handbook: string[] = [],
): GameState {
  const chapters = {} as Record<ChapterId, ChapterState>;
  for (const c of CHAPTERS) chapters[c] = emptyChapter(isUnlocked(cleared, c, settings.unlockAll) ? 'investigating' : 'locked');
  return {
    version: 1,
    scene: 'title',
    current: 'dns',
    chapters,
    cleared: [...cleared],
    best: { ...best },
    handbook: [...handbook],
    settings,
    notice: null,
    noticeSeq: 0,
  };
}

function notify(s: GameState, key: string, tone: 'info' | 'warn' = 'info', params?: Record<string, string>): GameState {
  return { ...s, notice: { key, params, tone, seq: s.noticeSeq + 1 }, noticeSeq: s.noticeSeq + 1 };
}

function patch(s: GameState, p: Partial<ChapterState>, id: ChapterId = s.current): GameState {
  return { ...s, chapters: { ...s.chapters, [id]: { ...s.chapters[id], ...p } } };
}

/** 新的观察才写入；重复动作不产生新的条目 */
function addObs(observed: Record<string, Observation>, list: Observation[]) {
  let out = observed;
  for (const o of list) if (!out[o.id]) out = { ...out, [o.id]: o };
  return out;
}

const addOnce = (xs: string[], x: string) => (xs.includes(x) ? xs : [...xs, x]);

/** 路由器记一条查询：被拦 / 因放行名单放行 / 正常放行 */
const lookupKey = (c: ChapterId, ch: ChapterState, d: string) =>
  `${d}:${dnsBlocked(c, ch, d) ? 'block' : c === 'dns' && CATEGORY[d] === 'gambling' && !ch.safetyOff ? 'allow-ex' : 'allow'}`;

/** 判断动作有没有产生新信息：只有产生了才扣时间 */
const signature = (c: ChapterState) =>
  [
    Object.keys(c.observed).length,
    c.exceptions.length,
    c.extMode,
    c.quicEnabled,
    c.safetyOff,
    c.reboots,
    c.verified,
    JSON.stringify(c.eventLoad),
    c.band,
    c.microwaveOff,
    c.clockFixed,
    c.certBypass.length,
    c.phished,
    c.pwChanged,
    c.hostsRemoved.length,
    c.hostsWiped,
    c.onHome,
    c.portalLogin,
    c.proxyOff,
    c.netReset,
    c.tvPaused,
    c.qosOn,
  ].join('|');

/**
 * 对外的 reducer：先执行动作，再结算游戏内时间与通关。
 * - 通关：任务目标在游戏里真正完成（verified）。
 * - 到点且尚未通关：被抓到。轻松模式下不会被抓到。
 */
export function reduce(state: GameState, action: Action): GameState {
  const before = state.chapters[state.current];
  const next = step(state, action);
  if (next.current !== state.current || before.status !== 'investigating') return next;

  let ch = next.chapters[next.current];
  const cost = COST[action.type] ?? 0;
  if (cost > 0 && signature(ch) !== signature(before)) ch = { ...ch, now: ch.now + cost };
  // 卡住检测：耗时动作没有让“下一步”变化就累加；一旦有进展就清零。只影响管家小幽何时主动出声
  if (cost > 0) {
    const lv = LEVELS[next.current];
    const moved = lv.nextStep(ch) !== lv.nextStep(before);
    ch = { ...ch, stuck: moved ? 0 : ch.stuck + 1 };
  }
  let s = patch(next, ch);
  // 怪谈手册：第一次遇到某个现象时解锁卡片
  const handbook = unlockedCards(ch, s.handbook);
  if (handbook !== s.handbook) s = { ...s, handbook };

  if (ch.verified) {
    s = patch(s, { status: 'cleared' });
    const st = LEVELS[s.current].stars(ch);
    const score = 1 + (st.precise ? 1 : 0) + (st.grounded ? 1 : 0);
    const best = { ...s.best, [s.current]: Math.max(score, s.best[s.current] ?? 0) };
    return { ...s, scene: 'debrief', cleared: addOnce(s.cleared, s.current) as ChapterId[], best, notice: null };
  }
  if (!s.settings.relaxed && ch.now >= LEVELS[s.current].clock.budget) {
    return { ...patch(s, { status: 'caught' }), scene: 'caught', notice: null };
  }
  return s;
}

function step(state: GameState, action: Action): GameState {
  const c = state.current;
  const ch = state.chapters[c];
  const mk = (id: string, source: ObsSource, textKey: string, params: Record<string, string> = {}): Observation => ({
    id,
    chapter: c,
    source,
    textKey,
    params,
  });
  const investigating = ch.status === 'investigating';

  switch (action.type) {
    /* ---------- 场景与章节 ---------- */
    case 'START':
      return { ...createInitialState(state.settings, state.cleared, state.best, state.handbook), scene: 'door' };

    case 'SELECT_CHAPTER': {
      if (!isUnlocked(state.cleared, action.chapter, state.settings.unlockAll)) return notify(state, 'notice.locked', 'warn');
      return {
        ...patch(state, emptyChapter('investigating'), action.chapter),
        current: action.chapter,
        scene: 'door',
        notice: null,
      };
    }

    case 'NEXT_CHAPTER': {
      if (ch.status !== 'cleared') return state;
      const i = CHAPTERS.indexOf(c);
      if (i === CHAPTERS.length - 1) return { ...state, scene: 'ending', notice: null };
      const n = CHAPTERS[i + 1];
      return { ...patch(state, emptyChapter('investigating'), n), current: n, scene: 'door', notice: null };
    }

    case 'FINISH_INTRO':
      return state.scene === 'door' ? { ...state, scene: 'room', notice: null } : state;

    case 'GOTO': {
      if (ch.status === 'caught' && action.scene !== 'title' && action.scene !== 'caught') return state;
      if (action.scene === 'debrief' && ch.status !== 'cleared') return notify(state, 'notice.debriefLocked', 'warn');
      if (action.scene === 'ending' && !state.cleared.includes(CHAPTERS[CHAPTERS.length - 1])) return state;
      return { ...state, scene: action.scene, notice: null };
    }

    case 'SET_SETTINGS':
      return { ...state, settings: { ...state.settings, ...action.settings } };

    case 'DISMISS_NOTICE':
      return state.notice ? { ...state, notice: null } : state;

    case 'CHAT': {
      // 只能选当前出现的选项；通关后也可以发汇报
      if (ch.status !== 'investigating' && ch.status !== 'cleared') return state;
      if (!walkChat(c, ch).options.some((o) => o.id === action.option)) return state;
      return patch(state, { chat: [...ch.chat, action.option] });
    }

    case 'HINT':
      return investigating ? patch(state, { hintLevel: Math.min(4, ch.hintLevel + 1) }) : state;

    case 'RESET_CHAPTER':
      return { ...patch(state, emptyChapter('investigating')), scene: 'desktop', notice: null };

    /* ---------- 浏览器 ---------- */
    case 'VISIT': {
      if (!investigating) return state;
      const d = action.domain;
      if (!isKnownDomain(d)) return notify(state, 'notice.unknownDomain', 'warn');
      const kind = pageKind(c, ch, d);
      const s = slug(d);
      // 页面本体和它依赖的子资源都经过家里的路由器
      let lookups = ch.lookups;
      // 被 hosts 改写、走了残留代理、或者连在别人家的网络上时，请求根本到不了家里的路由器
      for (const x of [d, ...(kind === 'ok' ? ASSETS[d] ?? [] : [])])
        if (viaRouter(c, ch, x)) lookups = addOnce(lookups, lookupKey(c, ch, x));
      let obs: Observation;
      let verified = ch.verified;
      let eventLoad = ch.eventLoad;
      if (kind === 'proxy') obs = mk(`visit.${s}.proxy`, 'browser', 'obs.visit.proxy', { domain: d });
      else if (kind === 'refused') obs = mk(`visit.${s}.refused`, 'browser', 'obs.visit.refused', { domain: d });
      else if (kind === 'portal') obs = mk(`visit.${s}.portal`, 'browser', 'obs.visit.portal', { domain: d });
      else if (kind === 'nxdomain') obs = mk(`visit.${s}.fail`, 'browser', 'obs.visit.fail', { domain: d });
      else if (kind === 'certdate') obs = mk(`visit.${s}.certdate`, 'browser', 'obs.visit.certdate', { domain: d });
      else if (insecure(c, ch, d)) obs = mk(`visit.${s}.insecure`, 'browser', 'obs.visit.insecure', { domain: d });
      else if (d === 'voice.event.test' && c === 'wifi')
        obs = wifiLossy(c, ch)
          ? mk('visit.voice.lossy', 'browser', 'obs.visit.voice.lossy', { domain: d })
          : mk('visit.voice.ok', 'browser', 'obs.visit.voice.ok', { domain: d });
      else if (d === 'voice.event.test' && c === 'portal')
        obs = onCafe(c, ch)
          ? mk('visit.voice.udp', 'browser', 'obs.visit.voice.udp', { domain: d })
          : mk('visit.voice.ok', 'browser', 'obs.visit.voice.ok', { domain: d });
      else if (d === 'voice.event.test' && c === 'bandwidth')
        obs = bwSaturated(c, ch)
          ? mk('visit.voice.lag', 'browser', 'obs.visit.voice.lag', { domain: d })
          : mk('visit.voice.ok', 'browser', 'obs.visit.voice.ok', { domain: d });
      else if (d === FAKE) obs = mk('visit.fake', 'browser', 'obs.visit.fake', { domain: d });
      else if (kind === 'reset') obs = mk(`visit.${s}.reset`, 'browser', 'obs.visit.reset', { domain: d });
      else if (brokenAssets(c, ch, d).length > 0) {
        obs = mk(`visit.${s}.partial`, 'browser', 'obs.visit.partial', { domain: d, asset: brokenAssets(c, ch, d)[0] });
      } else if ((c === 'dns' || c === 'hosts') && d === TARGET[c]) {
        obs = mk(`visit.${s}.ok`, 'retest', 'obs.visit.retest', { domain: d });
        verified = true;
      } else if (d === 'event.test') {
        eventLoad = { quic: ch.quicEnabled, script: !scriptBlocked(c, ch) };
        const v = `${eventLoad.script ? 'ready' : 'partial'}${eventLoad.quic ? '' : '-noquic'}`;
        obs = mk(`visit.event.${v}`, 'browser', eventLoad.script ? 'obs.visit.event.ready' : 'obs.visit.event.partial', {
          domain: d,
        });
      } else obs = mk(`visit.${s}.ok`, 'browser', 'obs.visit.ok', { domain: d });
      return {
        ...patch(state, {
          observed: addObs(ch.observed, [obs]),
          lookups,
          lastVisit: { domain: d, ok: kind === 'ok' },
          verified,
          eventLoad,
        }),
        notice: null,
      };
    }

    case 'DEVTOOLS': {
      if (!investigating || ch.lastVisit?.domain !== action.domain) return state;
      const d = action.domain;
      const s = slug(d);
      const kind = pageKind(c, ch, d);
      const list: Observation[] = [];
      if (kind === 'proxy') list.push(mk(`net.${s}.proxy`, 'devtools', 'obs.net.proxy', { domain: d }));
      else if (kind === 'refused') list.push(mk(`net.${s}.refused`, 'devtools', 'obs.net.refused', { domain: d }));
      else if (kind === 'portal') list.push(mk(`net.${s}.portal`, 'devtools', 'obs.net.portal', { domain: d }));
      else if (kind === 'nxdomain') list.push(mk(`net.${s}.nx`, 'devtools', 'obs.net.nx', { domain: d }));
      else if (kind === 'reset') list.push(mk(`net.${s}.reset`, 'devtools', 'obs.net.reset', { domain: d }));
      else if (d === 'event.test' && ch.eventLoad) {
        if (ch.eventLoad.quic) list.push(mk('net.event.quic', 'devtools', 'obs.net.quic', { domain: d }));
        list.push(mk('net.event.doc', 'devtools', 'obs.net.doc', { domain: d }));
        list.push(
          ch.eventLoad.script
            ? mk('net.event.script', 'devtools', 'obs.net.script', {})
            : mk('net.event.blocked', 'devtools', 'obs.net.blocked', {}),
        );
      } else {
        for (const a of brokenAssets(c, ch, d))
          list.push(mk(`net.${s}.img`, 'devtools', 'obs.net.asset', { domain: d, asset: a }));
      }
      return list.length ? patch(state, { observed: addObs(ch.observed, list) }) : state;
    }

    case 'SET_QUIC': {
      if (!investigating || ch.quicEnabled === action.enabled) return state;
      const observed = action.enabled
        ? ch.observed
        : addObs(ch.observed, [mk('quic.off', 'settings', 'obs.quic.off')]);
      return notify(patch(state, { quicEnabled: action.enabled, observed }), action.enabled ? 'notice.quicOn' : 'notice.quicOff');
    }

    case 'EXT_VIEW': {
      if (!investigating || !extInstalled(c)) return state;
      if (ch.lastVisit?.domain !== 'event.test' || !ch.eventLoad || ch.eventLoad.script) return state;
      return patch(state, {
        observed: addObs(ch.observed, [mk('ext.blocked', 'extension', 'obs.ext.blocked', { rule: EXT_RULE })]),
      });
    }

    case 'EXT_SET': {
      if (!investigating || !extInstalled(c)) return state;
      if (ch.extMode === action.mode) return notify(state, 'notice.extExists');
      if (action.mode !== 'all' && ch.lastVisit?.domain !== 'event.test')
        return notify(state, 'notice.extNoEffect', 'warn', { domain: ch.lastVisit?.domain ?? '—' });
      const grounded = ch.fixGrounded ?? Boolean(ch.observed['net.event.blocked'] || ch.observed['ext.blocked']);
      return notify(patch(state, { extMode: action.mode, fixGrounded: grounded }), `notice.ext.${action.mode}`);
    }

    /* ---------- 路由器与系统：常见的“万能”操作，大多没用 ---------- */
    case 'SET_SAFETY': {
      if (!investigating) return state;
      if (action.on === !ch.safetyOff) return state;
      if (action.on) return notify(patch(state, { safetyOff: false }), 'notice.safetyOn');
      const first = !ch.safetyEver;
      const grounded = ch.fixGrounded ?? Boolean(ch.observed['filter.block'] || ch.observed['filter.img.block']);
      return notify(
        patch(state, {
          safetyOff: true,
          safetyEver: true,
          fixGrounded: grounded,
          // 妈妈的手机收到“安全套餐已关闭”的通知，打电话来问
          now: ch.now + (first ? MOM_CALL_MINUTES : 0),
          observed: addObs(ch.observed, [mk('router.safetyOff', 'router', 'obs.router.safetyOff')]),
        }),
        first ? 'notice.safetyOff' : 'notice.safetyOffAgain',
        'warn',
      );
    }

    case 'REBOOT': {
      if (!investigating) return state;
      // 重启会清空路由器的拦截记录（证据也没了），规则本身不变
      return notify(
        patch(state, {
          reboots: ch.reboots + 1,
          lookups: [],
          observed: addObs(ch.observed, [mk('router.reboot', 'router', 'obs.router.reboot')]),
        }),
        'notice.reboot',
      );
    }

    case 'FLUSH_DNS':
      if (!investigating) return state;
      return patch(state, { observed: addObs(ch.observed, [mk('dns.flush', 'system', 'obs.dns.flush')]) });

    case 'CLEAR_CACHE':
      if (!investigating) return state;
      return notify(
        patch(state, { observed: addObs(ch.observed, [mk('cache.clear', 'settings', 'obs.cache.clear')]) }),
        'notice.cacheCleared',
      );

    case 'VIEW_CERT': {
      if (!investigating || ch.lastVisit?.domain !== action.domain) return state;
      const d = action.domain;
      const kind = pageKind(c, ch, d);
      if (kind === 'nxdomain' || kind === 'refused' || kind === 'proxy' || kind === 'portal') return state;
      const o =
        kind === 'certdate' || insecure(c, ch, d)
          ? mk(`cert.${slug(d)}.notyet`, 'cert', 'obs.cert.notyet', { domain: d, from: '2026/01/01', now: '2009/01/01' })
          : kind === 'reset'
          ? mk(`cert.${slug(d)}.none`, 'cert', 'obs.cert.none', { domain: d })
          : mk(`cert.${slug(d)}`, 'cert', 'obs.cert.ok', { domain: d, names: (CERT_NAMES[d] ?? [d]).join(', ') });
      return patch(state, { observed: addObs(ch.observed, [o]) });
    }

    case 'LOGIN': {
      if (!investigating || c !== 'tls') return state;
      if (ch.lastVisit?.domain !== 'm.community.test' || !ch.lastVisit.ok) return state;
      return patch(state, {
        loggedIn: true,
        verified: true,
        observed: addObs(ch.observed, [mk('login.ok', 'browser', 'obs.login.ok', { domain: 'm.community.test' })]),
      });
    }

    case 'JOIN': {
      if (!investigating || c !== 'combined' || ch.lastVisit?.domain !== 'event.test') return state;
      if (ch.eventLoad?.script) {
        return patch(state, {
          verified: true,
          observed: addObs(ch.observed, [mk('join.ok', 'browser', 'obs.join.ok')]),
        });
      }
      return notify(
        patch(state, { observed: addObs(ch.observed, [mk('console.join', 'console', 'obs.console.join')]) }),
        'notice.joinNothing',
      );
    }

    /* ---------- 命令提示符 ---------- */
    case 'QUERY': {
      if (!investigating) return state;
      const d = action.domain;
      if (!isKnownDomain(d)) return notify(state, 'notice.unknownDomain', 'warn');
      const s = slug(d);
      let obs: Observation;
      let lookups = ch.lookups;
      if (onCafe(c, ch)) {
        // 在咖啡馆的网络里，家里的路由器根本连不上
        obs = mk('dns.cafe.timeout', 'resolver', 'obs.dns.cafe.timeout', { domain: d });
        return { ...patch(state, { observed: addObs(ch.observed, [obs]) }), notice: null };
      }
      if (action.server === 'auth') obs = mk(`dns.auth.${s}.a`, 'resolver', 'obs.dns.auth.a', { domain: d, ip: IPS[d] });
      else {
        lookups = addOnce(lookups, lookupKey(c, ch, d));
        obs = dnsBlocked(c, ch, d)
          ? mk(`dns.home.${s}.nxdomain`, 'resolver', 'obs.dns.home.nxdomain', { domain: d })
          : mk(`dns.home.${s}.a`, 'resolver', 'obs.dns.home.a', { domain: d, ip: IPS[d] });
      }
      return { ...patch(state, { observed: addObs(ch.observed, [obs]), lookups }), notice: null };
    }

    case 'PROBE': {
      if (!investigating) return state;
      const [host, ...rest] = action.url.split('/');
      const path = rest.join('/');
      if (!isKnownDomain(host)) return notify(state, 'notice.unknownDomain', 'warn');
      const s = slug(host);
      const p = { domain: host, ip: IPS[host] };
      // curl 不用系统代理，但会读 hosts
      const lookups = hostsOverride(c, ch, host) || onCafe(c, ch) ? ch.lookups : addOnce(ch.lookups, lookupKey(c, ch, host));
      let obs: Observation;
      if (hostsOverride(c, ch, host)) obs = mk(`probe.${s}.refused`, 'probe', 'obs.probe.refused', { ...p, ip: hostsOverride(c, ch, host)! });
      else if (onCafe(c, ch) && !ch.portalLogin) obs = mk(`probe.${s}.portal`, 'probe', 'obs.probe.portal', p);
      else if (dnsBlocked(c, ch, host)) obs = mk(`probe.${s}.nx`, 'probe', 'obs.probe.nx', p);
      else if (clockWrong(c, ch)) obs = mk(`probe.${s}.notyet`, 'probe', 'obs.probe.notyet', p);
      else if (sniReset(host)) obs = mk(`probe.${s}.reset`, 'probe', 'obs.probe.reset', p);
      else if (host === 'event.test' && path.endsWith('join.js')) obs = mk('probe.joinjs.ok', 'probe', 'obs.probe.joinjs', p);
      else obs = mk(`probe.${s}.ok`, 'probe', 'obs.probe.ok', p);
      return { ...patch(state, { observed: addObs(ch.observed, [obs]), lookups }), notice: null };
    }

    /* ---------- 路由器后台 ---------- */
    case 'VIEW_LOG': {
      if (!investigating) return state;
      if (ch.lookups.length === 0) return notify(state, 'notice.logEmpty');
      const list: Observation[] = [];
      for (const l of ch.lookups) {
        const [d, act] = l.split(':');
        const id = d === 'gamewiki.test' ? 'filter' : `filter.${slug(d).split('-')[0]}`;
        if (act === 'block') list.push(mk(`${id}.block`, 'filter-log', 'obs.filter.block', { domain: d, policy: POLICY_ID }));
        if (act === 'allow-ex') list.push(mk(`${id}.allow`, 'filter-log', 'obs.filter.allow', { domain: d, ex: EXCEPTION_ID }));
        if (act === 'allow' && d === TARGET[c] && c !== 'dns')
          list.push(mk(`filter.${slug(d)}.allow`, 'filter-log', 'obs.filter.allowed', { domain: d }));
      }
      return patch(state, { observed: addObs(ch.observed, list) });
    }

    case 'VIEW_POLICY': {
      if (!investigating) return state;
      const t = TARGET[c];
      if (!ch.lookups.some((l) => l.startsWith(`${t}:`))) return notify(state, 'notice.policyEmpty');
      const list: Observation[] = [];
      if (c === 'dns') {
        list.push(mk('policy.map', 'policy-table', 'obs.policy.map', { domain: t, policy: POLICY_ID }));
        if (ch.exceptions.includes(t))
          list.push(mk('policy.exception', 'policy-table', 'obs.policy.exception', { domain: t, ex: EXCEPTION_ID }));
      } else {
        list.push(mk(`policy.${slug(t)}`, 'policy-table', 'obs.policy.allowed', { domain: t, cat: CATEGORY[t] }));
      }
      return patch(state, { observed: addObs(ch.observed, list) });
    }

    case 'ADD_EXCEPTION': {
      if (!investigating) return state;
      const e = action.domain.trim().toLowerCase();
      if (!validEntry(e)) return notify(state, 'notice.unknownDomain', 'warn');
      if (ch.exceptions.includes(e)) return notify(state, 'notice.exceptionExists');
      const helps = DOMAINS.some((d) => dnsBlocked(c, ch, d) && covers([e], d));
      if (!helps) return notify(state, 'notice.exceptionNoEffect', 'warn', { domain: e });
      // 是否在动手前看过拦截记录：只影响复盘与评价，不影响通关
      const grounded = ch.fixGrounded ?? Boolean(ch.observed['filter.block'] || ch.observed['filter.img.block']);
      return notify(patch(state, { exceptions: [...ch.exceptions, e], fixGrounded: grounded }), 'notice.exceptionAdded', 'info', {
        domain: e,
      });
    }

    /* ---------- 第四天：家里的无线 ---------- */
    case 'PING': {
      if (!investigating) return state;
      const h = action.host === 'gateway' || action.host === 'router.home' ? GATEWAY : action.host;
      if (h !== GATEWAY && !isKnownDomain(h)) return notify(state, 'notice.unknownDomain', 'warn');
      const id = h === GATEWAY ? 'gw' : slug(h);
      const lossy = wifiLossy(c, ch);
      const local = h !== GATEWAY ? hostsOverride(c, ch, h) : null;
      if (local)
        return { ...patch(state, { observed: addObs(ch.observed, [mk(`ping.${id}.local`, 'ping', 'obs.ping.local', { host: h, ip: local })]) }), notice: null };
      if (onCafe(c, ch)) {
        const o = h === GATEWAY ? mk('ping.gw.unreach', 'ping', 'obs.ping.unreach', { host: h }) : mk(`ping.${id}.timeout`, 'ping', 'obs.ping.timeout', { host: h });
        return { ...patch(state, { observed: addObs(ch.observed, [o]) }), notice: null };
      }
      if (bwSaturated(c, ch) && h !== GATEWAY)
        return { ...patch(state, { observed: addObs(ch.observed, [mk(`ping.${id}.slow`, 'ping', 'obs.ping.slow', { host: h })]) }), notice: null };
      const o = dnsBlocked(c, ch, h)
        ? mk(`ping.${id}.nx`, 'ping', 'obs.ping.nx', { host: h })
        : mk(`ping.${id}.${lossy ? 'loss' : 'ok'}`, 'ping', lossy ? 'obs.ping.loss' : 'obs.ping.ok', { host: h });
      return { ...patch(state, { observed: addObs(ch.observed, [o]) }), notice: null };
    }

    case 'WIFI_SCAN': {
      if (!investigating) return state;
      // 第八天：在任务栏 Wi-Fi 列表里看到自己连着的是咖啡馆的开放网络
      if (onCafe(c, ch)) return patch(state, { observed: addObs(ch.observed, [mk('wifi.cafe', 'wifi', 'obs.wifi.cafe')]) });
      const bad = wifiLossy(c, ch) || (c === 'wifi' && !ch.microwaveOff);
      const o = bad ? mk('wifi.interference', 'wifi', 'obs.wifi.interference') : mk('wifi.clean', 'wifi', 'obs.wifi.clean');
      return patch(state, { observed: addObs(ch.observed, [o]) });
    }

    case 'SET_BAND': {
      if (!investigating) return state;
      if (onCafe(c, ch)) {
        // 第八天：连回自己家的 Wi-Fi（任一频段都行）
        const grounded = ch.fixGrounded ?? Boolean(ch.observed['ipconfig.cafe'] || ch.observed['router.unreach'] || ch.observed['ping.gw.unreach'] || ch.observed['wifi.cafe']);
        return notify(
          patch(state, {
            onHome: true,
            band: action.band,
            fixGrounded: grounded,
            observed: addObs(ch.observed, [mk('wifi.home', 'wifi', 'obs.wifi.home', { band: action.band })]),
          }),
          'notice.wifiHome',
        );
      }
      if (ch.band === action.band) return state;
      const grounded = c === 'wifi' ? ch.fixGrounded ?? Boolean(ch.observed['ping.gw.loss'] || ch.observed['wifi.interference']) : ch.fixGrounded;
      const observed = action.band === '5' ? addObs(ch.observed, [mk('wifi.band5', 'wifi', 'obs.wifi.band5')]) : ch.observed;
      return notify(patch(state, { band: action.band, fixGrounded: grounded, observed }), `notice.band.${action.band === '5' ? '5' : '24'}`);
    }

    case 'MICROWAVE_OFF': {
      if (!investigating) return state;
      if (c !== 'wifi' || ch.microwaveOff) return notify(state, 'notice.microwaveIdle');
      const grounded = ch.fixGrounded ?? Boolean(ch.observed['ping.gw.loss'] || ch.observed['wifi.interference']);
      return notify(
        patch(state, {
          microwaveOff: true,
          fixGrounded: grounded,
          observed: addObs(ch.observed, [mk('home.microwave', 'router', 'obs.home.microwave')]),
        }),
        'notice.microwaveOff',
      );
    }

    case 'START_MATCH': {
      if (!investigating || ch.lastVisit?.domain !== 'voice.event.test') return state;
      if (c === 'portal') {
        if (!onCafe(c, ch)) return patch(state, { verified: true, observed: addObs(ch.observed, [mk('match.ok', 'browser', 'obs.match.train')]) });
        return notify(patch(state, { observed: addObs(ch.observed, [mk('voice.udp', 'browser', 'obs.voice.udp')]) }), 'notice.voiceUdp', 'warn');
      }
      if (c === 'bandwidth') {
        if (!bwSaturated(c, ch)) return patch(state, { verified: true, observed: addObs(ch.observed, [mk('match.ok', 'browser', 'obs.match.final')]) });
        return notify(patch(state, { observed: addObs(ch.observed, [mk('voice.lag', 'browser', 'obs.voice.lag')]) }), 'notice.voiceLag', 'warn');
      }
      if (c !== 'wifi') return state;
      if (!wifiLossy(c, ch)) return patch(state, { verified: true, observed: addObs(ch.observed, [mk('match.ok', 'browser', 'obs.match.ok')]) });
      return notify(patch(state, { observed: addObs(ch.observed, [mk('voice.bad', 'browser', 'obs.voice.bad')]) }), 'notice.voiceBad', 'warn');
    }

    /* ---------- 第五天：电脑的时钟 ---------- */
    case 'ROUTER_STATUS': {
      if (!investigating) return state;
      if (onCafe(c, ch)) return patch(state, { observed: addObs(ch.observed, [mk('router.unreach', 'browser', 'obs.router.unreach')]) });
      if (c === 'bandwidth' && bwSaturated(c, ch)) return patch(state, { observed: addObs(ch.observed, [mk('router.busy', 'router', 'obs.router.busy')]) });
      if (c !== 'clock') return state;
      return patch(state, { observed: addObs(ch.observed, [mk('router.time', 'router', 'obs.router.time')]) });
    }

    case 'SYNC_TIME': {
      if (!investigating) return state;
      if (!clockWrong(c, ch)) return notify(state, 'notice.timeOk');
      const grounded =
        ch.fixGrounded ??
        Object.keys(ch.observed).some((id) => id.endsWith('.notyet') || id === 'router.time');
      return notify(
        patch(state, {
          clockFixed: true,
          fixGrounded: grounded,
          observed: addObs(ch.observed, [mk('sys.timeSync', 'system', 'obs.sys.timeSync')]),
        }),
        'notice.timeSynced',
      );
    }

    case 'CERT_BYPASS': {
      if (!investigating || pageKind(c, ch, action.domain) !== 'certdate') return state;
      return {
        ...patch(state, {
          certBypass: [...ch.certBypass, action.domain],
          observed: addObs(ch.observed, [mk('cert.bypass', 'cert', 'obs.cert.bypass', { domain: action.domain })]),
        }),
        notice: null,
      };
    }

    case 'CLAIM': {
      if (!investigating) return state;
      const d = ch.lastVisit?.domain;
      if (c === 'clock' && d === 'event.test') {
        if (clockWrong(c, ch))
          return notify(patch(state, { observed: addObs(ch.observed, [mk('claim.fail', 'browser', 'obs.claim.fail')]) }), 'notice.claimFail', 'warn');
        return patch(state, { verified: true, observed: addObs(ch.observed, [mk('claim.ok', 'browser', 'obs.claim.ok')]) });
      }
      if (c === 'proxy' && d === 'clips.test' && pageKind(c, ch, d) === 'ok')
        return patch(state, { verified: true, observed: addObs(ch.observed, [mk('like.ok', 'browser', 'obs.like.ok')]) });
      if (c === 'phish' && d === REAL_COMMUNITY) {
        if (ch.phished && !ch.pwChanged)
          return notify(patch(state, { observed: addObs(ch.observed, [mk('claim.locked', 'account', 'obs.claim.locked')]) }), 'notice.claimLocked', 'warn');
        return patch(state, { verified: true, observed: addObs(ch.observed, [mk('skin.ok', 'browser', 'obs.skin.ok')]) });
      }
      return state;
    }

    /* ---------- 第六天：穿着官方外衣的网站 ---------- */
    case 'FAKE_LOGIN': {
      if (!investigating || ch.lastVisit?.domain !== FAKE || ch.phished) return state;
      return notify(
        patch(state, { phished: true, observed: addObs(ch.observed, [mk('phish.entered', 'account', 'obs.phish.entered')]) }),
        'notice.phished',
        'warn',
      );
    }

    case 'CHANGE_PASSWORD': {
      if (!investigating || ch.lastVisit?.domain !== REAL_COMMUNITY || !ch.phished || ch.pwChanged) return state;
      return notify(
        patch(state, { pwChanged: true, observed: addObs(ch.observed, [mk('account.pw', 'account', 'obs.account.pw')]) }),
        'notice.pwChanged',
      );
    }

    /* ---------- 第七天：hosts 文件 ---------- */
    case 'VIEW_HOSTS': {
      if (!investigating) return state;
      const n = hostsLines(c, ch).filter((l) => l.by === 'focus').length;
      return patch(state, { observed: addObs(ch.observed, [mk('hosts.view', 'hosts', n ? 'obs.hosts.view' : 'obs.hosts.clean', { n: String(n) })]) });
    }

    case 'HOSTS_REMOVE': {
      if (!investigating || !hostsLines(c, ch).some((l) => l.host === action.host)) return state;
      const line = HOSTS_FILE.find((l) => l.host === action.host)!;
      const grounded =
        line.by === 'focus'
          ? ch.fixGrounded ?? Boolean(ch.observed['hosts.view'] && (ch.observed['ping.gamewiki.local'] || ch.observed['probe.gamewiki.refused'] || ch.observed['dns.home.gamewiki.a']))
          : ch.fixGrounded;
      return notify(
        patch(state, { hostsRemoved: [...ch.hostsRemoved, action.host], fixGrounded: grounded }),
        line.by === 'mom' ? 'notice.hostsPrinter' : 'notice.hostsRemoved',
        line.by === 'mom' ? 'warn' : 'info',
        { host: action.host },
      );
    }

    case 'HOSTS_WIPE': {
      if (!investigating || ch.hostsWiped) return state;
      const grounded = ch.fixGrounded ?? Boolean(ch.observed['hosts.view']);
      return notify(
        patch(state, { hostsWiped: true, fixGrounded: grounded, observed: addObs(ch.observed, [mk('hosts.wiped', 'hosts', 'obs.hosts.wiped')]) }),
        'notice.hostsWiped',
        'warn',
      );
    }

    /* ---------- 第八天：连错了 Wi-Fi ---------- */
    case 'IPCONFIG': {
      if (!investigating) return state;
      const o = onCafe(c, ch) ? mk('ipconfig.cafe', 'ipconfig', 'obs.ipconfig.cafe') : mk('ipconfig.home', 'ipconfig', 'obs.ipconfig.home');
      return patch(state, { observed: addObs(ch.observed, [o]) });
    }

    case 'PORTAL_LOGIN': {
      if (!investigating || !onCafe(c, ch) || ch.portalLogin) return state;
      return notify(
        patch(state, { portalLogin: true, observed: addObs(ch.observed, [mk('portal.login', 'wifi', 'obs.portal.login')]) }),
        'notice.portalLogin',
        'warn',
      );
    }

    /* ---------- 第九天：残留的系统代理 ---------- */
    case 'VIEW_PROXY': {
      if (!investigating) return state;
      const o = proxyBroken(c, ch) ? mk('proxy.view', 'netcfg', 'obs.proxy.view') : mk('proxy.none', 'netcfg', 'obs.proxy.none');
      return patch(state, { observed: addObs(ch.observed, [o]) });
    }

    case 'SET_PROXY': {
      if (!investigating || action.on || !proxyBroken(c, ch)) return state;
      const grounded = ch.fixGrounded ?? Boolean(ch.observed['proxy.view'] || ch.observed['net.clips.proxy']);
      return notify(
        patch(state, { proxyOff: true, fixGrounded: grounded, observed: addObs(ch.observed, [mk('proxy.off', 'netcfg', 'obs.proxy.off')]) }),
        'notice.proxyOff',
      );
    }

    case 'NET_RESET': {
      if (!investigating) return state;
      const grounded = c === 'proxy' ? ch.fixGrounded ?? Boolean(ch.observed['proxy.view']) : ch.fixGrounded;
      return notify(
        patch(state, { netReset: true, proxyOff: true, fixGrounded: grounded, observed: addObs(ch.observed, [mk('net.reset', 'netcfg', 'obs.net.reset')]) }),
        'notice.netReset',
        'warn',
      );
    }

    /* ---------- 第十天：带宽被占满 ---------- */
    case 'VIEW_TRAFFIC': {
      if (!investigating) return state;
      const o = bwSaturated(c, ch) ? mk('traffic.tv', 'traffic', 'obs.traffic.tv') : mk('traffic.calm', 'traffic', 'obs.traffic.calm');
      return patch(state, { observed: addObs(ch.observed, [o]) });
    }

    case 'PAUSE_TV': {
      if (!investigating || c !== 'bandwidth' || ch.tvPaused) return state;
      const grounded = ch.fixGrounded ?? Boolean(ch.observed['traffic.tv'] || ch.observed['router.busy']);
      return notify(
        patch(state, { tvPaused: true, fixGrounded: grounded, observed: addObs(ch.observed, [mk('tv.paused', 'traffic', 'obs.tv.paused')]) }),
        'notice.tvPaused',
      );
    }

    case 'SET_QOS': {
      if (!investigating || ch.qosOn === action.on) return state;
      const grounded = c === 'bandwidth' ? ch.fixGrounded ?? Boolean(ch.observed['traffic.tv'] || ch.observed['router.busy']) : ch.fixGrounded;
      const observed = action.on ? addObs(ch.observed, [mk('qos.on', 'traffic', 'obs.qos.on')]) : ch.observed;
      return notify(patch(state, { qosOn: action.on, fixGrounded: grounded, observed }), action.on ? 'notice.qosOn' : 'notice.qosOff');
    }

    default:
      return state;
  }
}

