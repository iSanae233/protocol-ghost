/**
 * 第七到第十天：家里最常见的几种“小毛病”。规则与前六天相同：任务真正完成即通关；原因在复盘揭晓；
 * 每天都有一个看起来能用的大范围做法，以及一个只改一处就能修好的真实原因。
 */
import type { ChapterLevel } from './types';

const ids = (o: Record<string, unknown>) => Object.keys(o);

/**
 * 第七天：百科又打不开了（hosts 文件）。
 * 故障：期末装的专注软件 FocusPumpkin 卸载后，hosts 里还留着把游戏网站指向 127.0.0.1 的几行。
 * 关键对照：nslookup 查到的地址是对的（它不读 hosts），ping 却去了 127.0.0.1；路由器记录里也没有这次访问。
 * 通关：百科正常打开。精准：只删专注软件留下的行，保留妈妈打印机那一行。
 */
export const HOSTS_LEVEL: ChapterLevel = {
  id: 'hosts',
  clock: { start: 13 * 60 + 30, budget: 45, warnAt: [15, 8] },
  minPath: [
    { type: 'VISIT', domain: 'gamewiki.test' },
    { type: 'QUERY', domain: 'gamewiki.test', server: 'home' },
    { type: 'PING', host: 'gamewiki.test' },
    { type: 'VIEW_HOSTS' },
    { type: 'HOSTS_REMOVE', host: 'gamewiki.test' },
    { type: 'VISIT', domain: 'gamewiki.test' },
  ],
  bookmarks: ['gamewiki.test', 'weather.test', 'campusnews.test', 'event.test'],
  seenOrder: [
    'visit.gamewiki.refused',
    'net.gamewiki.refused',
    'dns.home.gamewiki.a',
    'probe.gamewiki.refused',
    'ping.gamewiki.local',
    'hosts.view',
    'router.reboot',
    'dns.flush',
    'cache.clear',
    'hosts.wiped',
  ],
  afterId: 'visit.gamewiki.ok',
  nextStep(ch) {
    const o = ch.observed;
    if (!ch.hostsWiped && ch.hostsRemoved.includes('gamewiki.test')) return 'step.hosts.retry';
    if (ch.hostsWiped) return 'step.hosts.retry';
    if (!o['visit.gamewiki.refused']) return 'step.hosts.visit';
    if (!o['dns.home.gamewiki.a']) return 'step.hosts.dns';
    if (!o['ping.gamewiki.local'] && !o['probe.gamewiki.refused']) return 'step.hosts.where';
    if (!o['hosts.view']) return 'step.hosts.file';
    return 'step.hosts.fix';
  },
  notes(ch) {
    const n: string[] = [];
    const o = ch.observed;
    if (o['dns.home.gamewiki.a'] && (o['ping.gamewiki.local'] || o['probe.gamewiki.refused'])) n.push('deb.hosts.compare');
    if (ch.hostsWiped) n.push('deb.hosts.wiped');
    else if (ch.hostsRemoved.includes('printer.home')) n.push('deb.hosts.printer');
    else n.push('deb.hosts.kept');
    if (ch.exceptions.length > 0 || ch.safetyEver) n.push('deb.hosts.router');
    if (ch.reboots > 0) n.push('deb.reboot');
    if (ch.fixGrounded === false) n.push('deb.hosts.ungrounded');
    return n;
  },
  stars: (ch) => ({
    precise: !ch.hostsWiped && !ch.hostsRemoved.includes('printer.home') && !ch.safetyEver && ch.reboots === 0,
    grounded: ch.fixGrounded === true,
  }),
};

/**
 * 第八天：连上了，但不是自己家（开放 Wi-Fi 与登录页）。
 * 故障：夜里路由器自动更新、重启了一下，电脑趁机连上了以前存过的楼下咖啡馆开放网络。
 * 线索：所有网站都跳到咖啡馆登录页；ipconfig 的网关是 10.10.0.1；路由器后台 192.168.1.1 打不开；任务栏的 Wi-Fi 名字。
 * 通关：连回自家 GhostLink 后在语音房间开始团战。在咖啡馆登录页留手机号能看网页，但语音不通，并失去“精准”星。
 */
