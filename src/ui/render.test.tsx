import { describe, expect, it, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { createInitialState, reduce } from '../engine/reducer';
import type { Action, ChapterId, GameState } from '../engine/types';
import { CHAPTERS } from '../engine/types';
import { LEVELS } from '../levels';
import { t } from '../locales';
import { GameCtx } from './ctx';
import { Caught } from './Caught';
import { Debrief } from './Debrief';
import { Desktop } from './Desktop';
import { Door } from './Door';
import { Ending } from './Ending';
import { Room } from './Room';
import { Title } from './Title';

// 服务端渲染冒烟：确认各场景在各状态下不会因渲染错误崩溃。这不等于浏览器交互验证。
vi.stubGlobal('window', { matchMedia: () => ({ matches: true, addEventListener() {}, removeEventListener() {} }) });
vi.stubGlobal('document', { fullscreenEnabled: false, fullscreenElement: null });

const html = (s: GameState, el: React.ReactElement) =>
  renderToString(
    <GameCtx.Provider value={{ state: s, dispatch: () => {}, t: (k, p) => t(s.settings.locale, k, p) }}>{el}</GameCtx.Provider>,
  );

const enter = (c: ChapterId, locale: 'zh' | 'en'): GameState =>
  (
    [{ type: 'SELECT_CHAPTER', chapter: c }, { type: 'FINISH_INTRO' }, { type: 'GOTO', scene: 'desktop' }] as Action[]
  ).reduce(reduce, createInitialState({ locale, reducedMotion: false, sound: false, relaxed: false, unlockAll: false }, CHAPTERS));

describe('场景渲染冒烟', () => {
  for (const locale of ['zh', 'en'] as const) {
    it(`每一天的各个场景都能渲染（${locale}）`, () => {
      expect(html(createInitialState(), <Title />)).toContain('Protocol');
      for (const c of CHAPTERS) {
        const desk = enter(c, locale);
        expect(html(desk, <Door />)).toContain('button');
        expect(html(desk, <Room />)).toContain('button');
        expect(html(desk, <Desktop />)).toContain('button');
        expect(html(desk, <Caught />)).toContain('button');
        const done = LEVELS[c].minPath.reduce(reduce, desk);
        expect(done.scene).toBe('debrief');
        // 文案键没有原样漏到页面上
        const out = html(done, <Desktop />);
        expect(out).not.toMatch(/(?:deb|flow|truth|lesson|step|hint)\.[a-z]+\.\d/);
        // 复盘：一句话结论直接可见，详细内容在折叠区里，且没有漏出的文案键
        const deb = html(done, <Debrief />);
        expect(deb).toContain('deb-short');
        expect(deb).toContain('<details class="deb-more"');
        expect(deb).not.toMatch(/(?:deb|flow|truth|lesson|stars)\.[a-z]+\.[a-z0-9]+/);
      }
      expect(html(enter('combined', locale), <Ending />)).toContain('button');
    });
  }

  it('刚坐到电脑前时，桌面不含任何原因', () => {
    for (const c of CHAPTERS) {
      const out = html(enter(c, 'zh'), <Desktop />);
      expect(out).not.toMatch(/HOME-SAFE-01|博彩|GS-TRACK-07|中间设备|FocusPumpkin|PumpkinSniffer|127\.0\.0\.1:8888|80GB|咖啡馆/);
      // 刚坐下时：不闹鬼、没有暮色等级
      expect(out).toContain('os spook-0');
      expect(out).not.toContain('win-ghost');
    }
  });
});
