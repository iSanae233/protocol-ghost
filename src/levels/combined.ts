/**
 * 第三天：进不了房间（QUIC 恢复 + 客户端拦截，综合关）。
 * 两个现象同时存在：
 *  - QUIC（HTTP/3）握手失败，浏览器自动改用 TCP，页面正常加载 —— 无害，不需要修；
 *  - 管家小幽装的浏览器扩展“幽灵护盾”把 join.js 当成追踪脚本拦了 —— 这才让“加入房间”失效。
 * 通关：在扩展里放行（只允许这个脚本 / 本网站暂停 / 暂停全部），刷新页面，点击“加入房间”成功。
 * 只关掉 QUIC 不会让按钮恢复；“暂停全部”能用但失去“精准”星；把 QUIC 一直关着也算多改了。
 */
import type { ChapterLevel } from './types';

export const COMBINED_LEVEL: ChapterLevel = {
  id: 'combined',
  clock: { start: 14 * 60 + 20, budget: 40, warnAt: [15, 8] },
  minPath: [
    { type: 'VISIT', domain: 'event.test' },
    { type: 'DEVTOOLS', domain: 'event.test' },
    { type: 'EXT_VIEW' },
    { type: 'EXT_SET', mode: 'script' },
    { type: 'VISIT', domain: 'event.test' },
    { type: 'JOIN' },
  ],
  bookmarks: ['event.test', 'gamewiki.test', 'm.community.test', 'weather.test'],
  seenOrder: [
    'visit.event.partial',
    'console.join',
    'net.event.quic',
    'net.event.doc',
    'net.event.blocked',
    'ext.blocked',
    'probe.joinjs.ok',
    'quic.off',
    'cache.clear',
    'router.reboot',
    'visit.event.partial-noquic',
    'filter.event.allow',
  ],
  afterId: 'join.ok',
  nextStep(ch) {
    const o = ch.observed;
    if (ch.extMode !== 'none') return ch.eventLoad?.script ? 'step.c.join' : 'step.c.reload';
    if (!ch.lastVisit && !o['visit.event.partial'] && !o['visit.event.partial-noquic']) return 'step.c.visit';
    if (!o['console.join']) return 'step.c.tryJoin';
    if (!o['net.event.blocked']) return 'step.c.devtools';
    if (!o['ext.blocked']) return 'step.c.who';
    return 'step.c.allow';
  },
  notes(ch) {
    const n: string[] = [];
    if (!ch.quicEnabled) n.push('deb.c.quicOff');
    else if (ch.observed['net.event.quic']) n.push('deb.c.quicLeft');
    if (ch.extMode === 'all') n.push('deb.c.all');
    if (ch.extMode === 'site') n.push('deb.c.site');
    if (ch.extMode === 'script') n.push('deb.c.script');
    if (ch.observed['probe.joinjs.ok']) n.push('deb.c.curl');
    if (ch.observed['cache.clear']) n.push('deb.c.cache');
    if (ch.reboots > 0) n.push('deb.reboot');
    if (ch.fixGrounded === false) n.push('deb.c.ungrounded');
    return n;
  },
  stars: (ch) => ({
    precise: ch.extMode !== 'all' && ch.quicEnabled && ch.reboots === 0 && !ch.safetyEver,
    grounded: ch.fixGrounded === true,
  }),
};