export const PORTAL_LEVEL: ChapterLevel = {
  id: 'portal',
  clock: { start: 10 * 60 + 30, budget: 45, warnAt: [15, 8] },
  minPath: [
    { type: 'VISIT', domain: 'voice.event.test' },
    { type: 'IPCONFIG' },
    { type: 'SET_BAND', band: '5' },
    { type: 'VISIT', domain: 'voice.event.test' },
    { type: 'START_MATCH' },
  ],
  bookmarks: ['voice.event.test', 'event.test', 'gamewiki.test', 'weather.test'],
  seenOrder: [
    'visit.voice-event.portal',
    'probe.voice-event.portal',
    'dns.cafe.timeout',
    'ipconfig.cafe',
    'ping.gw.unreach',
    'router.unreach',
    'portal.login',
    'visit.voice.udp',
    'voice.udp',
    'wifi.home',
    'ipconfig.home',
  ],
  afterId: 'match.ok',
  nextStep(ch) {
    const o = ch.observed;
    if (ch.onHome) return 'step.portal.retry';
    if (!ids(o).some((id) => id.endsWith('.portal') || id === 'visit.voice.udp')) return 'step.portal.visit';
    if (ch.portalLogin && !o['voice.udp']) return 'step.portal.try';
    if (!o['ipconfig.cafe'] && !o['router.unreach'] && !o['ping.gw.unreach']) return 'step.portal.where';
    return 'step.portal.fix';
  },
  notes(ch) {
    const n: string[] = [];
    const o = ch.observed;
    if (ch.portalLogin) n.push('deb.portal.login');
    else n.push('deb.portal.nologin');
    if (o['ipconfig.cafe']) n.push('deb.portal.ipconfig');
    if (o['router.unreach'] || o['ping.gw.unreach']) n.push('deb.portal.router');
    if (ch.netReset) n.push('deb.netreset');
    if (ch.fixGrounded === false) n.push('deb.portal.ungrounded');
    return n;
  },
  stars: (ch) => ({
    precise: !ch.portalLogin && !ch.netReset,
    grounded: ch.fixGrounded === true,
  }),
};

/**
 * 第九天：只有浏览器上不了网（残留的系统代理）。
 * 故障：网络课作业用的抓包工具 PumpkinSniffer 崩溃退出，系统代理还指着 127.0.0.1:8888。
 * 关键对照：命令提示符里 ping / nslookup / curl 都正常，群聊也正常；只有浏览器失败；路由器记录里没有浏览器的访问。
 * 通关：关掉系统代理后，在小林的视频下面点赞。“网络重置”也能修好，但要重新输入 Wi-Fi 密码，耽误时间，并失去“精准”星。
 */
