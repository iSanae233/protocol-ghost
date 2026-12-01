export type ChapterId = 'dns' | 'tls' | 'combined' | 'wifi' | 'clock' | 'phish' | 'hosts' | 'portal' | 'proxy' | 'bandwidth';
export const CHAPTERS: ChapterId[] = ['dns', 'tls', 'combined', 'wifi', 'clock', 'phish', 'hosts', 'portal', 'proxy', 'bandwidth'];
export type Locale = 'zh' | 'en';
export type Scene = 'title' | 'door' | 'room' | 'desktop' | 'caught' | 'debrief' | 'ending';

export type ObsSource =
  | 'browser'
  | 'resolver'
  | 'filter-log'
  | 'policy-table'
  | 'retest'
  | 'probe'
  | 'devtools'
  | 'extension'
  | 'console'
  | 'settings'
  | 'router'
  | 'cert'
  | 'ping'
  | 'wifi'
  | 'system'
  | 'account'
  | 'hosts'
  | 'netcfg'
  | 'ipconfig'
  | 'traffic';

/** 模拟产生的可观察事实。文本通过文案键与参数渲染，引擎不含任何自然语言。 */
export interface Observation {
  id: string;
  chapter: ChapterId;
  source: ObsSource;
  textKey: string;
  params: Record<string, string>;
}

export interface Settings {
  locale: Locale;
  reducedMotion: boolean;
  sound: boolean;
  /** 轻松模式：家长不会提前到家，时间照常显示 */
  relaxed: boolean;
  /** 解锁全部天数（给只想看某一天的玩家与评委） */
  unlockAll: boolean;
}

export interface Notice {
  key: string;
  params?: Record<string, string>;
  tone: 'info' | 'warn';
  seq: number;
}

/** 活动页最近一次加载时的情况（第三章） */
export interface EventLoad {
  /** 这次加载是否先尝试了 QUIC */
  quic: boolean;
  /** join.js 是否加载成功 */
  script: boolean;
}

export interface ChapterState {
  /** cleared：任务目标已在游戏里真正完成，即通关 */
  status: 'locked' | 'investigating' | 'caught' | 'cleared';
  /** 已被模拟产生的 Observation */
  observed: Record<string, Observation>;
  /** 本章已用的游戏内分钟。由动作推进，不是实时计时 */
  now: number;
  hintLevel: number;
  /** 任务目标已实现（= 通关） */
  verified: boolean;
  lastVisit: { domain: string; ok: boolean } | null;
  /** 经过家庭路由器的查询，形如 "domain:block" */
  lookups: string[];
  /** 路由器放行名单 */
  exceptions: string[];
  /** 动手修之前，是否已经看到过“是谁拦的”；null 表示还没动手。只影响复盘反馈 */
  fixGrounded: boolean | null;
  /** 浏览器设置：是否启用 QUIC（HTTP/3） */
  quicEnabled: boolean;
  /** 浏览器扩展“幽灵护盾”的放行方式：none 未放行；script 只允许这个脚本；site 本网站暂停；all 暂停全部 */
  extMode: 'none' | 'script' | 'site' | 'all';
  /** 家庭安全套餐是否被整个关掉（第一章的“大范围修法”） */
  safetyOff: boolean;
  /** 本章是否曾经关过安全套餐（只用于评价，不因再打开而消失） */
  safetyEver: boolean;
  /** 本章重启路由器的次数 */
  reboots: number;
  eventLoad: EventLoad | null;
  loggedIn: boolean;
  /** 群聊里已选过的选项（按顺序）。只推进故事，不影响判定 */
  chat: string[];
  /** 连续多少个“耗时动作”没有让下一步建议发生变化：用来判断玩家是不是卡住了 */
  stuck: number;
  /** 第四天：电脑连的 Wi-Fi 频段 */
  band: '2.4' | '5';
  /** 第四天：是否让管家小幽关掉了厨房微波炉 */
  microwaveOff: boolean;
  /** 第五天：电脑时间是否已经同步 */
  clockFixed: boolean;
  /** 第五天：在证书警告上点了“继续前往（不安全）”的网站 */
  certBypass: string[];
  /** 第六天：是否在仿冒网站上输入了密码；是否已改密码 */
  phished: boolean;
  pwChanged: boolean;
  /** 第七天：从 hosts 文件里删掉的行（按主机名）；是否把整个文件清空了 */
  hostsRemoved: string[];
  hostsWiped: boolean;
  /** 第八天：是否已经连回自己家的 Wi-Fi；是否在楼下咖啡馆的登录页上用手机号登录了 */
  onHome: boolean;
  portalLogin: boolean;
  /** 第九天：是否关掉了残留的系统代理；是否用了“网络重置” */
  proxyOff: boolean;
  netReset: boolean;
  /** 第十天：是否暂停了客厅电视的下载；是否打开了路由器的“游戏优先” */
  tvPaused: boolean;
  qosOn: boolean;
}

