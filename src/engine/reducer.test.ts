import { describe, expect, it } from 'vitest';
import { createInitialState, reduce } from './reducer';
import type { Action, ChapterId, GameState } from './types';
import { CHAPTERS } from './types';
import { LEVELS, pathCost } from '../levels';
import { MOM_CALL_MINUTES } from '../levels/types';
import { CARD_IDS } from '../levels/handbook';
import { zh } from '../locales/zh';
import { en } from '../locales/en';
import { chatMessages, chatView, clockView, consoleLines, cur, debriefView, extBlocked, netRows, nextStepKey } from '../selectors';

const run = (actions: Action[], from: GameState = createInitialState()) => actions.reduce(reduce, from);
const ch = (s: GameState) => cur(s);

/** 进入某一天的桌面（该天必须已解锁） */
const enter = (c: ChapterId, cleared: ChapterId[] = CHAPTERS.slice(0, CHAPTERS.indexOf(c))): GameState =>
  run(
    [{ type: 'SELECT_CHAPTER', chapter: c }, { type: 'FINISH_INTRO' }, { type: 'GOTO', scene: 'desktop' }],
    createInitialState(undefined, cleared),
  );
const play = (c: ChapterId, actions: Action[]) => run(actions, enter(c));

describe('每一天：预期的最短路径能通关，且预算至少是它的两倍', () => {
  for (const c of CHAPTERS) {
    it(c, () => {
      const lv = LEVELS[c];
      expect(lv.clock.budget).toBeGreaterThanOrEqual(2 * pathCost(lv.minPath));
      const s = play(c, lv.minPath);
      expect(ch(s).status).toBe('cleared');
      expect(s.scene).toBe('debrief');
      expect(ch(s).now).toBe(pathCost(lv.minPath));
      expect(s.cleared).toContain(c);
    });
  }

  it('相同动作序列产生相同状态', () => {
    for (const c of CHAPTERS) expect(play(c, LEVELS[c].minPath)).toEqual(play(c, LEVELS[c].minPath));
  });
});

describe('解锁与章节推进', () => {
  it('未通关前一天时不能进入后一天', () => {
    const s = run([{ type: 'SELECT_CHAPTER', chapter: 'tls' }]);
    expect(s.current).toBe('dns');
    expect(s.notice?.key).toBe('notice.locked');
  });

  it('通关后“下一天”进入下一章的玄关；最后一天之后进入结局', () => {
    const d1 = play('dns', LEVELS.dns.minPath);
    const d2 = run([{ type: 'NEXT_CHAPTER' }], d1);
    expect(d2.current).toBe('tls');
    expect(d2.scene).toBe('door');
    expect(ch(d2).status).toBe('investigating');
    const d4 = run([{ type: 'NEXT_CHAPTER' }], play('combined', LEVELS.combined.minPath));
    expect(d4.current).toBe('wifi');
    const d7 = run([{ type: 'NEXT_CHAPTER' }], play('phish', LEVELS.phish.minPath));
    expect(d7.current).toBe('hosts');
    const end = run([{ type: 'NEXT_CHAPTER' }], play('bandwidth', LEVELS.bandwidth.minPath));
    expect(end.scene).toBe('ending');
  });

  it('没通关时“下一天”无效', () => {
    const s = run([{ type: 'NEXT_CHAPTER' }], enter('dns'));
    expect(s.current).toBe('dns');
    expect(s.scene).toBe('desktop');
  });

  it('重来一天只重置这一天，不影响已通关记录', () => {
    const s = run([{ type: 'RESET_CHAPTER' }], play('tls', LEVELS.tls.minPath));
    expect(ch(s).status).toBe('investigating');
    expect(ch(s).now).toBe(0);
    expect(s.cleared).toEqual(['dns', 'tls']);
  });
});

