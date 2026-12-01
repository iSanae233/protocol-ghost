/**
 * 第二天：社区登不上（TLS 阶段异常）。
 * 故障（关卡预设）：家门外的网络路径上，有中间设备对 community.test 这个名字的 TLS 握手进行干扰。
 * 家里路由器放行，社区服务器正常。社区官方的移动版入口 m.community.test 与主站是同一台服务器、同一张证书。
 * 通关：通过官方移动版入口登录完成报名。游戏不提供任何规避外部干扰的工具。
 * 红鲱鱼：重启路由器、清 DNS 缓存、清浏览器缓存、关安全套餐、改放行名单——都没有用。
 */
import type { ChapterLevel } from './types';

export const TLS_LEVEL: ChapterLevel = {
  id: 'tls',
  clock: { start: 10 * 60 + 40, budget: 50, warnAt: [20, 10] },
  minPath: [
    { type: 'VISIT', domain: 'community.test' },
    { type: 'VISIT', domain: 'gamewiki.test' },
    { type: 'VISIT', domain: 'status.community.test' },
    { type: 'VISIT', domain: 'm.community.test' },
    { type: 'LOGIN' },
  ],
  bookmarks: ['community.test', 'gamewiki.test', 'status.community.test', 'weather.test'],
  seenOrder: [
    'visit.community.reset',
    'visit.gamewiki.ok',
    'dns.home.community.a',
    'dns.home.m-community.a',
    'filter.community.allow',
    'policy.community',
    'probe.community.reset',
    'cert.community.none',
    'router.reboot',
    'dns.flush',
    'cache.clear',
    'router.safetyOff',
    'visit.status-community.ok',
    'visit.m-community.ok',
    'probe.m-community.ok',
    'cert.m-community',
  ],
  afterId: 'login.ok',
  nextStep(ch) {
    const o = ch.observed;
    if (!o['visit.community.reset']) return 'step.tls.visit';
    if (!o['visit.m-community.ok']) {
      // 已经从状态页或小林那里听说了手机网页版：直接指过去
      if (o['visit.status-community.ok'] || ch.chat.includes('tls.which')) return 'step.tls.alt';
      if (!o['probe.community.reset'] && !ch.chat.includes('tls.reset')) return 'step.tls.where';
      return 'step.tls.status';
    }
    return 'step.tls.login';
  },
  notes(ch) {
    const n: string[] = [];
    const o = ch.observed;
    if (o['filter.community.allow'] || o['dns.home.community.a']) n.push('deb.tls.home');
    if (o['probe.community.reset'] && o['probe.m-community.ok']) n.push('deb.tls.compare');
    else if (!o['probe.community.reset']) n.push('deb.tls.noprobe');
    if (o['dns.home.community.a'] && o['dns.home.m-community.a']) n.push('deb.tls.sameip');
    if (o['cert.m-community']) n.push('deb.tls.cert');
    if (ch.reboots > 0) n.push('deb.reboot');
    if (o['dns.flush'] || o['cache.clear']) n.push('deb.tls.cache');
    if (ch.safetyEver) n.push('deb.tls.safety');
    return n;
  },
  stars(ch) {
    const o = ch.observed;
    return {
      // 没有去动家里本来就没问题的东西
      precise: ch.reboots === 0 && !ch.safetyEver,
      // 动手前确认过“断在哪”或“家里没拦”
      grounded: Boolean(o['probe.community.reset'] || o['net.community.reset'] || o['filter.community.allow'] || o['dns.home.community.a']),
    };
  },
};
