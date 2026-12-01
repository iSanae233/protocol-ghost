import type { ChapterId, ChapterState } from '../engine/types';

/**
 * 受控模拟的“世界”：所有域名都是保留的 .test，所有 IP 来自文档保留段 203.0.113.0/24。
 * 三章共享同一个世界；每章只改变“哪里出了问题”。
 */
export const DOMAINS = [
  'gamewiki.test',
  'img.gamewiki.test',
  'weather.test',
  'campusnews.test',
  'recipes.test',
  'community.test',
  'm.community.test',
  'status.community.test',
  'event.test',
  'voice.event.test',
  // 第六天的仿冒网站：rn 冒充 m。用的是另一个文档保留 IP 段
  'm.cornmunity.test',
  // 第九天：小林的高光视频
  'clips.test',
] as const;

export const IPS: Record<string, string> = {
  'gamewiki.test': '203.0.113.10',
  'img.gamewiki.test': '203.0.113.11',
  'weather.test': '203.0.113.21',
  'campusnews.test': '203.0.113.22',
  'recipes.test': '203.0.113.23',
  // 主站与移动版是同一台服务器：第二章的对照实验依赖这一点
  'community.test': '203.0.113.30',
  'm.community.test': '203.0.113.30',
  'status.community.test': '203.0.113.31',
  'event.test': '203.0.113.40',
  'voice.event.test': '203.0.113.41',
  'm.cornmunity.test': '198.51.100.66',
  'clips.test': '203.0.113.50',
};

/** 路由器“家庭安全套餐”给网站的分类。gamewiki 整个站点被误判。 */
export const CATEGORY: Record<string, string> = {
  'gamewiki.test': 'gambling',
  'img.gamewiki.test': 'gambling',
  'weather.test': 'weather',
  'campusnews.test': 'news',
  'recipes.test': 'food',
  'community.test': 'forum',
  'm.community.test': 'forum',
  'status.community.test': 'forum',
  'event.test': 'games',
  'voice.event.test': 'games',
  'm.cornmunity.test': 'new',
  'clips.test': 'video',
};

/** 网页依赖的其他域名：打开页面时浏览器会一并请求 */
export const ASSETS: Record<string, string[]> = {
  'gamewiki.test': ['img.gamewiki.test'],
};

/** 证书上写着的名字（SAN）。第二章用它说明主站与移动版是同一台服务器。 */
export const CERT_NAMES: Record<string, string[]> = {
  'community.test': ['community.test', 'm.community.test'],
  'm.community.test': ['community.test', 'm.community.test'],
  'gamewiki.test': ['gamewiki.test', '*.gamewiki.test'],
  'img.gamewiki.test': ['gamewiki.test', '*.gamewiki.test'],
  // 仿冒网站也能申请到一张“有效”的证书：锁图标不等于可信
  'm.cornmunity.test': ['m.cornmunity.test'],
};

/** 证书签发者（模拟） */
export const CERT_ISSUER = (d: string) => (d === FAKE ? 'Free Pumpkin CA' : 'Pumpkin Trust CA');
/** 所有站点证书的有效期起点：第五天电脑时间被重置到 2009 年，证书就“尚未生效” */
export const CERT_FROM = '2026/01/01';

export const FAKE = 'm.cornmunity.test';
export const REAL_COMMUNITY = 'm.community.test';
/** 家里的网关（路由器）；第四天先 ping 它，判断丢包发生在家里还是外面 */
export const GATEWAY = '192.168.1.1';

/** 电脑的系统日期：第五天停电后被重置 */
export const CHAPTER_DATE: Record<ChapterId, string> = {
  dns: '2026/08/03',
  tls: '2026/08/04',
  combined: '2026/08/05',
  wifi: '2026/08/06',
  clock: '2026/08/07',
  phish: '2026/08/08',
  hosts: '2026/08/09',
  portal: '2026/08/10',
  proxy: '2026/08/11',
  bandwidth: '2026/08/12',
};
export const WRONG_DATE = '2009/01/01';

export const HOME_RESOLVER = '192.168.1.1';
export const ROUTER_HOST = '192.168.1.1';
export const authNs = (domain: string) => `ns1.${domain.split('.').slice(-2).join('.')}`;
export const AUTH_NS_IP = '203.0.113.53';
export const POLICY_ID = 'HOME-SAFE-01';
export const EXCEPTION_ID = 'EX-1';
export const EXT_NAME = 'GhostShield';
export const EXT_RULE = 'GS-TRACK-07';

