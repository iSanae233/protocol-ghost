import type { ChapterId, ChapterState } from '../engine/types';

/**
 * 南瓜开黑队：类似 Galgame 的分支对话。
 * - 玩家通过选项回复；选项只推进故事、提供线索，不决定通关，也不消耗游戏时间。
 * - 每个选项只能选一次；回到 hub 时已选过的选项会消失。
 * - 通关（verified）后出现“汇报”选项。
 * 文案键：chat.<章>.<…>
 */
export type Who = 'ajie' | 'lin' | 'me' | 'fuli';

export interface ChatLine {
  who: Who;
  key: string;
  time?: string;
  link?: string;
}

export interface ChatOption {
  id: string;
  key: string;
  reply: ChatLine[];
  /** 选完之后去哪个节点；省略表示回到 hub */
  next?: string;
  /** 只有满足条件时才出现（比如：已经看到某个现象） */
  when?: (ch: ChapterState) => boolean;
}

export interface ChatScript {
  start: ChatLine[];
  hub: string;
  nodes: Record<string, ChatOption[]>;
  /** 通关后可以发的汇报 */
  done: ChatOption[];
}

const seen = (id: string) => (ch: ChapterState) => Boolean(ch.observed[id]);

export const CHAT_SCRIPTS: Record<ChapterId, ChatScript> = {
  dns: {
    start: [
      { who: 'ajie', key: 'chat.dns.1', time: '10:52' },
      { who: 'lin', key: 'chat.dns.2', time: '10:53', link: 'gamewiki.test' },
      { who: 'ajie', key: 'chat.dns.3', time: '10:58' },
    ],
    hub: 'hub',
    nodes: {
      hub: [
        { id: 'dns.safe', key: 'chat.dns.o.safe', reply: [{ who: 'ajie', key: 'chat.dns.r.safe' }] },
        { id: 'dns.study', key: 'chat.dns.o.study', reply: [{ who: 'lin', key: 'chat.dns.r.study' }] },
        {
          id: 'dns.broken',
          key: 'chat.dns.o.broken',
          when: seen('visit.gamewiki.fail'),
          reply: [{ who: 'lin', key: 'chat.dns.r.broken' }],
          next: 'broken',
        },
        {
          id: 'dns.half',
          key: 'chat.dns.o.half',
          when: seen('visit.gamewiki.partial'),
          reply: [{ who: 'lin', key: 'chat.dns.r.half' }],
        },
      ],
      broken: [
        {
          id: 'dns.othersOk',
          key: 'chat.dns.o.othersOk',
          reply: [{ who: 'ajie', key: 'chat.dns.r.othersOk' }],
        },
        { id: 'dns.dunno', key: 'chat.dns.o.dunno', reply: [{ who: 'lin', key: 'chat.dns.r.dunno' }] },
      ],
    },
    done: [
      { id: 'dns.d1', key: 'chat.dns.o.done1', reply: [{ who: 'lin', key: 'chat.dns.r.done1' }] },
      { id: 'dns.d2', key: 'chat.dns.o.done2', reply: [{ who: 'ajie', key: 'chat.dns.r.done2' }] },
    ],
  },

  tls: {
    start: [
      { who: 'ajie', key: 'chat.tls.1', time: '10:21' },
      { who: 'ajie', key: 'chat.tls.2', time: '10:21', link: 'community.test' },
      { who: 'lin', key: 'chat.tls.3', time: '10:35' },
    ],
    hub: 'hub',
    nodes: {
      hub: [
        { id: 'tls.how', key: 'chat.tls.o.how', reply: [{ who: 'ajie', key: 'chat.tls.r.how' }] },
        { id: 'tls.mom', key: 'chat.tls.o.mom', reply: [{ who: 'ajie', key: 'chat.tls.r.mom' }] },
        {
          id: 'tls.reset',
          key: 'chat.tls.o.reset',
          when: seen('visit.community.reset'),
          reply: [{ who: 'lin', key: 'chat.tls.r.reset' }],
          next: 'reset',
        },
      ],
      reset: [
        {
          id: 'tls.which',
          key: 'chat.tls.o.which',
          reply: [
            { who: 'lin', key: 'chat.tls.r.which' },
            { who: 'lin', key: 'chat.tls.r.which2', link: 'm.community.test' },
          ],
        },
        {
          id: 'tls.router',
          key: 'chat.tls.o.router',
          reply: [{ who: 'ajie', key: 'chat.tls.r.router' }],
          next: 'reset',
        },
        { id: 'tls.later', key: 'chat.tls.o.later', reply: [{ who: 'ajie', key: 'chat.tls.r.later' }] },
      ],
    },
    done: [
      { id: 'tls.d1', key: 'chat.tls.o.done1', reply: [{ who: 'ajie', key: 'chat.tls.r.done1' }] },
      { id: 'tls.d2', key: 'chat.tls.o.done2', reply: [{ who: 'lin', key: 'chat.tls.r.done2' }] },
    ],
  },

  combined: {
    start: [
      { who: 'ajie', key: 'chat.c.1', time: '14:02', link: 'event.test' },
      { who: 'lin', key: 'chat.c.2', time: '14:05' },
      { who: 'ajie', key: 'chat.c.3', time: '14:15' },
    ],
    hub: 'hub',
    nodes: {
      hub: [
        { id: 'c.soon', key: 'chat.c.o.soon', reply: [{ who: 'lin', key: 'chat.c.r.soon' }] },
        {
          id: 'c.nothing',
          key: 'chat.c.o.nothing',
          when: seen('console.join'),
          reply: [{ who: 'lin', key: 'chat.c.r.nothing' }],
          next: 'nothing',
        },
        {
          id: 'c.quic',
          key: 'chat.c.o.quic',
          when: seen('net.event.quic'),
          reply: [{ who: 'ajie', key: 'chat.c.r.quic' }],
        },
      ],
      nothing: [
        { id: 'c.boo', key: 'chat.c.o.boo', reply: [{ who: 'ajie', key: 'chat.c.r.boo' }] },
        { id: 'c.nope', key: 'chat.c.o.nope', reply: [{ who: 'lin', key: 'chat.c.r.nope' }] },
      ],
    },
    done: [
      {
        id: 'c.d1',
        key: 'chat.c.o.done1',
        reply: [
          { who: 'lin', key: 'chat.c.r.done1' },
          { who: 'ajie', key: 'chat.c.r.done1b' },
        ],
      },
      { id: 'c.d2', key: 'chat.c.o.done2', reply: [{ who: 'ajie', key: 'chat.c.r.done2' }] },
    ],
  },

  wifi: {
    start: [
      { who: 'ajie', key: 'chat.wifi.1', time: '11:10', link: 'voice.event.test' },
      { who: 'lin', key: 'chat.wifi.2', time: '11:12' },
    ],
    hub: 'hub',
    nodes: {
      hub: [
        { id: 'wifi.ok', key: 'chat.wifi.o.ok', reply: [{ who: 'ajie', key: 'chat.wifi.r.ok' }] },
        {
          id: 'wifi.choppy',
          key: 'chat.wifi.o.choppy',
          when: seen('voice.bad'),
          reply: [{ who: 'lin', key: 'chat.wifi.r.choppy' }],
          next: 'choppy',
        },
      ],
      choppy: [
        { id: 'wifi.server', key: 'chat.wifi.o.server', reply: [{ who: 'ajie', key: 'chat.wifi.r.server' }] },
        { id: 'wifi.kitchen', key: 'chat.wifi.o.kitchen', reply: [{ who: 'lin', key: 'chat.wifi.r.kitchen' }] },
      ],
    },
    done: [
      { id: 'wifi.d1', key: 'chat.wifi.o.done1', reply: [{ who: 'lin', key: 'chat.wifi.r.done1' }] },
      { id: 'wifi.d2', key: 'chat.wifi.o.done2', reply: [{ who: 'ajie', key: 'chat.wifi.r.done2' }] },
    ],
  },

  clock: {
    start: [
      { who: 'lin', key: 'chat.clock.1', time: '09:41', link: 'event.test' },
      { who: 'ajie', key: 'chat.clock.2', time: '09:50' },
    ],
    hub: 'hub',
    nodes: {
      hub: [
        { id: 'clock.storm', key: 'chat.clock.o.storm', reply: [{ who: 'ajie', key: 'chat.clock.r.storm' }] },
        {
          id: 'clock.unsafe',
          key: 'chat.clock.o.unsafe',
          when: seen('visit.event.certdate'),
          reply: [{ who: 'lin', key: 'chat.clock.r.unsafe' }],
          next: 'unsafe',
        },
      ],
      unsafe: [
        { id: 'clock.proceed', key: 'chat.clock.o.proceed', reply: [{ who: 'lin', key: 'chat.clock.r.proceed' }] },
        { id: 'clock.all', key: 'chat.clock.o.all', reply: [{ who: 'ajie', key: 'chat.clock.r.all' }] },
      ],
    },
    done: [
      { id: 'clock.d1', key: 'chat.clock.o.done1', reply: [{ who: 'lin', key: 'chat.clock.r.done1' }] },
      { id: 'clock.d2', key: 'chat.clock.o.done2', reply: [{ who: 'ajie', key: 'chat.clock.r.done2' }] },
    ],
  },

  phish: {
    start: [
      { who: 'ajie', key: 'chat.phish.1', time: '15:40' },
      { who: 'fuli', key: 'chat.phish.2', time: '15:52', link: 'm.cornmunity.test' },
      { who: 'ajie', key: 'chat.phish.3', time: '15:53' },
    ],
    hub: 'hub',
    nodes: {
      hub: [
        { id: 'phish.real', key: 'chat.phish.o.real', reply: [{ who: 'lin', key: 'chat.phish.r.real' }] },
        { id: 'phish.who', key: 'chat.phish.o.who', reply: [{ who: 'ajie', key: 'chat.phish.r.who' }] },
        {
          id: 'phish.nofill',
          key: 'chat.phish.o.nofill',
          when: seen('visit.fake'),
          reply: [{ who: 'lin', key: 'chat.phish.r.nofill' }],
        },
        {
          id: 'phish.oops',
          key: 'chat.phish.o.oops',
          when: (ch) => ch.phished,
          reply: [{ who: 'lin', key: 'chat.phish.r.oops' }],
        },
      ],
    },
    done: [
      { id: 'phish.d1', key: 'chat.phish.o.done1', reply: [{ who: 'lin', key: 'chat.phish.r.done1' }, { who: 'ajie', key: 'chat.phish.r.done1b' }] },
      { id: 'phish.d2', key: 'chat.phish.o.done2', reply: [{ who: 'ajie', key: 'chat.phish.r.done2' }] },
    ],
  },
  hosts: {
    start: [
      { who: 'ajie', key: 'chat.hosts.1', time: '13:20', link: 'gamewiki.test' },
      { who: 'lin', key: 'chat.hosts.2', time: '13:22' },
    ],
    hub: 'hub',
    nodes: {
      hub: [
        { id: 'hosts.again', key: 'chat.hosts.o.again', reply: [{ who: 'lin', key: 'chat.hosts.r.again' }] },
        {
          id: 'hosts.refused',
          key: 'chat.hosts.o.refused',
          when: seen('visit.gamewiki.refused'),
          reply: [{ who: 'ajie', key: 'chat.hosts.r.refused' }],
          next: 'refused',
        },
      ],
      refused: [
        { id: 'hosts.focus', key: 'chat.hosts.o.focus', reply: [{ who: 'lin', key: 'chat.hosts.r.focus' }] },
        { id: 'hosts.ns', key: 'chat.hosts.o.ns', reply: [{ who: 'ajie', key: 'chat.hosts.r.ns' }] },
      ],
    },
    done: [
      { id: 'hosts.d1', key: 'chat.hosts.o.done1', reply: [{ who: 'lin', key: 'chat.hosts.r.done1' }] },
      { id: 'hosts.d2', key: 'chat.hosts.o.done2', reply: [{ who: 'ajie', key: 'chat.hosts.r.done2' }] },
    ],
  },
  portal: {
    start: [
      { who: 'ajie', key: 'chat.portal.1', time: '10:20', link: 'voice.event.test' },
      { who: 'lin', key: 'chat.portal.2', time: '10:22' },
    ],
    hub: 'hub',
    nodes: {
      hub: [
        { id: 'portal.night', key: 'chat.portal.o.night', reply: [{ who: 'ajie', key: 'chat.portal.r.night' }] },
        {
          id: 'portal.weird',
          key: 'chat.portal.o.weird',
          when: (ch) => Object.keys(ch.observed).some((id) => id.endsWith('.portal')),
          reply: [{ who: 'lin', key: 'chat.portal.r.weird' }],
          next: 'weird',
        },
      ],
      weird: [
        { id: 'portal.phone', key: 'chat.portal.o.phone', reply: [{ who: 'lin', key: 'chat.portal.r.phone' }] },
        { id: 'portal.bars', key: 'chat.portal.o.bars', reply: [{ who: 'ajie', key: 'chat.portal.r.bars' }] },
      ],
    },
    done: [
      { id: 'portal.d1', key: 'chat.portal.o.done1', reply: [{ who: 'lin', key: 'chat.portal.r.done1' }] },
      { id: 'portal.d2', key: 'chat.portal.o.done2', reply: [{ who: 'ajie', key: 'chat.portal.r.done2' }] },
    ],
  },
  proxy: {
    start: [
      { who: 'lin', key: 'chat.proxy.1', time: '14:50', link: 'clips.test' },
      { who: 'ajie', key: 'chat.proxy.2', time: '14:52' },
    ],
    hub: 'hub',
    nodes: {
      hub: [
        { id: 'proxy.hw', key: 'chat.proxy.o.hw', reply: [{ who: 'ajie', key: 'chat.proxy.r.hw' }] },
        {
          id: 'proxy.err',
          key: 'chat.proxy.o.err',
          when: seen('visit.clips.proxy'),
          reply: [{ who: 'lin', key: 'chat.proxy.r.err' }],
          next: 'err',
        },
      ],
      err: [
        { id: 'proxy.but', key: 'chat.proxy.o.but', reply: [{ who: 'ajie', key: 'chat.proxy.r.but' }] },
        { id: 'proxy.reset', key: 'chat.proxy.o.reset', reply: [{ who: 'lin', key: 'chat.proxy.r.reset' }] },
      ],
    },
    done: [
      { id: 'proxy.d1', key: 'chat.proxy.o.done1', reply: [{ who: 'ajie', key: 'chat.proxy.r.done1' }] },
      { id: 'proxy.d2', key: 'chat.proxy.o.done2', reply: [{ who: 'lin', key: 'chat.proxy.r.done2' }] },
    ],
  },
  bandwidth: {
    start: [
      { who: 'ajie', key: 'chat.bw.1', time: '18:20', link: 'voice.event.test' },
      { who: 'lin', key: 'chat.bw.2', time: '18:21' },
    ],
    hub: 'hub',
    nodes: {
      hub: [
        { id: 'bw.ok', key: 'chat.bw.o.ok', reply: [{ who: 'ajie', key: 'chat.bw.r.ok' }] },
        {
          id: 'bw.lag',
          key: 'chat.bw.o.lag',
          when: seen('voice.lag'),
          reply: [{ who: 'lin', key: 'chat.bw.r.lag' }],
          next: 'lag',
        },
      ],
      lag: [
        { id: 'bw.mw', key: 'chat.bw.o.mw', reply: [{ who: 'ajie', key: 'chat.bw.r.mw' }] },
        { id: 'bw.reboot', key: 'chat.bw.o.reboot', reply: [{ who: 'lin', key: 'chat.bw.r.reboot' }] },
      ],
    },
    done: [
      { id: 'bw.d1', key: 'chat.bw.o.done1', reply: [{ who: 'lin', key: 'chat.bw.r.done1' }] },
      { id: 'bw.d2', key: 'chat.bw.o.done2', reply: [{ who: 'ajie', key: 'chat.bw.r.done2' }] },
    ],
  },
};

