import { describe, expect, it } from 'vitest';
import { createInitialState, reduce } from './reducer';
import type { Action, ChapterId, GameState } from './types';
import { CHAPTERS } from './types';
import { LEVELS } from '../levels';
import { cur, ghostShouldOffer, hauntedApps, spookLevel } from '../selectors';

const run = (actions: Action[], from: GameState) => actions.reduce(reduce, from);
const desk = (c: ChapterId, from: GameState) =>
  run([{ type: 'SELECT_CHAPTER', chapter: c }, { type: 'FINISH_INTRO' }, { type: 'GOTO', scene: 'desktop' }], from);
const withNow = (s: GameState, now: number): GameState => ({
  ...s,
  chapters: { ...s.chapters, [s.current]: { ...cur(s), now } },
});

describe('评委模式（unlockAll）', () => {
  it('关闭时不能跳关，打开后任意一天都能直接进入，且不改写通关记录', () => {
    const off = createInitialState();
    expect(desk('phish', off).current).not.toBe('phish');
    const on = run([{ type: 'SET_SETTINGS', settings: { unlockAll: true } }], createInitialState());
    for (const c of CHAPTERS) {
      const s = desk(c, on);
      expect(s.current).toBe(c);
      expect(s.scene).toBe('desktop');
      expect(s.cleared).toEqual([]);
    }
  });
});

describe('闹鬼程度只由时间决定', () => {
  it('同样的时间，不同的观察，得到同样的等级；通关后归零', () => {
    const base = desk('dns', createInitialState());
    const budget = LEVELS.dns.clock.budget;
    expect(spookLevel(base)).toBe(0);
    const late = withNow(base, Math.ceil(budget * 0.9));
    expect(spookLevel(late)).toBe(3);
    const lateSeen = withNow(run([{ type: 'VISIT', domain: 'gamewiki.test' }, { type: 'VIEW_LOG' }], base), Math.ceil(budget * 0.9));
    expect(spookLevel(lateSeen)).toBe(3);
    expect(spookLevel(withNow(base, Math.ceil(budget * 0.65)))).toBe(2);
    expect(spookLevel(withNow(base, Math.ceil(budget * 0.35)))).toBe(1);
    const done = run(LEVELS.dns.minPath, base);
    expect(spookLevel(done)).toBe(0);
  });
});

describe('窗口上的幽灵', () => {
  it('刚坐下时没有；看到失败后浏览器窗口闹鬼；解决后消失', () => {
    const base = desk('dns', createInitialState());
    expect(hauntedApps(base)).toEqual({ browser: false, terminal: false });
    const failed = run([{ type: 'VISIT', domain: 'gamewiki.test' }], base);
    expect(hauntedApps(failed).browser).toBe(true);
    const done = run(LEVELS.dns.minPath, base);
    expect(hauntedApps(done)).toEqual({ browser: false, terminal: false });
  });
  it('每一天刚开始都不闹鬼（不提前暴露原因）', () => {
    const on = run([{ type: 'SET_SETTINGS', settings: { unlockAll: true } }], createInitialState());
    for (const c of CHAPTERS) expect(hauntedApps(desk(c, on))).toEqual({ browser: false, terminal: false });
  });
});

describe('卡住计数', () => {
  it('没有进展时累加，有进展时清零；累计 3 次后小幽主动出声', () => {
    const base = desk('dns', createInitialState());
    expect(ghostShouldOffer(base)).toBe(false);
    // 反复看无关网站：不推进“下一步”
    const idle = run(
      [
        { type: 'VISIT', domain: 'weather.test' },
        { type: 'VISIT', domain: 'campusnews.test' },
        { type: 'VISIT', domain: 'recipes.test' },
      ],
      base,
    );
    expect(cur(idle).stuck).toBeGreaterThanOrEqual(3);
    expect(ghostShouldOffer(idle)).toBe(true);
    const moved = run(LEVELS.dns.minPath.slice(0, 1), idle);
    expect(cur(moved).stuck).toBe(0);
  });
});
