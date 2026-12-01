import type { ChapterState } from '../engine/types';

/**
 * 怪谈手册：玩家第一次遇到某个现象时自动解锁一张卡片。
 * 卡片只解释“这个现象是什么”，并写明它不能说明什么；不会提前告诉你这一关的原因。
 * 文案键：hb.<id>.title / hb.<id>.what / hb.<id>.seen / hb.<id>.careful
 */
export interface Card {
  id: string;
  /** 所属分组：dns / conn / browser / method */
  group: 'dns' | 'conn' | 'browser' | 'safety' | 'method';
  unlock(ch: ChapterState): boolean;
}

const has = (ch: ChapterState, ...prefixes: string[]) =>
  Object.keys(ch.observed).some((id) => prefixes.some((p) => id.startsWith(p)));

export const CARDS: Card[] = [
  { id: 'dns', group: 'dns', unlock: (ch) => Object.keys(ch.observed).length > 0 },
  { id: 'nxdomain', group: 'dns', unlock: (ch) => has(ch, 'visit.gamewiki.fail', 'dns.home.gamewiki.nx', 'probe.gamewiki.nx', 'net.gamewiki.nx') },
  { id: 'filter', group: 'dns', unlock: (ch) => has(ch, 'filter.block', 'filter.img', 'policy.map') },
  { id: 'authdns', group: 'dns', unlock: (ch) => has(ch, 'dns.auth.') },
  { id: 'subdomain', group: 'browser', unlock: (ch) => has(ch, 'visit.gamewiki.partial', 'net.gamewiki.img') },
  { id: 'handshake', group: 'conn', unlock: (ch) => has(ch, 'probe.') && !has(ch, 'probe.gamewiki.nx') },
  { id: 'reset', group: 'conn', unlock: (ch) => has(ch, 'visit.community.reset', 'probe.community.reset', 'net.community.reset') },
  { id: 'sni', group: 'conn', unlock: (ch) => has(ch, 'probe.community.reset', 'cert.') },
  { id: 'cert', group: 'conn', unlock: (ch) => has(ch, 'cert.') },
  { id: 'quic', group: 'conn', unlock: (ch) => has(ch, 'net.event.quic', 'quic.off') },
  { id: 'blocked', group: 'browser', unlock: (ch) => has(ch, 'net.event.blocked', 'ext.blocked') },
  { id: 'devtools', group: 'browser', unlock: (ch) => has(ch, 'net.') },
  { id: 'ping', group: 'conn', unlock: (ch) => has(ch, 'ping.') },
  { id: 'wifi', group: 'conn', unlock: (ch) => has(ch, 'wifi.interference', 'wifi.band5', 'home.microwave') },
  { id: 'certtime', group: 'browser', unlock: (ch) => Object.keys(ch.observed).some((id) => id.endsWith('.notyet')) },
  { id: 'warning', group: 'safety', unlock: (ch) => Object.keys(ch.observed).some((id) => id.endsWith('.certdate')) },
  { id: 'phish', group: 'safety', unlock: (ch) => has(ch, 'visit.fake') },
  { id: 'lock', group: 'safety', unlock: (ch) => has(ch, 'cert.m-cornmunity') },
  { id: 'autofill', group: 'safety', unlock: (ch) => has(ch, 'visit.fake') && !ch.phished },
  { id: 'hosts', group: 'dns', unlock: (ch) => has(ch, 'hosts.view') || Object.keys(ch.observed).some((id) => id.endsWith('.local')) },
  { id: 'refused', group: 'conn', unlock: (ch) => Object.keys(ch.observed).some((id) => id.endsWith('.refused')) },
  { id: 'ipaddr', group: 'conn', unlock: (ch) => has(ch, 'ipconfig.') },
  { id: 'portal', group: 'safety', unlock: (ch) => Object.keys(ch.observed).some((id) => id.endsWith('.portal')) },
  { id: 'openwifi', group: 'safety', unlock: (ch) => has(ch, 'ipconfig.cafe', 'portal.login', 'wifi.home') },
  { id: 'proxy', group: 'browser', unlock: (ch) => has(ch, 'proxy.view') || Object.keys(ch.observed).some((id) => id.endsWith('.proxy')) },
  { id: 'latency', group: 'conn', unlock: (ch) => has(ch, 'voice.lag') || Object.keys(ch.observed).some((id) => id.endsWith('.slow')) },
  { id: 'qos', group: 'method', unlock: (ch) => has(ch, 'traffic.tv', 'router.busy') },
  { id: 'cache', group: 'method', unlock: (ch) => has(ch, 'dns.flush', 'cache.clear') },
  { id: 'reboot', group: 'method', unlock: (ch) => ch.reboots > 0 },
  { id: 'least', group: 'method', unlock: (ch) => ch.exceptions.length > 0 || ch.safetyEver || ch.extMode !== 'none' },
  { id: 'compare', group: 'method', unlock: (ch) => has(ch, 'visit.weather.ok', 'visit.campusnews.ok', 'visit.recipes.ok', 'probe.m-community.ok') },
];

export const CARD_IDS = CARDS.map((c) => c.id);

export function unlockedCards(ch: ChapterState, prev: string[]): string[] {
  const add = CARDS.filter((c) => !prev.includes(c.id) && c.unlock(ch)).map((c) => c.id);
  return add.length ? [...prev, ...add] : prev;
}
