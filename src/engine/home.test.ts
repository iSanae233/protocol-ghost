import { describe, expect, it } from 'vitest';
import { createInitialState, reduce } from './reducer';
import type { Action, ChapterId, GameState } from './types';
import { CHAPTERS } from './types';
import { LEVELS } from '../levels';
import { GATEWAY, pageKind, pingMode, probeMode } from '../levels/world';
import { cur, debriefView, nextStepKey } from '../selectors';

/* 第七到第十天：家里常见的几种小毛病。每天检查：关键对照成立、红鲱鱼无效、粗暴修法有代价。 */

const run = (actions: Action[], from: GameState) => actions.reduce(reduce, from);
const all = run([{ type: 'SET_SETTINGS', settings: { unlockAll: true } }], createInitialState());
const enter = (c: ChapterId) =>
  run([{ type: 'SELECT_CHAPTER', chapter: c }, { type: 'FINISH_INTRO' }, { type: 'GOTO', scene: 'desktop' }], all);
const play = (c: ChapterId, a: Action[]) => run(a, enter(c));
const ids = (s: GameState) => Object.keys(cur(s).observed);
const stars = (s: GameState) => debriefView(s)!.stars;

describe('第七天：hosts 文件', () => {
  it('浏览器被拒绝；nslookup 查到真地址；ping 去了 127.0.0.1；路由器没收到浏览器的访问', () => {
    const s = play('hosts', [
      { type: 'VISIT', domain: 'gamewiki.test' },
      { type: 'QUERY', domain: 'gamewiki.test', server: 'home' },
      { type: 'PING', host: 'gamewiki.test' },
      { type: 'PROBE', url: 'gamewiki.test' },
    ]);
    expect(ids(s)).toEqual(expect.arrayContaining(['visit.gamewiki.refused', 'dns.home.gamewiki.a', 'ping.gamewiki.local', 'probe.gamewiki.refused']));
    // 路由器只见过 nslookup 那一次查询
    expect(cur(s).lookups).toEqual(['gamewiki.test:allow']);
  });
  it('在路由器上放行没有用', () => {
    const s = play('hosts', [{ type: 'VISIT', domain: 'gamewiki.test' }, { type: 'ADD_EXCEPTION', domain: 'gamewiki.test' }]);
    expect(s.notice?.key).toBe('notice.exceptionNoEffect');
    expect(cur(s).exceptions).toEqual([]);
  });
  it('清空整个 hosts 也能通关，但失去“精准”星；删打印机那一行同样失去', () => {
    const wiped = play('hosts', [{ type: 'VISIT', domain: 'gamewiki.test' }, { type: 'HOSTS_WIPE' }, { type: 'VISIT', domain: 'gamewiki.test' }]);
    expect(cur(wiped).status).toBe('cleared');
    expect(stars(wiped).precise).toBe(false);
    const printer = play('hosts', [
      { type: 'HOSTS_REMOVE', host: 'printer.home' },
      ...LEVELS.hosts.minPath,
    ]);
    expect(stars(printer).precise).toBe(false);
    expect(stars(play('hosts', LEVELS.hosts.minPath))).toEqual({ precise: true, grounded: true });
  });
  it('其他日子的 hosts 里只有妈妈的打印机', () => {
    expect(pageKind('dns', cur(enter('dns')), 'gamewiki.test')).not.toBe('refused');
    const s = play('wifi', [{ type: 'VIEW_HOSTS' }]);
    expect(cur(s).observed['hosts.view'].textKey).toBe('obs.hosts.clean');
  });
});

describe('第八天：连错了 Wi-Fi', () => {
  it('所有网站都跳到登录页；网关不是家里的；路由器后台打不开', () => {
    const s = play('portal', [
      { type: 'VISIT', domain: 'voice.event.test' },
      { type: 'VISIT', domain: 'weather.test' },
      { type: 'IPCONFIG' },
      { type: 'PING', host: GATEWAY },
      { type: 'ROUTER_STATUS' },
      { type: 'QUERY', domain: 'weather.test', server: 'home' },
    ]);
    expect(ids(s)).toEqual(
      expect.arrayContaining(['visit.voice-event.portal', 'visit.weather.portal', 'ipconfig.cafe', 'ping.gw.unreach', 'router.unreach', 'dns.cafe.timeout']),
    );
    expect(cur(s).lookups).toEqual([]);
  });
  it('在登录页留手机号：网页能看，语音照样不通；连回家后通关，但没有“精准”星', () => {
    let s = play('portal', [{ type: 'PORTAL_LOGIN' }, { type: 'VISIT', domain: 'voice.event.test' }, { type: 'START_MATCH' }]);
    expect(ids(s)).toContain('visit.voice.udp');
    expect(ids(s)).toContain('voice.udp');
    expect(cur(s).verified).toBe(false);
    expect(nextStepKey(s)).toBe('step.portal.where');
    s = run([{ type: 'SET_BAND', band: '2.4' }, { type: 'VISIT', domain: 'voice.event.test' }, { type: 'START_MATCH' }], s);
    expect(cur(s).status).toBe('cleared');
    expect(stars(s).precise).toBe(false);
  });
  it('连回家里的任一频段都可以（包括默认显示的 2.4GHz）', () => {
    const s = play('portal', [{ type: 'SET_BAND', band: '2.4' }]);
    expect(cur(s).onHome).toBe(true);
    expect(pageKind('portal', cur(s), 'voice.event.test')).toBe('ok');
  });
});