/** 按玩家已选的选项，算出聊天记录与当前可选的选项。引擎与界面共用这一份逻辑。 */
export function walkChat(chapter: ChapterId, ch: ChapterState): { lines: ChatLine[]; options: ChatOption[] } {
  const sc = CHAT_SCRIPTS[chapter];
  const lines: ChatLine[] = [...sc.start];
  let node = sc.hub;
  let done = false;
  for (const id of ch.chat) {
    const d = sc.done.find((o) => o.id === id);
    if (d) {
      lines.push({ who: 'me', key: d.key }, ...d.reply);
      done = true;
      continue;
    }
    const all = Object.values(sc.nodes).flat();
    const o = all.find((x) => x.id === id);
    if (!o) continue;
    lines.push({ who: 'me', key: o.key }, ...o.reply);
    node = o.next ?? sc.hub;
  }
  let options: ChatOption[] = [];
  if (ch.verified) options = done ? [] : sc.done;
  else {
    options = (sc.nodes[node] ?? []).filter((o) => !ch.chat.includes(o.id) && (!o.when || o.when(ch)));
    // 子节点的选项都用完了，就回到 hub
    if (options.length === 0 && node !== sc.hub)
      options = sc.nodes[sc.hub].filter((o) => !ch.chat.includes(o.id) && (!o.when || o.when(ch)));
  }
  return { lines, options };
}