/** 每章的任务目标网站 */
export const TARGET: Record<ChapterId, string> = {
  dns: 'gamewiki.test',
  tls: 'community.test',
  combined: 'event.test',
  wifi: 'voice.event.test',
  clock: 'event.test',
  phish: 'm.community.test',
  hosts: 'gamewiki.test',
  portal: 'voice.event.test',
  proxy: 'clips.test',
  bandwidth: 'voice.event.test',
};

export const slug = (d: string) => d.replace(/\.test$/, '').replace(/\./g, '-');
export const isKnownDomain = (d: string) => (DOMAINS as readonly string[]).includes(d);

/** 放行名单是否覆盖某个域名。"*.x" 只匹配子域名，不匹配 x 本身（和常见路由器一致）。 */
export function covers(list: string[], d: string): boolean {
  return list.some((e) => e === d || (e.startsWith('*.') && d.endsWith(e.slice(1))));
}

/** 放行名单条目是否格式合法（只接受本模拟里的域名或其通配写法） */
export function validEntry(e: string): boolean {
  if (isKnownDomain(e)) return true;
  if (!e.startsWith('*.')) return false;
  const base = e.slice(2);
  return DOMAINS.some((d) => d === base || d.endsWith('.' + base));
}

/* ---------- 三个故障来源，彼此独立 ---------- */

/** ① 家里路由器：第一章把 gamewiki 整站误判成“博彩”，回答改写成 NXDOMAIN */
export const dnsBlocked = (chapter: ChapterId, ch: ChapterState, d: string) =>
  chapter === 'dns' && !ch.safetyOff && CATEGORY[d] === 'gambling' && !covers(ch.exceptions, d);

/**
 * ② 家门外的网络路径：对 community.test 这个名字的 TLS 握手进行干扰（关卡预设）。
 * 同一台服务器的 m.community.test 不受影响。这是整个世界的事实，所有章节都一样。
 */
export const sniReset = (d: string) => d === 'community.test';

/** ③ 这台电脑的浏览器扩展：第三章“幽灵护盾”把 join.js 当成追踪脚本 */
export const extInstalled = (chapter: ChapterId) => chapter === 'combined';
export const scriptBlocked = (chapter: ChapterId, ch: ChapterState) => extInstalled(chapter) && ch.extMode === 'none';

/** event.test 宣告支持 HTTP/3；本模拟里 QUIC 总是握手失败，浏览器自动回退到 TCP（无害） */
export const advertisesQuic = (d: string) => d === 'event.test';

/**
 * ④ 家里的无线：第四天管家小幽一直开着厨房微波炉“给午饭保温”，干扰 2.4GHz Wi-Fi。
 * 换到 5GHz 或关掉微波炉都能解决。
 */
export const wifiLossy = (chapter: ChapterId, ch: ChapterState) =>
  chapter === 'wifi' && ch.band === '2.4' && !ch.microwaveOff;

/** ⑤ 这台电脑的时钟：第五天停电后被重置，所有 HTTPS 证书都显示“尚未生效” */
export const clockWrong = (chapter: ChapterId, ch: ChapterState) => chapter === 'clock' && !ch.clockFixed;
export const systemDate = (chapter: ChapterId, ch: ChapterState) => (clockWrong(chapter, ch) ? WRONG_DATE : CHAPTER_DATE[chapter]);

/* ---------- 第七到第十天：家里最常见的几种“小毛病” ---------- */

/**
 * ⑥ 这台电脑的 hosts 文件：期末时装的专注软件 FocusPumpkin 卸载后，留下了几行把游戏网站指向 127.0.0.1 的记录。
 * hosts 优先于 DNS；nslookup 直接问 DNS 服务器、不读 hosts，所以它查到的地址是对的。
 */
export const FOCUS_APP = 'FocusPumpkin';
export const LOOPBACK = '127.0.0.1';
export interface HostsLine {
  host: string;
  ip: string;
  by: 'focus' | 'mom';
}
export const HOSTS_FILE: HostsLine[] = [
  { host: 'gamewiki.test', ip: LOOPBACK, by: 'focus' },
  { host: 'event.test', ip: LOOPBACK, by: 'focus' },
  { host: 'voice.event.test', ip: LOOPBACK, by: 'focus' },
  // 妈妈的打印机：这一行是有用的
  { host: 'printer.home', ip: '192.168.1.20', by: 'mom' },
];
export const hostsLines = (chapter: ChapterId, ch: ChapterState): HostsLine[] =>
  ch.hostsWiped ? [] : HOSTS_FILE.filter((l) => (chapter === 'hosts' || l.by === 'mom') && !ch.hostsRemoved.includes(l.host));
export const hostsOverride = (chapter: ChapterId, ch: ChapterState, d: string): string | null =>
  hostsLines(chapter, ch).find((l) => l.host === d)?.ip ?? null;