describe('第一天：家庭 DNS 过滤', () => {
  const OPEN: Action[] = [{ type: 'VISIT', domain: 'gamewiki.test' }];

  it('只放行主域名：页面出来了，但图片与出装没加载，不算通关', () => {
    const s = play('dns', [...OPEN, { type: 'ADD_EXCEPTION', domain: 'gamewiki.test' }, ...OPEN]);
    expect(ch(s).observed['visit.gamewiki.partial']).toBeDefined();
    expect(ch(s).status).toBe('investigating');
    expect(nextStepKey(s)).toBe('step.dns.partial');
    expect(netRows(s, 'gamewiki.test').some((r) => r.status === 'net::ERR_NAME_NOT_RESOLVED')).toBe(true);
  });

  it('通配 *.gamewiki.test 只覆盖子域名，不覆盖 gamewiki.test 本身', () => {
    const s = play('dns', [{ type: 'ADD_EXCEPTION', domain: '*.gamewiki.test' }, ...OPEN]);
    expect(ch(s).observed['visit.gamewiki.fail']).toBeDefined();
    const done = run([{ type: 'ADD_EXCEPTION', domain: 'gamewiki.test' }, ...OPEN], s);
    expect(ch(done).status).toBe('cleared');
    expect(debriefView(done)!.notes).toContain('deb.dns.wildcard');
  });

  it('放行无关网站无效；格式不对的条目被拒绝', () => {
    const a = play('dns', [{ type: 'ADD_EXCEPTION', domain: 'weather.test' }]);
    expect(a.notice?.key).toBe('notice.exceptionNoEffect');
    const b = play('dns', [{ type: 'ADD_EXCEPTION', domain: 'evil.example' }]);
    expect(b.notice?.key).toBe('notice.unknownDomain');
    expect(ch(b).exceptions).toEqual([]);
  });

  it('整个关掉安全套餐：能通关，但妈妈打电话耽误 10 分钟，失去“精准”星', () => {
    const before = play('dns', OPEN);
    const off = run([{ type: 'SET_SAFETY', on: false }], before);
    expect(ch(off).now - ch(before).now).toBe(3 + MOM_CALL_MINUTES);
    const done = run(OPEN, off);
    expect(ch(done).status).toBe('cleared');
    const v = debriefView(done)!;
    expect(v.stars.precise).toBe(false);
    expect(v.notes).toContain('deb.dns.broad');
    expect(done.best.dns).toBeLessThan(3);
  });

  it('精准路径拿满三星', () => {
    const done = play('dns', LEVELS.dns.minPath);
    expect(debriefView(done)!.stars).toEqual({ precise: true, grounded: true });
    expect(done.best.dns).toBe(3);
  });

  it('没看拦截记录就放行：通关但失去“有依据”星；游戏中提示不评价', () => {
    const lucky = play('dns', [
      { type: 'ADD_EXCEPTION', domain: 'gamewiki.test' },
      { type: 'ADD_EXCEPTION', domain: 'img.gamewiki.test' },
    ]);
    expect(lucky.notice?.key).toBe('notice.exceptionAdded');
    const done = run(OPEN, lucky);
    expect(debriefView(done)!.stars.grounded).toBe(false);
    expect(debriefView(done)!.notes).toContain('deb.dns.ungrounded');
  });

  it('重启路由器：花 8 分钟，清空拦截记录，规则不变', () => {
    const s = play('dns', [...OPEN, { type: 'REBOOT' }]);
    expect(ch(s).now).toBe(5 + 8);
    expect(ch(s).lookups).toEqual([]);
    expect(ch(run(OPEN, s)).observed['visit.gamewiki.fail']).toBeDefined();
  });

  it('清 DNS 缓存、清浏览器缓存都不改变结果，重复做不再耗时', () => {
    const s = play('dns', [{ type: 'FLUSH_DNS' }, { type: 'CLEAR_CACHE' }, { type: 'FLUSH_DNS' }, ...OPEN]);
    expect(ch(s).now).toBe(1 + 2 + 5);
    expect(ch(s).observed['visit.gamewiki.fail']).toBeDefined();
  });
});

