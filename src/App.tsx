import { useEffect, useMemo, useReducer, useRef } from 'react';
import { createInitialState, reduce } from './engine/reducer';
import type { Action } from './engine/types';
import { t as translate } from './locales';
import { loadProgress, loadSettings, saveProgress, saveSettings, sfx } from './platform';
import { Caught } from './ui/Caught';
import { GameCtx } from './ui/ctx';
import { Desktop } from './ui/Desktop';
import { Door } from './ui/Door';
import { Ending } from './ui/Ending';
import { Room } from './ui/Room';
import { Title } from './ui/Title';
import { Announcer } from './ui/announce';

export default function App() {
  const [state, dispatch] = useReducer(reduce, undefined, () => {
    const p = loadProgress();
    return createInitialState(loadSettings(), p.cleared, p.best, p.handbook);
  });
  const { settings } = state;

  // 设置与进度持久化；存储失败时静默降级。
  useEffect(() => saveSettings(settings), [settings]);
  useEffect(
    () => saveProgress({ cleared: state.cleared, best: state.best, handbook: state.handbook }),
    [state.cleared, state.best, state.handbook],
  );

  // 语言与减少动态效果同步到根节点。
  useEffect(() => {
    document.documentElement.lang = settings.locale === 'zh' ? 'zh-CN' : 'en';
    document.documentElement.classList.toggle('reduced', settings.reducedMotion);
  }, [settings.locale, settings.reducedMotion]);

  // 音效：按钮轻点声、警告提示音。通关的音效由闹鬼层负责。全部只在开着音效时播放。
  const notice = state.notice;
  const prevSeq = useRef(notice?.seq);
  useEffect(() => {
    if (notice && notice.seq !== prevSeq.current && settings.sound && notice.tone === 'warn') sfx('error');
    prevSeq.current = notice?.seq;
  }, [notice, settings.sound]);
  useEffect(() => {
    if (!settings.sound) return;
    const onClick = (e: MouseEvent) => {
      if ((e.target as HTMLElement).closest?.('button:not(:disabled)')) sfx('click');
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [settings.sound]);

  const ctx = useMemo(
    () => ({
      state,
      dispatch: dispatch as (a: Action) => void,
      t: (key: string, params?: Record<string, string>) => translate(settings.locale, key, params),
    }),
    [state, settings.locale],
  );

  return (
    <GameCtx.Provider value={ctx}>
      <div className="stage" data-scene={state.scene} data-chapter={state.current}>
        {state.scene === 'title' && <Title />}
        {state.scene === 'door' && <Door key={state.current} />}
        {state.scene === 'room' && <Room />}
        {(state.scene === 'desktop' || state.scene === 'debrief') && <Desktop key={state.current} />}
        {state.scene === 'caught' && <Caught />}
        {state.scene === 'ending' && <Ending />}
      </div>
      <Announcer />
    </GameCtx.Provider>
  );
}