/** 每天的三颗星：通关 / 精准修复 / 有依据 */
export interface Stars {
  precise: boolean;
  grounded: boolean;
}

export interface GameState {
  version: 1;
  scene: Scene;
  current: ChapterId;
  chapters: Record<ChapterId, ChapterState>;
  /** 已通关的章节（会存到本地，用于解锁） */
  cleared: ChapterId[];
  /** 每天的最好评价（存到本地） */
  best: Partial<Record<ChapterId, number>>;
  /** 已解锁的手册卡片（存到本地，跨天累积） */
  handbook: string[];
  settings: Settings;
  notice: Notice | null;
  noticeSeq: number;
}

export type Action =
  | { type: 'START' }
  | { type: 'SELECT_CHAPTER'; chapter: ChapterId }
  | { type: 'NEXT_CHAPTER' }
  | { type: 'FINISH_INTRO' }
  | { type: 'GOTO'; scene: Scene }
  | { type: 'VISIT'; domain: string }
  | { type: 'QUERY'; domain: string; server: 'home' | 'auth' }
  | { type: 'PROBE'; url: string }
  | { type: 'DEVTOOLS'; domain: string }
  | { type: 'VIEW_LOG' }
  | { type: 'VIEW_POLICY' }
  | { type: 'ADD_EXCEPTION'; domain: string }
  | { type: 'SET_QUIC'; enabled: boolean }
  | { type: 'EXT_VIEW' }
  | { type: 'EXT_SET'; mode: 'script' | 'site' | 'all' }
  | { type: 'SET_SAFETY'; on: boolean }
  | { type: 'REBOOT' }
  | { type: 'FLUSH_DNS' }
  | { type: 'CLEAR_CACHE' }
  | { type: 'VIEW_CERT'; domain: string }
  | { type: 'LOGIN' }
  | { type: 'JOIN' }
  | { type: 'CHAT'; option: string }
  | { type: 'PING'; host: string }
  | { type: 'SET_BAND'; band: '2.4' | '5' }
  | { type: 'MICROWAVE_OFF' }
  | { type: 'WIFI_SCAN' }
  | { type: 'START_MATCH' }
  | { type: 'SYNC_TIME' }
  | { type: 'CERT_BYPASS'; domain: string }
  | { type: 'CLAIM' }
  | { type: 'FAKE_LOGIN' }
  | { type: 'CHANGE_PASSWORD' }
  | { type: 'ROUTER_STATUS' }
  | { type: 'VIEW_HOSTS' }
  | { type: 'HOSTS_REMOVE'; host: string }
  | { type: 'HOSTS_WIPE' }
  | { type: 'IPCONFIG' }
  | { type: 'PORTAL_LOGIN' }
  | { type: 'VIEW_PROXY' }
  | { type: 'SET_PROXY'; on: boolean }
  | { type: 'NET_RESET' }
  | { type: 'VIEW_TRAFFIC' }
  | { type: 'PAUSE_TV' }
  | { type: 'SET_QOS'; on: boolean }
  | { type: 'HINT' }
  | { type: 'RESET_CHAPTER' }
  | { type: 'SET_SETTINGS'; settings: Partial<Settings> }
  | { type: 'DISMISS_NOTICE' };