describe('第二天：TLS 阶段异常', () => {
  it('家里路由器放行 community.test；单次 reset 只是阶段观察', () => {
    const s = play('tls', [
      { type: 'VISIT', domain: 'community.test' },
      { type: 'VIEW_LOG' },
      { type: 'PROBE', url: 'community.test' },
    ]);
    expect(ch(s).observed['visit.community.reset']).toBeDefined();
    expect(ch(s).observed['filter.community.allow']).toBeDefined();
    expect(ch(s).observed['probe.community.reset']?.textKey).toBe('obs.probe.reset');
    expect(ch(s).status).toBe('investigating');
  });

  it('改放行名单对 community.test 无效（家里本来就没拦）', () => {
    const s = play('tls', [
      { type: 'VISIT', domain: 'community.test' },
      { type: 'ADD_EXCEPTION', domain: 'community.test' },
    ]);
    expect(s.notice?.key).toBe('notice.exceptionNoEffect');
    expect(ch(s).exceptions).toEqual([]);
    expect(ch(run([{ type: 'VISIT', domain: 'community.test' }], s)).lastVisit?.ok).toBe(false);
  });

  it('同 IP 的移动版入口可用；只在移动版页面上登录才算通关', () => {
    const s = play('tls', [{ type: 'VISIT', domain: 'community.test' }, { type: 'LOGIN' }]);
    expect(ch(s).status).toBe('investigating');
    const ok = play('tls', [{ type: 'PROBE', url: 'm.community.test' }]);
    expect(ch(ok).observed['probe.m-community.ok']).toBeDefined();
  });

  it('复盘对照了玩家做过的事，且真值里不点名任何实施者', () => {
    const v = debriefView(
      play('tls', [
        { type: 'VISIT', domain: 'community.test' },
        { type: 'VIEW_LOG' },
        { type: 'PROBE', url: 'community.test' },
        { type: 'PROBE', url: 'm.community.test' },
        { type: 'VISIT', domain: 'm.community.test' },
        { type: 'LOGIN' },
      ]),
    )!;
    expect(v.notes).toEqual(expect.arrayContaining(['deb.tls.home', 'deb.tls.compare']));
    const text = [...v.truth, ...v.lessons, ...v.flow.map((f) => f.key)].map((k) => zh[k as keyof typeof zh]).join('');
    expect(text).not.toMatch(/GFW|防火长城/);
  });
});

describe('第二天：家里的“万能操作”都没用', () => {
  it('重启路由器、清缓存、关安全套餐后，主站仍被重置；失去“精准”星', () => {
    const s = play('tls', [
      { type: 'VISIT', domain: 'community.test' },
      { type: 'REBOOT' },
      { type: 'FLUSH_DNS' },
      { type: 'CLEAR_CACHE' },
      { type: 'SET_SAFETY', on: false },
      { type: 'VISIT', domain: 'community.test' },
    ]);
    expect(ch(s).lastVisit?.ok).toBe(false);
    const done = run([{ type: 'VISIT', domain: 'm.community.test' }, { type: 'LOGIN' }], s);
    expect(ch(done).status).toBe('cleared');
    expect(debriefView(done)!.stars.precise).toBe(false);
    expect(debriefView(done)!.notes).toEqual(expect.arrayContaining(['deb.reboot', 'deb.tls.cache', 'deb.tls.safety']));
  });

  it('证书：主站握手没完成拿不到证书；移动版证书同时写着两个名字', () => {
    const a = play('tls', [{ type: 'VISIT', domain: 'community.test' }, { type: 'VIEW_CERT', domain: 'community.test' }]);
    expect(ch(a).observed['cert.community.none']).toBeDefined();
    const b = play('tls', [{ type: 'VISIT', domain: 'm.community.test' }, { type: 'VIEW_CERT', domain: 'm.community.test' }]);
    expect(ch(b).observed['cert.m-community']?.params.names).toBe('community.test, m.community.test');
  });
});