describe('第九天：残留的系统代理', () => {
  it('浏览器全部失败；ping、nslookup、curl 都正常；路由器记录里没有浏览器的访问', () => {
    const s = play('proxy', [
      { type: 'VISIT', domain: 'clips.test' },
      { type: 'VISIT', domain: 'gamewiki.test' },
      { type: 'PING', host: 'clips.test' },
      { type: 'PROBE', url: 'clips.test' },
      { type: 'QUERY', domain: 'clips.test', server: 'home' },
    ]);
    expect(ids(s)).toEqual(
      expect.arrayContaining(['visit.clips.proxy', 'visit.gamewiki.proxy', 'ping.clips.ok', 'probe.clips.ok', 'dns.home.clips.a']),
    );
    expect(cur(s).lookups.map((l) => l.split(':')[0]).sort()).toEqual(['clips.test']);
  });
  it('重启路由器没用；网络重置能修好，但多花 15 分钟并失去“精准”星', () => {
    const r = play('proxy', [{ type: 'REBOOT' }, { type: 'VISIT', domain: 'clips.test' }]);
    expect(ids(r)).toContain('visit.clips.proxy');
    const n = play('proxy', [{ type: 'VISIT', domain: 'clips.test' }, { type: 'NET_RESET' }, { type: 'VISIT', domain: 'clips.test' }, { type: 'CLAIM' }]);
    expect(cur(n).status).toBe('cleared');
    expect(cur(n).now).toBe(5 + 15 + 5 + 1);
    expect(stars(n).precise).toBe(false);
  });
});

describe('第十天：带宽被占满', () => {
  it('ping 网关快、ping 游戏服务器慢；都不丢包', () => {
    const s = play('bandwidth', [
      { type: 'PING', host: 'gateway' },
      { type: 'PING', host: 'voice.event.test' },
    ]);
    expect(ids(s)).toEqual(['ping.gw.ok', 'ping.voice-event.slow']);
  });
  it('换频段、重启都没用；打开“游戏优先”也能通关且保留“精准”星', () => {
    const tried = play('bandwidth', [
      { type: 'SET_BAND', band: '5' },
      { type: 'REBOOT' },
      { type: 'VISIT', domain: 'voice.event.test' },
      { type: 'START_MATCH' },
    ]);
    expect(cur(tried).verified).toBe(false);
    expect(ids(tried)).toContain('voice.lag');
    const qos = play('bandwidth', [
      { type: 'VISIT', domain: 'voice.event.test' },
      { type: 'VIEW_TRAFFIC' },
      { type: 'SET_QOS', on: true },
      { type: 'VISIT', domain: 'voice.event.test' },
      { type: 'START_MATCH' },
    ]);
    expect(cur(qos).status).toBe('cleared');
    expect(stars(qos)).toEqual({ precise: true, grounded: true });
  });
});

describe('命令行界面与引擎看到的是同一件事', () => {
  it('ping / curl 的显示模式和引擎记录的观察一致', () => {
    const cases: [ChapterId, Action[], string][] = [
      ['hosts', [], 'gamewiki.test'],
      ['portal', [], GATEWAY],
      ['portal', [], 'voice.event.test'],
      ['bandwidth', [], 'voice.event.test'],
      ['wifi', [], GATEWAY],
      ['dns', [], 'gamewiki.test'],
      ['proxy', [], 'clips.test'],
    ];
    for (const [c, pre, h] of cases) {
      const s = play(c, pre);
      const mode = pingMode(c, cur(s), h);
      const after = run([{ type: 'PING', host: h }], s);
      expect(ids(after).some((id) => id.endsWith(`.${mode}`))).toBe(true);
      if (h !== GATEWAY) {
        const pm = probeMode(c, cur(s), h);
        const p = run([{ type: 'PROBE', url: h }], s);
        expect(ids(p).some((id) => id.startsWith('probe.') && id.endsWith(`.${pm === 'nx' ? 'nx' : pm}`))).toBe(true);
      }
    }
  });
  it('前六天的页面不受新故障影响', () => {
    for (const c of CHAPTERS.slice(0, 6)) {
      const ch = cur(enter(c));
      for (const d of ['weather.test', 'clips.test']) expect(['ok', 'certdate']).toContain(pageKind(c, ch, d));
    }
  });
});
