/**
 * 第四到第六天。设计原则与前三天相同：任务真正完成即通关；原因在复盘揭晓；
 * 每天都有一个“看起来能用”的错误做法，以及一个只在家里/本机能修好的真实原因。
 */
import type { ChapterLevel } from './types';

/**
 * 第四天：语音一直断（家里的无线）。
 * 故障：管家小幽为了“给午饭保温”一直开着厨房微波炉，2.4GHz Wi-Fi 被干扰，丢包严重。
 * 关键排查：先 ping 路由器（网关）。连网关都丢包，问题就在家里，而不在游戏服务器。
 * 通关：在语音房间点“开始团战”且通话质量正常。精准修法：换到 5GHz，或关掉微波炉。
 */
export const WIFI_LEVEL: ChapterLevel = {
  id: 'wifi',
  clock: { start: 11 * 60 + 20, budget: 50, warnAt: [20, 10] },
  minPath: [
    { type: 'VISIT', domain: 'voice.event.test' },
    { type: 'START_MATCH' },
    { type: 'PING', host: 'voice.event.test' },
    { type: 'PING', host: 'gateway' },
    { type: 'SET_BAND', band: '5' },
    { type: 'VISIT', domain: 'voice.event.test' },
    { type: 'START_MATCH' },
  ],
  bookmarks: ['voice.event.test', 'event.test', 'gamewiki.test', 'weather.test'],
  seenOrder: [
    'visit.voice.lossy',
    'voice.bad',
    'ping.voice-event.loss',
    'ping.gw.loss',
    'wifi.interference',
    'router.reboot',
    'dns.flush',
    'home.microwave',
    'wifi.band5',
    'ping.gw.ok',
  ],
  afterId: 'match.ok',
  nextStep(ch) {
    const o = ch.observed;
    if (ch.band === '5' || ch.microwaveOff) return 'step.wifi.retry';
    if (!o['visit.voice.lossy']) return 'step.wifi.visit';
    if (!o['voice.bad']) return 'step.wifi.try';
    if (!Object.keys(o).some((id) => id.startsWith('ping.'))) return 'step.wifi.ping';
    if (!o['ping.gw.loss']) return 'step.wifi.gateway';
    return 'step.wifi.fix';
  },
  notes(ch) {
    const n: string[] = [];
    const o = ch.observed;
    if (o['ping.gw.loss']) n.push('deb.wifi.gateway');
    else n.push('deb.wifi.nogateway');
    if (ch.band === '5') n.push('deb.wifi.band');
    if (ch.microwaveOff) n.push('deb.wifi.microwave');
    if (ch.reboots > 0) n.push('deb.reboot');
    if (ch.fixGrounded === false) n.push('deb.wifi.ungrounded');
    return n;
  },
  stars: (ch) => ({
    precise: ch.reboots === 0 && !ch.safetyEver,
    grounded: ch.fixGrounded === true,
  }),
};

/**
 * 第五天：所有网站都“不安全”（电脑时钟）。
 * 故障：昨晚停电，电脑的日期被重置到 2009 年，所有 HTTPS 证书看起来都“尚未生效”。
 * 关键排查：所有网站一起出错→先怀疑本机；证书详情里的有效期 vs 电脑日期；路由器后台的时间是对的。
 * 通关：同步电脑时间后，在活动页领取签到奖励。“继续前往（不安全）”能看到页面但领取会失败，并失去“精准”星。
 */
