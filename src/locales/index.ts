import { zh, type Key } from './zh';
import { en } from './en';
import type { Locale } from '../engine/types';

export type { Key };

const tables: Record<Locale, Record<Key, string>> = { zh, en };

/** 取文案并替换 {param}。找不到的键原样返回键名，便于发现遗漏。 */
export function t(locale: Locale, key: string, params?: Record<string, string>): string {
  const raw = (tables[locale] as Record<string, string>)[key];
  if (raw === undefined) return key;
  return params ? raw.replace(/\{(\w+)\}/g, (_, k: string) => params[k] ?? `{${k}}`) : raw;
}
