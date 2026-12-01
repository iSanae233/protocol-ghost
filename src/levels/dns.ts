/**
 * 第一天：百科打不开（家庭 DNS 过滤）。
 * 故障：路由器的家庭安全套餐把 gamewiki.test 整站（含图片域名 img.gamewiki.test）误判为“博彩”，
 *       回答改写成 NXDOMAIN。
 * 通关：百科完整打开（页面 + 图片与出装数据）。
 * 精准修法：只放行这两个域名（或 gamewiki.test + *.gamewiki.test）。
 * 大范围修法：整个关掉家庭安全套餐——也能打开，但妈妈的手机会收到通知打电话来问，并失去“精准”星。
 */
import type { ChapterLevel } from './types';

export const DNS_LEVEL: ChapterLevel = {
  id: 'dns',
  clock: { start: 11 * 60, budget: 60, warnAt: [20, 10] },
  minPath: [
    { type: 'VISIT', domain: 'gamewiki.test' },
    { type: 'VIEW_LOG' },
    { type: 'ADD_EXCEPTION', domain: 'gamewiki.test' },
    { type: 'VISIT', domain: 'gamewiki.test' },
    { type: 'VIEW_LOG' },
    { type: 'ADD_EXCEPTION', domain: 'img.gamewiki.test' },
    { type: 'VISIT', domain: 'gamewiki.test' },
  ],
  bookmarks: ['gamewiki.test', 'weather.test', 'campusnews.test', 'recipes.test'],
  seenOrder: [
    'visit.gamewiki.fail',
    'visit.weather.ok',
    'visit.campusnews.ok',
    'visit.recipes.ok',
    'dns.home.gamewiki.nxdomain',
    'dns.auth.gamewiki.a',
    'probe.gamewiki.nx',
    'filter.block',
    'filter.img.block',
    'policy.map',
    'router.reboot',
    'dns.flush',
    'visit.gamewiki.partial',
    'net.gamewiki.img',
    'router.safetyOff',
  ],
  afterId: 'visit.gamewiki.ok',
  nextStep(ch) {
    const o = ch.observed;
    if (o['visit.gamewiki.partial']) return 'step.dns.partial';
    if (ch.exceptions.length > 0 || ch.safetyOff) return 'step.dns.retest';
    if (!o['visit.gamewiki.fail']) return 'step.dns.visit';
    if (!['weather', 'campusnews', 'recipes'].some((s) => o[`visit.${s}.ok`])) return 'step.dns.compare';
    if (!o['filter.block']) return 'step.dns.router';
    return 'step.dns.fix';
  },
  notes(ch) {
    const n: string[] = [];
    if (ch.safetyEver) n.push('deb.dns.broad');
    if (ch.fixGrounded === false) n.push('deb.dns.ungrounded');
    if (ch.observed['visit.gamewiki.partial']) n.push('deb.dns.partial');
    if (ch.exceptions.some((e) => e.startsWith('*.'))) n.push('deb.dns.wildcard');
    if (ch.observed['dns.auth.gamewiki.a']) n.push('deb.dns.auth');
    if (ch.reboots > 0) n.push('deb.reboot');
    if (ch.observed['dns.flush']) n.push('deb.dns.flush');
    return n;
  },
  stars: (ch) => ({
    precise: !ch.safetyEver,
    grounded: ch.fixGrounded === true,
  }),
};