describe('第三天：QUIC 恢复 + 客户端拦截', () => {
  const OPEN: Action[] = [{ type: 'VISIT', domain: 'event.test' }];

  it('QUIC 失败的同时页面本体成功；join.js 被本机扩展拦截', () => {
    const s = play('combined', [...OPEN, { type: 'DEVTOOLS', domain: 'event.test' }]);
    const rows = netRows(s, 'event.test');
    expect(rows.find((r) => r.proto.startsWith('h3'))?.status).toBe('QUIC_HANDSHAKE_FAILED');
    expect(rows.find((r) => r.name === 'event.test' && r.proto === 'h2')?.status).toBe('200');
    expect(rows.find((r) => r.name === 'join.js')?.status).toBe('net::ERR_BLOCKED_BY_CLIENT');
    expect(extBlocked(s)).toHaveLength(1);
  });

  it('只关掉 QUIC 并刷新：QUIC 那条消失，但脚本仍被拦、按钮仍无效', () => {
    const s = play('combined', [
      ...OPEN,
      { type: 'SET_QUIC', enabled: false },
      { type: 'VISIT', domain: 'event.test' },
      { type: 'JOIN' },
    ]);
    expect(netRows(s, 'event.test').some((r) => r.proto.startsWith('h3'))).toBe(false);
    expect(ch(s).eventLoad?.script).toBe(false);
    expect(ch(s).status).toBe('investigating');
    expect(consoleLines(s, 'event.test').map((l) => l.key)).toContain('con.join');
  });

  it('暂停扩展但不刷新：按钮仍无效；刷新后脚本与按钮一起恢复', () => {
    const paused = play('combined', [...OPEN, { type: 'EXT_SET', mode: 'site' }, { type: 'JOIN' }]);
    expect(ch(paused).status).toBe('investigating');
    const done = run([{ type: 'VISIT', domain: 'event.test' }, { type: 'JOIN' }], paused);
    expect(ch(done).eventLoad?.script).toBe(true);
    expect(ch(done).status).toBe('cleared');
  });

  it('多故障共存：QUIC 一直失败也不妨碍通关；复盘说明 QUIC 不是原因', () => {
    const done = play('combined', LEVELS.combined.minPath);
    expect(ch(done).quicEnabled).toBe(true);
    expect(debriefView(done)!.notes).toContain('deb.c.quicLeft');
    const off = play('combined', [
      ...OPEN,
      { type: 'SET_QUIC', enabled: false },
      { type: 'EXT_SET', mode: 'site' },
      { type: 'VISIT', domain: 'event.test' },
      { type: 'JOIN' },
    ]);
    expect(debriefView(off)!.notes).toContain('deb.c.quicOff');
  });

  it('curl 能下载 join.js：服务器没问题（拦截只在浏览器里）', () => {
    const s = play('combined', [{ type: 'PROBE', url: 'event.test/static/join.js' }]);
    expect(ch(s).observed['probe.joinjs.ok']).toBeDefined();
  });

  it('三种放行方式都能通关；“暂停全部”失去“精准”星，“只允许脚本”拿满', () => {
    for (const [mode, precise] of [['script', true], ['site', true], ['all', false]] as const) {
      const s = play('combined', [
        ...OPEN,
        { type: 'DEVTOOLS', domain: 'event.test' },
        { type: 'EXT_SET', mode },
        ...OPEN,
        { type: 'JOIN' },
      ]);
      expect(ch(s).status).toBe('cleared');
      expect(debriefView(s)!.stars.precise).toBe(precise);
    }
  });

  it('关着 QUIC 通关也算“改多了”', () => {
    const s = play('combined', [...OPEN, { type: 'SET_QUIC', enabled: false }, { type: 'EXT_SET', mode: 'script' }, ...OPEN, { type: 'JOIN' }]);
    expect(debriefView(s)!.stars.precise).toBe(false);
  });

  it('扩展只在第三天存在；前两天没有拦截', () => {
    const s = play('tls', [{ type: 'VISIT', domain: 'event.test' }, { type: 'EXT_SET', mode: 'site' }]);
    expect(ch(s).extMode).toBe('none');
    expect(ch(s).eventLoad?.script).toBe(true);
  });
});