export const PROXY_LEVEL: ChapterLevel = {
  id: 'proxy',
  clock: { start: 15 * 60, budget: 45, warnAt: [15, 8] },
  minPath: [
    { type: 'VISIT', domain: 'clips.test' },
    { type: 'PING', host: 'clips.test' },
    { type: 'VIEW_PROXY' },
    { type: 'SET_PROXY', on: false },
    { type: 'VISIT', domain: 'clips.test' },
    { type: 'CLAIM' },
  ],
  bookmarks: ['clips.test', 'gamewiki.test', 'weather.test', 'event.test'],
  seenOrder: [
    'visit.clips.proxy',
    'visit.gamewiki.proxy',
    'visit.weather.proxy',
    'net.clips.proxy',
    'ping.clips.ok',
    'dns.home.clips.a',
    'probe.clips.ok',
    'proxy.view',
    'router.reboot',
    'cache.clear',
    'net.reset',
    'proxy.off',
  ],
  afterId: 'like.ok',
  nextStep(ch) {
    const o = ch.observed;
    if (ch.proxyOff || ch.netReset) return 'step.proxy.retry';
    if (!o['visit.clips.proxy']) return 'step.proxy.visit';
    if (!ids(o).some((id) => /^(ping|dns\.home|probe)\.clips/.test(id))) return 'step.proxy.terminal';
    if (!o['proxy.view']) return 'step.proxy.settings';
    return 'step.proxy.fix';
  },
  notes(ch) {
    const n: string[] = [];
    const o = ch.observed;
    if (ids(o).some((id) => /^(ping|dns\.home|probe)\.clips/.test(id))) n.push('deb.proxy.compare');
    if (ch.netReset) n.push('deb.netreset');
    else n.push('deb.proxy.precise');
    if (ch.reboots > 0) n.push('deb.reboot');
    if (ch.fixGrounded === false) n.push('deb.proxy.ungrounded');
    return n;
  },
  stars: (ch) => ({
    precise: !ch.netReset && ch.reboots === 0 && !ch.safetyEver,
    grounded: ch.fixGrounded === true,
  }),
};

/**
 * 第十天：决赛卡成幻灯片（带宽被占满）。
 * 故障：管家小幽“贴心”地让客厅电视下载 80GB 的游戏更新，把家里的下行带宽占满了。
 * 关键对照：和第四天不同，ping 网关很快、不丢包；ping 外面的服务器也不丢包，只是延迟很高（排队）。
 * 通关：暂停电视的下载，或打开路由器的“游戏优先”，然后开始决赛。重启路由器没用（下载会自己继续）。
 */
export const BANDWIDTH_LEVEL: ChapterLevel = {
  id: 'bandwidth',
  clock: { start: 18 * 60 + 30, budget: 50, warnAt: [20, 10] },
  minPath: [
    { type: 'VISIT', domain: 'voice.event.test' },
    { type: 'START_MATCH' },
    { type: 'PING', host: 'voice.event.test' },
    { type: 'PING', host: 'gateway' },
    { type: 'VIEW_TRAFFIC' },
    { type: 'PAUSE_TV' },
    { type: 'VISIT', domain: 'voice.event.test' },
    { type: 'START_MATCH' },
  ],
  bookmarks: ['voice.event.test', 'event.test', 'gamewiki.test', 'weather.test'],
  seenOrder: [
    'visit.voice.lag',
    'voice.lag',
    'ping.voice-event.slow',
    'ping.gw.ok',
    'router.busy',
    'traffic.tv',
    'wifi.band5',
    'router.reboot',
    'tv.paused',
    'qos.on',
  ],
  afterId: 'match.ok',
  nextStep(ch) {
    const o = ch.observed;
    if (ch.tvPaused || ch.qosOn) return 'step.bw.retry';
    if (!o['visit.voice.lag']) return 'step.bw.visit';
    if (!o['voice.lag']) return 'step.bw.try';
    if (!ids(o).some((id) => id.startsWith('ping.'))) return 'step.bw.ping';
    if (!o['ping.gw.ok']) return 'step.bw.gateway';
    if (!o['traffic.tv'] && !o['router.busy']) return 'step.bw.router';
    return 'step.bw.fix';
  },
  notes(ch) {
    const n: string[] = [];
    const o = ch.observed;
    if (o['ping.gw.ok'] && o['ping.voice-event.slow']) n.push('deb.bw.compare');
    if (ch.tvPaused) n.push('deb.bw.paused');
    if (ch.qosOn) n.push('deb.bw.qos');
    if (o['wifi.band5']) n.push('deb.bw.band');
    if (ch.reboots > 0) n.push('deb.bw.reboot');
    if (ch.fixGrounded === false) n.push('deb.bw.ungrounded');
    return n;
  },
  stars: (ch) => ({
    precise: ch.reboots === 0 && !ch.safetyEver && !ch.netReset,
    grounded: ch.fixGrounded === true,
  }),
};