export const CLOCK_LEVEL: ChapterLevel = {
  id: 'clock',
  clock: { start: 10 * 60, budget: 50, warnAt: [20, 10] },
  minPath: [
    { type: 'VISIT', domain: 'event.test' },
    { type: 'VIEW_CERT', domain: 'event.test' },
    { type: 'SYNC_TIME' },
    { type: 'VISIT', domain: 'event.test' },
    { type: 'CLAIM' },
  ],
  bookmarks: ['event.test', 'gamewiki.test', 'weather.test', 'm.community.test'],
  seenOrder: [
    'visit.event.certdate',
    'visit.gamewiki.certdate',
    'visit.weather.certdate',
    'cert.event.notyet',
    'probe.event.notyet',
    'router.time',
    'cert.bypass',
    'visit.event.insecure',
    'claim.fail',
    'router.reboot',
    'cache.clear',
    'sys.timeSync',
  ],
  afterId: 'claim.ok',
  nextStep(ch) {
    const o = ch.observed;
    if (ch.clockFixed) return 'step.clock.retry';
    if (!o['visit.event.certdate']) return 'step.clock.visit';
    if (!Object.keys(o).some((id) => id.startsWith('visit.') && id.endsWith('.certdate') && id !== 'visit.event.certdate'))
      return 'step.clock.compare';
    if (!Object.keys(o).some((id) => id.endsWith('.notyet'))) return 'step.clock.cert';
    return 'step.clock.fix';
  },
  notes(ch) {
    const n: string[] = [];
    const o = ch.observed;
    if (ch.certBypass.length > 0) n.push('deb.clock.bypass');
    if (Object.keys(o).filter((id) => id.endsWith('.certdate')).length >= 2) n.push('deb.clock.all');
    if (o['router.time']) n.push('deb.clock.router');
    if (ch.reboots > 0) n.push('deb.reboot');
    if (ch.fixGrounded === false) n.push('deb.clock.ungrounded');
    return n;
  },
  stars: (ch) => ({
    precise: ch.certBypass.length === 0 && ch.reboots === 0,
    grounded: ch.fixGrounded === true,
  }),
};

/**
 * 第六天：穿着官方外衣的网站（仿冒网站）。
 * 故障：群里混进来一个“活动福利官”，发了 m.cornmunity.test（rn 冒充 m）的“领皮肤”链接。
 * 线索：网址拼写、浏览器没有自动填密码、证书签给了另一个名字、IP 不同。
 * 通关：在真正的 m.community.test 活动页领取皮肤。
 * 在仿冒网站输了密码：账号被异地登录，要先在真网站改密码才能领取，并失去两颗星。
 */
export const PHISH_LEVEL: ChapterLevel = {
  id: 'phish',
  clock: { start: 16 * 60, budget: 45, warnAt: [15, 8] },
  minPath: [
    { type: 'VISIT', domain: 'm.cornmunity.test' },
    { type: 'VIEW_CERT', domain: 'm.cornmunity.test' },
    { type: 'VISIT', domain: 'm.community.test' },
    { type: 'CLAIM' },
  ],
  bookmarks: ['m.community.test', 'event.test', 'gamewiki.test', 'weather.test'],
  seenOrder: [
    'visit.fake',
    'cert.m-cornmunity',
    'dns.home.m-cornmunity.a',
    'dns.home.m-community.a',
    'phish.entered',
    'claim.locked',
    'account.pw',
    'visit.m-community.ok',
  ],
  afterId: 'skin.ok',
  nextStep(ch) {
    const o = ch.observed;
    if (ch.phished && !ch.pwChanged) return 'step.phish.pw';
    if (o['visit.m-community.ok']) return 'step.phish.claim';
    if (o['visit.fake']) return 'step.phish.look';
    return 'step.phish.start';
  },
  notes(ch) {
    const n: string[] = [];
    const o = ch.observed;
    if (ch.phished) n.push('deb.phish.entered');
    else if (o['visit.fake']) n.push('deb.phish.resisted');
    else n.push('deb.phish.never');
    if (o['cert.m-cornmunity']) n.push('deb.phish.cert');
    if (o['dns.home.m-cornmunity.a']) n.push('deb.phish.ip');
    return n;
  },
  stars: (ch) => {
    const o = ch.observed;
    return {
      precise: !ch.phished,
      grounded: !ch.phished && (Boolean(o['cert.m-cornmunity'] || o['dns.home.m-cornmunity.a']) || !o['visit.fake']),
    };
  },
};
