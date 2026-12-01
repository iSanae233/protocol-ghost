/**
 * 各章的模拟真值与复盘讲解（文案键）。只有复盘选择器导入本文件；
 * 它不会进入 GameState、界面可见文本或任何导出状态。
 * 注意：前端代码可被检查，这里不承诺防作弊保密。
 * （文件名沿用第一章时期的 dns.ts，内容已覆盖全部十天。）
 */
import type { ChapterId } from '../engine/types';

export interface TruthSheet {
  /** “到底是怎么回事”的流程，每步一个文案键；tone 用于画出断点与恢复点 */
  flow: { key: string; tone?: 'bad' | 'good' | 'detour' }[];
  truth: string[];
  lessons: string[];
}

export const TRUTH: Record<ChapterId, TruthSheet> = {
  dns: {
    flow: [
      { key: 'flow.dns.1' },
      { key: 'flow.dns.2' },
      { key: 'flow.dns.3', tone: 'bad' },
      { key: 'flow.dns.4', tone: 'good' },
    ],
    truth: ['truth.dns.1', 'truth.dns.2', 'truth.dns.3'],
    lessons: ['lesson.dns.1', 'lesson.dns.2', 'lesson.dns.3'],
  },
  tls: {
    flow: [
      { key: 'flow.tls.1' },
      { key: 'flow.tls.2' },
      { key: 'flow.tls.3', tone: 'bad' },
      { key: 'flow.tls.4', tone: 'good' },
    ],
    truth: ['truth.tls.1', 'truth.tls.2', 'truth.tls.3'],
    lessons: ['lesson.tls.1', 'lesson.tls.2', 'lesson.tls.3'],
  },
  combined: {
    flow: [
      { key: 'flow.c.1', tone: 'detour' },
      { key: 'flow.c.2', tone: 'good' },
      { key: 'flow.c.3', tone: 'bad' },
      { key: 'flow.c.4', tone: 'bad' },
      { key: 'flow.c.5', tone: 'good' },
    ],
    truth: ['truth.c.1', 'truth.c.2', 'truth.c.3'],
    lessons: ['lesson.c.1', 'lesson.c.2', 'lesson.c.3'],
  },
  wifi: {
    flow: [
      { key: 'flow.wifi.1' },
      { key: 'flow.wifi.2', tone: 'bad' },
      { key: 'flow.wifi.3', tone: 'detour' },
      { key: 'flow.wifi.4', tone: 'good' },
    ],
    truth: ['truth.wifi.1', 'truth.wifi.2', 'truth.wifi.3'],
    lessons: ['lesson.wifi.1', 'lesson.wifi.2', 'lesson.wifi.3'],
  },
  clock: {
    flow: [
      { key: 'flow.clock.1' },
      { key: 'flow.clock.2', tone: 'bad' },
      { key: 'flow.clock.3', tone: 'detour' },
      { key: 'flow.clock.4', tone: 'good' },
    ],
    truth: ['truth.clock.1', 'truth.clock.2', 'truth.clock.3'],
    lessons: ['lesson.clock.1', 'lesson.clock.2', 'lesson.clock.3'],
  },
  phish: {
    flow: [
      { key: 'flow.phish.1' },
      { key: 'flow.phish.2', tone: 'bad' },
      { key: 'flow.phish.3', tone: 'detour' },
      { key: 'flow.phish.4', tone: 'good' },
    ],
    truth: ['truth.phish.1', 'truth.phish.2', 'truth.phish.3'],
    lessons: ['lesson.phish.1', 'lesson.phish.2', 'lesson.phish.3'],
  },
  hosts: {
    flow: [
      { key: 'flow.hosts.1' },
      { key: 'flow.hosts.2', tone: 'bad' },
      { key: 'flow.hosts.3', tone: 'detour' },
      { key: 'flow.hosts.4', tone: 'good' },
    ],
    truth: ['truth.hosts.1', 'truth.hosts.2', 'truth.hosts.3'],
    lessons: ['lesson.hosts.1', 'lesson.hosts.2', 'lesson.hosts.3'],
  },
  portal: {
    flow: [
      { key: 'flow.portal.1' },
      { key: 'flow.portal.2', tone: 'bad' },
      { key: 'flow.portal.3', tone: 'detour' },
      { key: 'flow.portal.4', tone: 'good' },
    ],
    truth: ['truth.portal.1', 'truth.portal.2', 'truth.portal.3'],
    lessons: ['lesson.portal.1', 'lesson.portal.2', 'lesson.portal.3'],
  },
  proxy: {
    flow: [
      { key: 'flow.proxy.1' },
      { key: 'flow.proxy.2', tone: 'bad' },
      { key: 'flow.proxy.3', tone: 'detour' },
      { key: 'flow.proxy.4', tone: 'good' },
    ],
    truth: ['truth.proxy.1', 'truth.proxy.2', 'truth.proxy.3'],
    lessons: ['lesson.proxy.1', 'lesson.proxy.2', 'lesson.proxy.3'],
  },
  bandwidth: {
    flow: [
      { key: 'flow.bw.1' },
      { key: 'flow.bw.2', tone: 'bad' },
      { key: 'flow.bw.3', tone: 'detour' },
      { key: 'flow.bw.4', tone: 'good' },
    ],
    truth: ['truth.bw.1', 'truth.bw.2', 'truth.bw.3'],
    lessons: ['lesson.bw.1', 'lesson.bw.2', 'lesson.bw.3'],
  },
};