describe('第四天：家里的无线', () => {
  const OPEN: Action[] = [{ type: 'VISIT', domain: 'voice.event.test' }];

  it('连网关都丢包；其他日子 ping 网关不丢包', () => {
    const s = play('wifi', [{ type: 'PING', host: 'gateway' }]);
    expect(ch(s).observed['ping.gw.loss']).toBeDefined();
    const other = play('combined', [{ type: 'PING', host: 'gateway' }]);
    expect(ch(other).observed['ping.gw.ok']).toBeDefined();
  });

  it('丢包时开不了团战；重启路由器、清 DNS 都没用', () => {
    const s = play('wifi', [...OPEN, { type: 'REBOOT' }, { type: 'FLUSH_DNS' }, ...OPEN, { type: 'START_MATCH' }]);
    expect(ch(s).status).toBe('investigating');
    expect(s.notice?.key).toBe('notice.voiceBad');
  });

  it('换 5GHz 或关微波炉，都能开团；重启过就失去“精准”星', () => {
    for (const fix of [{ type: 'SET_BAND', band: '5' }, { type: 'MICROWAVE_OFF' }] as Action[]) {
      const s = play('wifi', [{ type: 'PING', host: 'gateway' }, fix, ...OPEN, { type: 'START_MATCH' }]);
      expect(ch(s).status).toBe('cleared');
      expect(debriefView(s)!.stars).toEqual({ precise: true, grounded: true });
    }
    const r = play('wifi', [{ type: 'REBOOT' }, { type: 'SET_BAND', band: '5' }, ...OPEN, { type: 'START_MATCH' }]);
    expect(debriefView(r)!.stars).toEqual({ precise: false, grounded: false });
  });
});

describe('第五天：电脑时钟', () => {
  const OPEN: Action[] = [{ type: 'VISIT', domain: 'event.test' }];

  it('所有 HTTPS 网站都显示证书日期错误；路由器后台（http）正常显示正确时间', () => {
    const s = play('clock', [...OPEN, { type: 'VISIT', domain: 'gamewiki.test' }, { type: 'ROUTER_STATUS' }]);
    expect(ch(s).observed['visit.event.certdate']).toBeDefined();
    expect(ch(s).observed['visit.gamewiki.certdate']).toBeDefined();
    expect(ch(s).observed['router.time']).toBeDefined();
  });

  it('强行“继续前往”：能看到页面，但签到失败；失去“精准”星', () => {
    const s = play('clock', [...OPEN, { type: 'CERT_BYPASS', domain: 'event.test' }, ...OPEN, { type: 'CLAIM' }]);
    expect(ch(s).observed['visit.event.insecure']).toBeDefined();
    expect(ch(s).observed['claim.fail']).toBeDefined();
    expect(ch(s).status).toBe('investigating');
    const done = run([{ type: 'SYNC_TIME' }, ...OPEN, { type: 'CLAIM' }], s);
    expect(ch(done).status).toBe('cleared');
    expect(debriefView(done)!.stars.precise).toBe(false);
  });

  it('curl 也报“证书尚未生效”；同步时间后一切正常', () => {
    const s = play('clock', [{ type: 'PROBE', url: 'event.test' }]);
    expect(ch(s).observed['probe.event.notyet']).toBeDefined();
    const fixed = run([{ type: 'SYNC_TIME' }, { type: 'PROBE', url: 'weather.test' }], s);
    expect(ch(fixed).observed['probe.weather.ok']).toBeDefined();
    expect(debriefView(play('clock', LEVELS.clock.minPath))!.stars).toEqual({ precise: true, grounded: true });
  });

  it('其他日子里同步时间不会改变什么', () => {
    const s = play('wifi', [{ type: 'SYNC_TIME' }]);
    expect(s.notice?.key).toBe('notice.timeOk');
  });
});

