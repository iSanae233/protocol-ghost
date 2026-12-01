import type { Action, ChapterId, ChapterState, Stars } from '../engine/types';

/** 动作的游戏内分钟成本。只有产生新信息或改变设置的动作才真正扣时间。 */
export const COST: Partial<Record<Action['type'], number>> = {
  VISIT: 5,
  QUERY: 3,
  PROBE: 4,
  VIEW_LOG: 2,
  VIEW_POLICY: 2,
  ADD_EXCEPTION: 5,
  DEVTOOLS: 2,
  EXT_VIEW: 1,
  EXT_SET: 3,
  SET_QUIC: 2,
  LOGIN: 2,
  JOIN: 1,
  SET_SAFETY: 3,
  REBOOT: 8,
  FLUSH_DNS: 1,
  CLEAR_CACHE: 2,
  VIEW_CERT: 1,
  PING: 3,
  WIFI_SCAN: 2,
  SET_BAND: 2,
  MICROWAVE_OFF: 1,
  START_MATCH: 1,
  SYNC_TIME: 2,
  CERT_BYPASS: 1,
  CLAIM: 1,
  FAKE_LOGIN: 2,
  CHANGE_PASSWORD: 5,
  ROUTER_STATUS: 1,
  VIEW_HOSTS: 1,
  HOSTS_REMOVE: 2,
  HOSTS_WIPE: 2,
  IPCONFIG: 1,
  PORTAL_LOGIN: 3,
  VIEW_PROXY: 1,
  SET_PROXY: 2,
  // 网络重置会忘掉 Wi-Fi 密码，要去路由器背面抄一遍、重新连上
  NET_RESET: 15,
  VIEW_TRAFFIC: 1,
  PAUSE_TV: 1,
  SET_QOS: 2,
};

/** 关掉整个家庭安全套餐时，妈妈的手机会收到通知并打电话来问：额外耽误的分钟 */
export const MOM_CALL_MINUTES = 10;

export interface ChapterLevel {
  id: ChapterId;
  /** 时间都是“一天中的分钟”；budget 是到家前可用的分钟数 */
  clock: { start: number; budget: number; warnAt: [number, number] };
  /** 预期的最短正确路径（用于检查预算至少是它的两倍） */
  minPath: Action[];
  bookmarks: string[];
  /** 复盘“你这一路看到的”的排列顺序；只列玩家真的触发过的 */
  seenOrder: string[];
  /** 证明目标已恢复的那条观察 */
  afterId: string;
  /** 下一步建议的文案键：只说去哪看，不说原因 */
  nextStep(ch: ChapterState): string;
  /** 复盘里针对玩家这一局做法的补充说明（文案键） */
  notes(ch: ChapterState): string[];
  /** 三颗星里后两颗：精准修复 / 有依据 */
  stars(ch: ChapterState): Stars;
}

export const pathCost = (actions: Action[]) => actions.reduce((n, a) => n + (COST[a.type] ?? 0), 0);
