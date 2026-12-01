import type { ChapterId } from '../engine/types';
import { COMBINED_LEVEL } from './combined';
import { DNS_LEVEL } from './dns';
import { TLS_LEVEL } from './tls';
import { CLOCK_LEVEL, PHISH_LEVEL, WIFI_LEVEL } from './more';
import { BANDWIDTH_LEVEL, HOSTS_LEVEL, PORTAL_LEVEL, PROXY_LEVEL } from './home';
import type { ChapterLevel } from './types';

export const LEVELS: Record<ChapterId, ChapterLevel> = {
  dns: DNS_LEVEL,
  tls: TLS_LEVEL,
  combined: COMBINED_LEVEL,
  wifi: WIFI_LEVEL,
  clock: CLOCK_LEVEL,
  phish: PHISH_LEVEL,
  hosts: HOSTS_LEVEL,
  portal: PORTAL_LEVEL,
  proxy: PROXY_LEVEL,
  bandwidth: BANDWIDTH_LEVEL,
};

export { COST, pathCost } from './types';
export type { ChapterLevel } from './types';