describe('第六天：仿冒网站', () => {
  it('仿冒网站与真社区 IP 不同，证书签给另一个名字', () => {
    const s = play('phish', [
      { type: 'QUERY', domain: 'm.cornmunity.test', server: 'home' },
      { type: 'QUERY', domain: 'm.community.test', server: 'home' },
      { type: 'VISIT', domain: 'm.cornmunity.test' },
      { type: 'VIEW_CERT', domain: 'm.cornmunity.test' },
    ]);
    expect(ch(s).observed['dns.home.m-cornmunity.a']?.params.ip).not.toBe(ch(s).observed['dns.home.m-community.a']?.params.ip);
    expect(ch(s).observed['cert.m-cornmunity']?.params.names).toBe('m.cornmunity.test');
  });

  it('在仿冒网站输密码：领取被锁住，要先改密码；改完能通关但失去两颗星', () => {
    const s = play('phish', [
      { type: 'VISIT', domain: 'm.cornmunity.test' },
      { type: 'FAKE_LOGIN' },
      { type: 'VISIT', domain: 'm.community.test' },
      { type: 'CLAIM' },
    ]);
    expect(ch(s).phished).toBe(true);
    expect(ch(s).status).toBe('investigating');
    expect(s.notice?.key).toBe('notice.claimLocked');
    const done = run([{ type: 'CHANGE_PASSWORD' }, { type: 'CLAIM' }], s);
    expect(ch(done).status).toBe('cleared');
    expect(debriefView(done)!.stars).toEqual({ precise: false, grounded: false });
  });

  it('根本不点群里的链接，直接用书签去真网站：满星', () => {
    const s = play('phish', [{ type: 'VISIT', domain: 'm.community.test' }, { type: 'CLAIM' }]);
    expect(debriefView(s)!.stars).toEqual({ precise: true, grounded: true });
    expect(debriefView(s)!.notes).toContain('deb.phish.never');
  });

  it('群里的“福利官”只是故事里的角色：他的链接不进入观察记录', () => {
    const s = enter('phish');
    expect(chatView(s).msgs.some((m) => m.who === 'fuli' && m.link === 'm.cornmunity.test')).toBe(true);
    expect(Object.keys(ch(s).observed)).toEqual([]);
  });
});

describe('三个故障来源彼此独立', () => {
  it('第二、三天百科能打开；community.test 在每一天都被重置', () => {
    for (const c of ['tls', 'combined'] as const) {
      const s = play(c, [{ type: 'VISIT', domain: 'gamewiki.test' }, { type: 'VISIT', domain: 'community.test' }]);
      expect(ch(s).observed['visit.gamewiki.ok']).toBeDefined();
      expect(ch(s).observed['visit.community.reset']).toBeDefined();
    }
  });
});

describe('原因只在通关时揭晓', () => {
  it('通关前复盘为空；状态里不含真值文案', () => {
    for (const c of CHAPTERS) {
      const mid = play(c, LEVELS[c].minPath.slice(0, -1));
      expect(debriefView(mid)).toBeNull();
      expect(JSON.stringify(mid)).not.toMatch(/truth\.|flow\.|lesson\./);
    }
  });

  it('复盘里“你看到的”只列玩家真的触发过的结果', () => {
    const v = debriefView(play('dns', LEVELS.dns.minPath))!;
    expect(v.seen.map((o) => o.id)).toEqual(['visit.gamewiki.fail', 'filter.block', 'filter.img.block', 'visit.gamewiki.partial']);
    expect(v.after?.id).toBe('visit.gamewiki.ok');
  });
});