const loopbacked = (chapter: ChapterId, ch: ChapterState, d: string) => hostsOverride(chapter, ch, d) === LOOPBACK;

/**
 * ⑦ 连错了 Wi-Fi：夜里路由器自动更新固件、重启了一下，电脑趁机连上了以前存过的楼下咖啡馆开放网络。
 * 没登录前，所有网站都被引到咖啡馆的登录页；登录后能看网页，但咖啡馆网络不放行语音（UDP）。
 */
export const CAFE_SSID = 'PumpkinCafe_Free';
export const CAFE_GW = '10.10.0.1';
export const CAFE_PC_IP = '10.10.0.57';
export const HOME_PC_IP = '192.168.1.23';
export const onCafe = (chapter: ChapterId, ch: ChapterState) => chapter === 'portal' && !ch.onHome;
const captive = (chapter: ChapterId, ch: ChapterState) => onCafe(chapter, ch) && !ch.portalLogin;

/** ⑧ 残留的系统代理：网络课作业用的抓包工具 PumpkinSniffer 崩溃退出，没把系统代理改回来 */
export const SNIFFER = 'PumpkinSniffer';
export const PROXY_ADDR = '127.0.0.1:8888';
export const proxyBroken = (chapter: ChapterId, ch: ChapterState) => chapter === 'proxy' && !ch.proxyOff && !ch.netReset;

/** ⑨ 带宽被占满：管家小幽让客厅电视下载 80GB 的游戏更新。不丢包，只是排队，延迟很高 */
export const TV_UPDATE_GB = 80;
export const bwSaturated = (chapter: ChapterId, ch: ChapterState) => chapter === 'bandwidth' && !ch.tvPaused && !ch.qosOn;

/** 浏览器的请求会不会经过家里的路由器（决定路由器记录里有没有它） */
export const viaRouter = (chapter: ChapterId, ch: ChapterState, d: string) =>
  !hostsOverride(chapter, ch, d) && !proxyBroken(chapter, ch) && !onCafe(chapter, ch);

export type PageKind = 'nxdomain' | 'reset' | 'certdate' | 'refused' | 'proxy' | 'portal' | 'ok';

export function pageKind(chapter: ChapterId, ch: ChapterState, d: string): PageKind {
  if (proxyBroken(chapter, ch)) return 'proxy';
  if (loopbacked(chapter, ch, d)) return 'refused';
  if (captive(chapter, ch)) return 'portal';
  if (dnsBlocked(chapter, ch, d)) return 'nxdomain';
  if (clockWrong(chapter, ch) && !ch.certBypass.includes(d)) return 'certdate';
  if (sniReset(d)) return 'reset';
  return 'ok';
}

/** 在证书警告上强行继续的页面：能看到，但页面里的请求依旧会失败 */
export const insecure = (chapter: ChapterId, ch: ChapterState, d: string) => clockWrong(chapter, ch) && ch.certBypass.includes(d);

/** 页面依赖的子资源里，有哪些加载失败 */
export const brokenAssets = (chapter: ChapterId, ch: ChapterState, d: string) =>
  (ASSETS[d] ?? []).filter((a) => pageKind(chapter, ch, a) !== 'ok');

/* ---------- 命令行工具看到的结果（引擎与终端界面共用） ---------- */

export type PingMode = 'nx' | 'local' | 'unreach' | 'timeout' | 'slow' | 'loss' | 'ok';
/** ping 读 hosts、走 Wi-Fi，但不用系统代理 */
export function pingMode(chapter: ChapterId, ch: ChapterState, h: string): PingMode {
  if (h !== GATEWAY && hostsOverride(chapter, ch, h)) return 'local';
  if (onCafe(chapter, ch)) return h === GATEWAY ? 'unreach' : 'timeout';
  if (dnsBlocked(chapter, ch, h)) return 'nx';
  if (wifiLossy(chapter, ch)) return 'loss';
  if (h !== GATEWAY && bwSaturated(chapter, ch)) return 'slow';
  return 'ok';
}

export type ProbeMode = 'nx' | 'refused' | 'portal' | 'reset' | 'notyet' | 'ok';
/** curl 读 hosts，不用系统代理 */
export function probeMode(chapter: ChapterId, ch: ChapterState, host: string): ProbeMode {
  if (hostsOverride(chapter, ch, host)) return 'refused';
  if (captive(chapter, ch)) return 'portal';
  if (dnsBlocked(chapter, ch, host)) return 'nx';
  if (clockWrong(chapter, ch)) return 'notyet';
  if (sniReset(host)) return 'reset';
  return 'ok';
}