describe('时间', () => {
  it('重复、无新信息的操作不耗时；提示和切换场景也不耗时', () => {
    const once = play('dns', [{ type: 'VISIT', domain: 'gamewiki.test' }]);
    const more = run(
      [
        { type: 'VISIT', domain: 'gamewiki.test' },
        { type: 'HINT' },
        { type: 'GOTO', scene: 'room' },
        { type: 'GOTO', scene: 'desktop' },
        { type: 'ADD_EXCEPTION', domain: 'weather.test' },
        { type: 'DEVTOOLS', domain: 'weather.test' },
        { type: 'EXT_VIEW' },
      ],
      once,
    );
    expect(ch(more).now).toBe(ch(once).now);
  });

  const burn = (): Action[] => {
    const a: Action[] = [];
    for (const d of ['gamewiki.test', 'weather.test', 'campusnews.test', 'recipes.test']) {
      a.push({ type: 'VISIT', domain: d }, { type: 'QUERY', domain: d, server: 'home' }, { type: 'QUERY', domain: d, server: 'auth' });
    }
    a.push({ type: 'VIEW_LOG' }, { type: 'VIEW_POLICY' }, { type: 'REBOOT' }, { type: 'FLUSH_DNS' }, { type: 'CLEAR_CACHE' }, { type: 'PROBE', url: 'weather.test' });
    return a;
  };

  it('到点没完成：被抓到；之后只能重来或回标题', () => {
    const s = run(burn(), enter('dns'));
    expect(ch(s).status).toBe('caught');
    expect(s.scene).toBe('caught');
    expect(run([{ type: 'GOTO', scene: 'desktop' }], s).scene).toBe('caught');
    const retry = run([{ type: 'RESET_CHAPTER' }], s);
    expect(ch(retry).now).toBe(0);
    expect(retry.scene).toBe('desktop');
  });

  it('轻松模式不会被抓到', () => {
    const relaxed = run([{ type: 'SET_SETTINGS', settings: { relaxed: true } }], enter('dns'));
    const s = run(burn(), relaxed);
    expect(ch(s).now).toBeGreaterThanOrEqual(LEVELS.dns.clock.budget);
    expect(ch(s).status).toBe('investigating');
  });

  it('完成任务的那一步越过到家时间，也算通关', () => {
    const domains = ['gamewiki.test', 'weather.test', 'campusnews.test', 'recipes.test'];
    const s = run(
      [
        ...domains.map((d): Action => ({ type: 'VISIT', domain: d })),
        ...domains.map((d): Action => ({ type: 'QUERY', domain: d, server: 'home' })),
        ...domains.map((d): Action => ({ type: 'QUERY', domain: d, server: 'auth' })),
        { type: 'VIEW_LOG' },
        { type: 'VIEW_POLICY' },
        { type: 'ADD_EXCEPTION', domain: 'gamewiki.test' },
        { type: 'ADD_EXCEPTION', domain: 'img.gamewiki.test' },
      ],
      enter('dns'),
    );
    expect(ch(s).now).toBe(58);
    expect(ch(s).status).toBe('investigating');
    const after = run([{ type: 'VISIT', domain: 'gamewiki.test' }], s);
    expect(ch(after).now).toBeGreaterThanOrEqual(LEVELS.dns.clock.budget);
    expect(ch(after).status).toBe('cleared');
  });

  it('每一天的时钟从各自的开始时间算起', () => {
    expect(clockView(enter('dns')).label).toBe('11:00');
    expect(clockView(enter('tls')).label).toBe('10:40');
    expect(clockView(enter('combined')).label).toBe('14:20');
  });
});

describe('怪谈手册', () => {
  it('开局没有卡片；卡片只因玩家真的遇到的现象而解锁，且跨天保留', () => {
    expect(enter('dns').handbook).toEqual([]);
    const d1 = play('dns', [{ type: 'VISIT', domain: 'gamewiki.test' }]);
    expect(d1.handbook).toEqual(expect.arrayContaining(['dns', 'nxdomain']));
    expect(d1.handbook).not.toContain('filter');
    const d1b = run([{ type: 'VIEW_LOG' }], d1);
    expect(d1b.handbook).toContain('filter');
    expect(d1b.handbook).not.toContain('reset');
    const next = run([{ type: 'START' }], d1b);
    expect(next.handbook).toEqual(d1b.handbook);
  });

  it('每天的正确路径加常见红鲱鱼，能解锁全部卡片', () => {
    let s = createInitialState();
    const go = (c: ChapterId, a: Action[]) => {
      s = run([{ type: 'SELECT_CHAPTER', chapter: c }, { type: 'FINISH_INTRO' }, { type: 'GOTO', scene: 'desktop' }, ...a], s);
    };
    go('dns', [
      { type: 'VISIT', domain: 'weather.test' },
      { type: 'QUERY', domain: 'gamewiki.test', server: 'auth' },
      { type: 'REBOOT' },
      { type: 'FLUSH_DNS' },
      ...LEVELS.dns.minPath,
    ]);
    go('tls', [
      { type: 'PROBE', url: 'community.test' },
      { type: 'VISIT', domain: 'm.community.test' },
      { type: 'VIEW_CERT', domain: 'm.community.test' },
      ...LEVELS.tls.minPath,
    ]);
    go('combined', LEVELS.combined.minPath);
    go('wifi', [{ type: 'ROUTER_STATUS' }, { type: 'WIFI_SCAN' }, ...LEVELS.wifi.minPath]);
    go('clock', LEVELS.clock.minPath);
    go('phish', LEVELS.phish.minPath);
    for (const c of ['hosts', 'portal', 'proxy', 'bandwidth'] as const) go(c, LEVELS[c].minPath);
    expect([...s.handbook].sort()).toEqual([...CARD_IDS].sort());
  });
});

describe('群聊与文案', () => {
  it('通关后出现“汇报”选项；选了之后同学回复，然后没有更多选项', () => {
    for (const c of CHAPTERS) {
      const done = play(c, LEVELS[c].minPath);
      const v = chatView(done);
      expect(v.options.length).toBeGreaterThan(0);
      const after = run([{ type: 'CHAT', option: v.options[0].id }], done);
      expect(chatMessages(after).length).toBeGreaterThan(v.msgs.length);
      expect(chatView(after).options).toEqual([]);
    }
  });

  it('选项要先遇到对应的现象才出现；乱选的选项被忽略', () => {
    const fresh = enter('tls');
    expect(chatView(fresh).options.map((o) => o.id)).not.toContain('tls.reset');
    expect(run([{ type: 'CHAT', option: 'tls.which' }], fresh)).toEqual(fresh);
    const reset = run([{ type: 'VISIT', domain: 'community.test' }], fresh);
    expect(chatView(reset).options.map((o) => o.id)).toContain('tls.reset');
  });

  it('第二天：问小林用什么网址，她给出官方手机版链接；聊天不耗时间', () => {
    const s = play('tls', [
      { type: 'VISIT', domain: 'community.test' },
      { type: 'CHAT', option: 'tls.reset' },
      { type: 'CHAT', option: 'tls.which' },
    ]);
    expect(chatMessages(s).some((m) => m.link === 'm.community.test')).toBe(true);
    expect(ch(s).now).toBe(5);
    expect(nextStepKey(s)).toBe('step.tls.alt');
  });

  it('聊天只推进故事：不改变模拟结果', () => {
    const a = play('combined', [{ type: 'VISIT', domain: 'event.test' }, { type: 'JOIN' }]);
    const b = run([{ type: 'CHAT', option: 'c.nothing' }, { type: 'CHAT', option: 'c.boo' }], a);
    expect(ch(b).observed).toEqual(ch(a).observed);
    expect(ch(b).now).toBe(ch(a).now);
    expect(ch(b).chat).toEqual(['c.nothing', 'c.boo']);
  });

  it('中英文案键一致', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(zh).sort());
  });
});
